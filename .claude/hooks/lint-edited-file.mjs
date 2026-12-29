// Exit code 2 feeds stderr back to Claude, for violations and for an ESLint that could not run.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const FEEDBACK_EXIT_CODE = 2;
const ESLINT_FOUND_ERRORS = 1;
// The files of `npm run lint`.
const LINTED_FILE = /^(src|server\/src)\/.*\.tsx?$/;

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const editedFile = JSON.parse(readFileSync(0, 'utf8')).tool_input?.file_path;

if (editedFile) lintEditedFile(relative(projectDir, editedFile));

function lintEditedFile(pathInProject) {
	if (!LINTED_FILE.test(pathInProject)) return;
	const eslint = join(projectDir, 'node_modules', '.bin', 'eslint');
	try {
		execFileSync(eslint, ['--no-warn-ignored', pathInProject], {
			cwd: projectDir,
			encoding: 'utf8',
			stdio: 'pipe',
		});
	} catch (failure) {
		giveFeedback(describeFailure(failure));
	}
}

function describeFailure(failure) {
	const output = `${failure.stdout ?? ''}${failure.stderr ?? ''}`.trim();
	if (!output)
		return `ESLint did not run on this file (${failure.code ?? failure.message}): run npm install, then npm run lint.`;
	return failure.status === ESLINT_FOUND_ERRORS
		? `ESLint flags this change (ARCHITECTURE.md has the import and color rules).\n${output}`
		: `ESLint could not lint this file (exit code ${failure.status}).\n${output}`;
}

function giveFeedback(feedback) {
	process.stderr.write(`${feedback}\n`);
	process.exit(FEEDBACK_EXIT_CODE);
}
