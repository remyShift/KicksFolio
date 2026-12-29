import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const hook = join(__dirname, 'lint-edited-file.mjs');
const repository = join(__dirname, '..', '..');
// Inside src/ so that ESLint reads it with the real rules.
const probes = join(repository, 'src', '.lint-probes');
const GIVES_FEEDBACK = 2;
const SILENT = 0;
const ESLINT_TIMEOUT_MS = 30_000;

function runHook(filePath: string, projectDir = repository) {
	return spawnSync(process.execPath, [hook], {
		input: JSON.stringify({
			tool_name: 'Write',
			tool_input: { file_path: filePath },
		}),
		encoding: 'utf8',
		env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir },
	});
}

function writeProbe(name: string, content: string) {
	mkdirSync(probes, { recursive: true });
	const file = join(probes, name);
	writeFileSync(file, content);
	return file;
}

describe('the edited file lint hook', () => {
	afterEach(() => rmSync(probes, { recursive: true, force: true }));

	it(
		'sends the violations of a file back to Claude',
		() => {
			const { status, stderr } = runHook(
				writeProbe('loud.ts', "console.log('hello');\n")
			);

			expect(status).toBe(GIVES_FEEDBACK);
			expect(stderr).toContain('no-console');
		},
		ESLINT_TIMEOUT_MS
	);

	it(
		'lets a clean file through silently',
		() => {
			const { status, stderr } = runHook(
				writeProbe('clean.ts', "export const greeting = 'hello';\n")
			);

			expect(status).toBe(SILENT);
			expect(stderr).toBe('');
		},
		ESLINT_TIMEOUT_MS
	);

	it.each([
		['a file npm run lint does not read', join(repository, 'README.md')],
		['a script outside src/', join(repository, 'metro.config.cjs')],
		['a file outside the project', join(tmpdir(), 'elsewhere.ts')],
	])('leaves %s alone', (_, file) => {
		expect(runHook(file).status).toBe(SILENT);
	});

	it('says so when ESLint is not installed', () => {
		const project = mkdtempSync(join(tmpdir(), 'no-install-'));
		mkdirSync(join(project, 'src'));
		writeFileSync(join(project, 'src', 'file.ts'), 'export {};\n');

		const { status, stderr } = runHook(
			join(project, 'src', 'file.ts'),
			project
		);

		expect(status).toBe(GIVES_FEEDBACK);
		expect(stderr).toContain('npm install');
		rmSync(project, { recursive: true, force: true });
	});
});
