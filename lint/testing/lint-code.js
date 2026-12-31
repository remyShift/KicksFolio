import { spawnSync } from 'node:child_process';
import {
	copyFileSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const REPOSITORY = path.join(__dirname, '..', '..');
const BIOME = path.join(REPOSITORY, 'node_modules', '.bin', 'biome');

/** What `pnpm run lint` says of `code` written in `file`: the name of the rule, or the message of one of ours. */
export function lintCode(code, file = 'src/ui/example.ts') {
	const project = mkdtempSync(path.join(tmpdir(), 'lint-code-'));
	try {
		writeFileSync(path.join(project, 'biome.json'), configForElsewhere());
		// Biome turns the rules on hooks on when the package depends on React.
		copyFileSync(
			path.join(REPOSITORY, 'package.json'),
			path.join(project, 'package.json')
		);
		mkdirSync(path.join(project, path.dirname(file)), { recursive: true });
		writeFileSync(path.join(project, file), code);
		return readReport(runBiome(project, file));
	} finally {
		rmSync(project, { recursive: true, force: true });
	}
}

/** The config of the repository, whose rules are found from any folder. */
function configForElsewhere() {
	return readFileSync(path.join(REPOSITORY, 'biome.json'), 'utf8').replaceAll(
		'"./',
		`"${REPOSITORY}/`
	);
}

function runBiome(project, file) {
	return spawnSync(
		BIOME,
		['lint', '--reporter=json', '--max-diagnostics=none', file],
		{ cwd: project, encoding: 'utf8' }
	);
}

function readReport({ stdout, stderr }) {
	if (!stdout.startsWith('{'))
		throw new Error(`Biome did not run: ${stderr}`);
	return JSON.parse(stdout).diagnostics.map(({ category, message }) =>
		category === 'plugin' ? message : category.split('/').pop()
	);
}
