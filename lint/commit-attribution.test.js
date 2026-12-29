import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const script = join(__dirname, 'commit-attribution.js');
const REFUSED = 1;
const ACCEPTED = 0;

const OWNER = { name: 'Rémy', email: 'owner@example.com' };
const CLAUDE = { name: 'Claude', email: 'noreply@anthropic.com' };
const SESSION = 'https://claude.ai/code/session_01ABC';

const ATTRIBUTED_MESSAGES = [
	['a co-author', 'Co-Authored-By: Claude <noreply@anthropic.com>'],
	['a co-author with its model', 'Co-authored-by: Claude Opus 5.6 <x@y.z>'],
	['a co-author known by email', 'co-authored-by: AI <bot@anthropic.com>'],
	[
		'the GitHub App as a co-author',
		'Co-authored-by: claude[bot] <1+claude[bot]@users.noreply.github.com>',
	],
	['a session trailer', `Claude-Session: ${SESSION}`],
	['a session link', `See ${SESSION}`],
	[
		'a generated line',
		'🤖 Generated with [Claude Code](https://claude.com/claude-code)',
	],
];

const CLEAN_MESSAGES = [
	['no body', ''],
	['a human co-author', 'Co-authored-by: Claude Dupont <claude@example.com>'],
	['the name of a file', 'CLAUDE.md says how to write a commit.'],
	['the name of a workflow', 'The claude-review label asks for a pass.'],
];

let repository;

beforeEach(() => {
	repository = mkdtempSync(join(tmpdir(), 'commit-attribution-'));
	git(['init', '-q', '-b', 'master']);
	commit('chore: start');
});

afterEach(() => rmSync(repository, { recursive: true, force: true }));

function environment({ author = OWNER, committer = OWNER } = {}) {
	return {
		...process.env,
		GIT_CONFIG_GLOBAL: '/dev/null',
		GIT_AUTHOR_NAME: author.name,
		GIT_AUTHOR_EMAIL: author.email,
		GIT_COMMITTER_NAME: committer.name,
		GIT_COMMITTER_EMAIL: committer.email,
	};
}

function git(args, people) {
	return execFileSync('git', args, {
		cwd: repository,
		env: environment(people),
		encoding: 'utf8',
		stdio: 'pipe',
	});
}

function commit(message, people) {
	git(['commit', '-q', '--allow-empty', '-m', message], people);
}

function run(args, people) {
	return spawnSync(process.execPath, [script, ...args], {
		cwd: repository,
		env: environment(people),
		encoding: 'utf8',
	});
}

function checkMessage(message, people) {
	const file = join(repository, 'COMMIT_EDITMSG');
	writeFileSync(file, message);
	return run(['message', file], people);
}

describe('the message of a commit being written', () => {
	it.each(ATTRIBUTED_MESSAGES)('is refused with %s', (_, line) => {
		const { status, stderr } = checkMessage(`fix: a bug\n\n${line}\n`);

		expect(status).toBe(REFUSED);
		expect(stderr).toContain(line);
	});

	it.each(CLEAN_MESSAGES)('is accepted with %s', (_, line) => {
		expect(checkMessage(`fix: a bug\n\n${line}\n`).status).toBe(ACCEPTED);
	});

	it.each(['author', 'committer'])(
		'is refused when its %s is Claude',
		(role) => {
			const { status, stderr } = checkMessage('fix: a bug\n', {
				[role]: CLAUDE,
			});

			expect(status).toBe(REFUSED);
			expect(stderr).toContain(role);
		}
	);

	it('is read without the diff that git commit -v puts under it', () => {
		const message = [
			'fix: a bug',
			'# ------------------------ >8 ------------------------',
			`+Claude-Session: ${SESSION}`,
		].join('\n');

		expect(checkMessage(message).status).toBe(ACCEPTED);
	});
});

describe('the commits of a branch', () => {
	it.each(ATTRIBUTED_MESSAGES)('are refused with %s', (_, line) => {
		git(['checkout', '-q', '-b', 'fix/bug']);
		commit(`fix: a bug\n\n${line}`);
		commit('test: cover it');

		const { status, stderr } = run(['commits', 'HEAD', '--not', 'master']);

		expect(status).toBe(REFUSED);
		expect(stderr).toContain('fix: a bug');
		expect(stderr).not.toContain('test: cover it');
	});

	it.each(['author', 'committer'])(
		'are refused when one has Claude as %s',
		(role) => {
			git(['checkout', '-q', '-b', 'fix/bug']);
			commit('fix: a bug', { [role]: CLAUDE });

			expect(run(['commits', 'HEAD', '--not', 'master']).status).toBe(
				REFUSED
			);
		}
	);

	it('are accepted when only the base branch has an attributed commit', () => {
		commit(`fix: an old bug\n\nClaude-Session: ${SESSION}`);
		git(['checkout', '-q', '-b', 'fix/bug']);
		commit('fix: a bug');

		expect(run(['commits', 'HEAD', '--not', 'master']).status).toBe(
			ACCEPTED
		);
	});

	it('are refused when git cannot list them', () => {
		expect(run(['commits', 'nowhere']).status).not.toBe(ACCEPTED);
	});
});

describe('the commit-msg hook', () => {
	const hook = join(__dirname, '..', '.husky', 'commit-msg');

	function runHook(message, home) {
		const file = join(repository, 'COMMIT_EDITMSG');
		writeFileSync(file, message);
		const { NVM_DIR: _, ...env } = environment();
		return spawnSync('sh', ['-e', hook, file], {
			cwd: join(__dirname, '..'),
			env: { ...env, HOME: home },
			encoding: 'utf8',
		});
	}

	it('refuses an attributed message', () => {
		expect(
			runHook(`fix: a bug\n\nClaude-Session: ${SESSION}\n`, repository)
				.status
		).not.toBe(ACCEPTED);
	});

	it('passes the message on to the global hook of the machine first', () => {
		const hooks = join(repository, '.config', 'git', 'hooks');
		execFileSync('mkdir', ['-p', hooks]);
		writeFileSync(
			join(hooks, 'commit-msg'),
			'#!/bin/sh\nprintf "fix: a bug\\n" > "$1"\n'
		);
		chmodSync(join(hooks, 'commit-msg'), 0o755);

		expect(
			runHook(`fix: a bug\n\nClaude-Session: ${SESSION}\n`, repository)
				.status
		).toBe(ACCEPTED);
	});
});
