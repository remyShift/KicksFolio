// Runs the flows on a simulator of their own, against a local server and a local database.
// See README.md.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const root = fileURLToPath(new URL('..', import.meta.url));
const { serverUrl, postgresUrl, database, app } = JSON.parse(
	readFileSync(join(root, 'e2e/settings.json'), 'utf8')
);
const requireOfServer = createRequire(join(root, 'server/package.json'));
const { Client } = requireOfServer('pg');

const { values, positionals } = parseArgs({
	options: { device: { type: 'string', default: 'iPhone Air' } },
	allowPositionals: true,
});
const flows = positionals.length
	? positionals.map((name) => `e2e/flows/${name}.yaml`)
	: ['e2e/flows'];

const undo = [];

async function main() {
	checkEverythingIsLocal();
	checkTools();
	await checkNobodyAnswers();
	const databaseUrl = await createDatabase();
	await startServer(databaseUrl);
	const device = bootSimulator(values.device);
	return runFlows(device);
}

/** The database is dropped, and the flows write on the server: never those of someone. */
function checkEverythingIsLocal() {
	for (const url of [serverUrl, postgresUrl]) {
		const { hostname } = new URL(url);
		if (!['localhost', '127.0.0.1'].includes(hostname)) {
			throw new Error(`${hostname} is not this computer.`);
		}
	}
	if (!existsSync(join(root, app))) {
		throw new Error('The app is not built. Run "npm run e2e:build".');
	}
	// The address is compiled in the app.
	const code = readFileSync(join(root, app, 'main.jsbundle'), 'latin1');
	if (!code.includes(serverUrl) || code.includes('api.kicksfolio.com')) {
		throw new Error(`The app was not built for ${serverUrl}.`);
	}
}

function checkTools() {
	if (!existsSync(maestro())) {
		throw new Error('Maestro is not installed. See e2e/README.md.');
	}
}

const maestro = () => join(homedir(), '.maestro/bin/maestro');

/** Another server on this port would receive what the flows write. */
async function checkNobodyAnswers() {
	const isTaken = await fetch(serverUrl).then(
		() => true,
		() => false
	);
	if (isTaken) throw new Error(`Something already answers on ${serverUrl}.`);
}

async function createDatabase() {
	const url = `${postgresUrl}/${database}`;
	await query(`${postgresUrl}/postgres`, [
		`drop database if exists ${database} with (force)`,
		`create database ${database}`,
	]);
	execFileSync('npx', ['drizzle-kit', 'migrate'], {
		cwd: join(root, 'server'),
		env: { ...process.env, KICKSFOLIO_DATABASE_URL: url },
		stdio: ['ignore', 'ignore', 'inherit'],
	});
	await query(url, [readFileSync(join(root, 'e2e/seed.sql'), 'utf8')]);
	return url;
}

async function query(url, statements) {
	const client = new Client({ connectionString: url });
	await client.connect();
	try {
		for (const statement of statements) await client.query(statement);
	} finally {
		await client.end();
	}
}

async function startServer(databaseUrl) {
	const files = mkdtempSync(join(tmpdir(), 'kicksfolio-e2e-'));
	undo.push(() => rmSync(files, { recursive: true, force: true }));
	cpSync(
		join(root, 'src/assets/images/placeholder-sneaker.png'),
		join(files, 'catalogue/paper-runner.png')
	);

	const server = spawn(
		process.execPath,
		[
			'--import',
			pathToFileURL(requireOfServer.resolve('tsx')).href,
			'src/main.ts',
		],
		{
			cwd: join(root, 'server'),
			// Nothing else from this shell nor from server/.env: no key of a real service.
			env: {
				PATH: process.env.PATH,
				PORT: new URL(serverUrl).port,
				KICKSFOLIO_DATABASE_URL: databaseUrl,
				BETTER_AUTH_URL: serverUrl,
				BETTER_AUTH_SECRET: 'only-for-the-end-to-end-tests-4b8e21',
				FILES_URL: `${serverUrl}/files`,
				FILES_FOLDER: files,
			},
			// Its output holds the emails it would send.
			stdio: ['ignore', 'ignore', 'inherit'],
		}
	);
	undo.push(() => server.kill());

	for (let tries = 0; tries < 60; tries += 1) {
		const isUp = await fetch(`${serverUrl}/v1/health`).then(
			({ ok }) => ok,
			() => false
		);
		if (isUp) return;
		if (server.exitCode !== null) break;
		await new Promise((resolve) => setTimeout(resolve, 250));
	}
	throw new Error('The server did not start.');
}

const simctl = (...args) =>
	execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8' }).trim();

/** Never one of yours: the flows erase the app and the keychain. */
function bootSimulator(model) {
	const name = `KicksFolio e2e - ${model}`;
	const { devices } = JSON.parse(
		simctl('list', 'devices', 'available', '-j')
	);
	const known = Object.values(devices)
		.flat()
		.find((device) => device.name === name);
	const id = known?.udid ?? createSimulator(name, model);

	if (known?.state !== 'Booted') {
		turnOffPasswordAutoFill(id);
		simctl('boot', id);
		undo.push(() => simctl('shutdown', id));
	}
	simctl('bootstatus', id);
	simctl('install', id, join(root, app));
	return id;
}

/** Its first start writes the settings that are changed below. */
function createSimulator(name, model) {
	const id = simctl('create', name, model);
	simctl('boot', id);
	simctl('bootstatus', id);
	simctl('shutdown', id);
	return id;
}

/**
 * It covers the password fields and takes some of what is typed. Only read when
 * the simulator starts.
 */
function turnOffPasswordAutoFill(id) {
	const data = join(
		homedir(),
		'Library/Developer/CoreSimulator/Devices',
		id,
		'data'
	);
	const setting = 'restrictedBool.allowPasswordAutoFill.value';
	for (const file of [
		'Library/UserConfigurationProfiles/EffectiveUserSettings.plist',
		'Containers/Shared/SystemGroup/systemgroup.com.apple.configurationprofiles/Library/ConfigurationProfiles/UserSettings.plist',
	]) {
		execFileSync('plutil', [
			'-replace',
			setting,
			'-bool',
			'NO',
			join(data, file),
		]);
	}
}

function runFlows(device) {
	const { status } = spawnSync(
		maestro(),
		['--device', device, 'test', '-e', `SERVER_URL=${serverUrl}`, ...flows],
		{
			cwd: root,
			env: {
				...process.env,
				JAVA_HOME: process.env.JAVA_HOME ?? ANDROID_STUDIO_JAVA,
				MAESTRO_CLI_NO_ANALYTICS: '1',
				MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED: 'true',
			},
			stdio: 'inherit',
		}
	);
	return status ?? 1;
}

const ANDROID_STUDIO_JAVA =
	'/Applications/Android Studio.app/Contents/jbr/Contents/Home';

function cleanUp() {
	for (const step of undo.splice(0).reverse()) {
		try {
			step();
		} catch (error) {
			console.error(error.message);
		}
	}
}

// Ctrl+C also reaches Maestro, which ends: the clean-up below then runs.
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'])
	process.on(signal, () => {});

try {
	process.exitCode = await main();
} catch (error) {
	console.error(error.message);
	process.exitCode = 1;
} finally {
	cleanUp();
}
