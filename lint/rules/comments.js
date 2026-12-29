import { ast, defineRule } from '@biomejs/runtime/plugin';

import { refuse } from './report.js';
import { everyToken } from './syntax.js';

const STATEMENT =
	/^((export|import|const|let|var|return|if|for|while|switch|throw|await|async|function|class)\b.*[;{(]|[\w.$]+\(.*\);|[\w.$[\]]+ [+-]?= .+;|<\/?[A-Z][\w.]*.*>)$/;

export const commentedOutCode = defineRule({
	query: ast('JS_MODULE'),
	run(module) {
		for (const token of everyToken(module)) {
			for (const comment of commentsOf(token)) {
				if (isCode(comment.text)) {
					refuse(
						comment,
						'Commented-out code: delete it, git remembers it.'
					);
				}
			}
		}
	},
});

const SILENCED_FILE = /@ts-nocheck/;
const SILENCED_WITHOUT_REASON = /@ts-expect-error\W*$/;

export const silencedTypes = defineRule({
	query: ast('JS_MODULE'),
	run(module) {
		for (const token of everyToken(module)) {
			for (const comment of commentsOf(token)) {
				if (SILENCED_FILE.test(comment.text)) {
					refuse(comment, 'The whole file leaves the type check.');
				}
				if (SILENCED_WITHOUT_REASON.test(comment.text)) {
					refuse(
						comment,
						'Say why this line leaves the type check, after @ts-expect-error.'
					);
				}
			}
		}
	},
});

const commentsOf = (token) => [
	...token.leadingComments(),
	...token.trailingComments(),
];

const isCode = (comment) =>
	!comment.startsWith('/**') &&
	comment
		.replace(/^\/\/|^\/\*|\*\/$/g, '')
		.split('\n')
		.some((line) => STATEMENT.test(line.trim()));
