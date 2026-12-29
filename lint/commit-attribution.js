// Refuses a commit that Claude wrote or signed. The author counts as much as the message: a squash on GitHub turns
// every other author of a branch into a co-author.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const CLAUDE_NAME = /^claude(\[bot\]| (code|fable|opus|sonnet|haiku)\b.*)?$/i;
const CLAUDE_EMAIL = /@anthropic\.com$/i;
const IDENTITY = /^(?<name>.*?)\s*<(?<email>[^>]*)>/;
const CO_AUTHOR = /^\s*co-authored-by:\s*(?<identity>.*)$/i;
const SIGNATURES = [
	/^\s*claude-session:/i,
	/generated with \[?claude/i,
	/claude\.ai\/code\/session_/i,
];
const VERBOSE_DIFF = /^# -+ >8 -+$/m;

const FIELD_SEPARATOR = '\0';
const COMMIT_FIELDS = ['%h %s', '%an <%ae>', '%cn <%ce>', '%B'];

const CHECKS = { message: checkMessageFile, commits: checkCommits };

const [mode, ...args] = process.argv.slice(2);
report(CHECKS[mode](...args));

function checkMessageFile(file) {
	const [message] = readFileSync(file, 'utf8').split(VERBOSE_DIFF);
	return findAttributions({
		author: git('var', 'GIT_AUTHOR_IDENT'),
		committer: git('var', 'GIT_COMMITTER_IDENT'),
		message,
	});
}

function checkCommits(...revisions) {
	const format = COMMIT_FIELDS.join('%x00');
	const fields = git('log', '-z', `--format=${format}`, ...revisions).split(
		FIELD_SEPARATOR
	);
	const attributions = [];
	while (fields.length >= COMMIT_FIELDS.length) {
		const [title, author, committer, message] = fields.splice(
			0,
			COMMIT_FIELDS.length
		);
		attributions.push(
			...findAttributions({ author, committer, message }).map(
				(attribution) => `${title}\n    ${attribution}`
			)
		);
	}
	return attributions;
}

function findAttributions({ author, committer, message }) {
	const people = Object.entries({ author, committer })
		.filter(([, identity]) => isClaude(identity))
		.map(([role, identity]) => `${role}: ${identity.trim()}`);
	return [...people, ...message.split('\n').filter(isSignature)];
}

function isSignature(line) {
	const coAuthor = CO_AUTHOR.exec(line)?.groups.identity;
	return coAuthor
		? isClaude(coAuthor)
		: SIGNATURES.some((signature) => signature.test(line));
}

function isClaude(identity) {
	const { name, email } = IDENTITY.exec(identity)?.groups ?? {
		name: identity.trim(),
		email: '',
	};
	return CLAUDE_NAME.test(name) || CLAUDE_EMAIL.test(email);
}

function git(...gitArgs) {
	return execFileSync('git', gitArgs, { encoding: 'utf8' });
}

function report(attributions) {
	if (attributions.length === 0) return;
	process.stderr.write(
		`Claude is never the author or a co-author of a commit (CLAUDE.md, "Commits"):\n\n${attributions.join('\n')}\n\n` +
			'Commit under the name of the owner (git config user.name and user.email), with no line about Claude.\n'
	);
	process.exitCode = 1;
}
