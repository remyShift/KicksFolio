// Exit code 2 feeds stderr back to Claude, for violations and for a Biome that could not run.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const FEEDBACK_EXIT_CODE = 2;
// The files of `pnpm run lint`.
const LINTED_FILE = /^(src|server\/src)\/.*\.tsx?$/;

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const editedFile = JSON.parse(readFileSync(0, 'utf8')).tool_input?.file_path;

if (editedFile) lintEditedFile(relative(projectDir, editedFile));

function lintEditedFile(pathInProject) {
	if (!LINTED_FILE.test(pathInProject)) return;
	const biome = join(projectDir, 'node_modules', '.bin', 'biome');
	try {
		execFileSync(biome, ['lint', '--error-on-warnings', pathInProject], {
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
		return `Biome did not run on this file (${failure.code ?? failure.message}): run pnpm install, then pnpm run lint.`;
	return `Biome refuses this change, or could not read it (ARCHITECTURE.md has our rules).\n${output}`;
}

function giveFeedback(feedback) {
	process.stderr.write(`${feedback}\n`);
	process.exit(FEEDBACK_EXIT_CODE);
}
