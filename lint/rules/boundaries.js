import { ast, defineRule } from '@biomejs/runtime/plugin';

import { findViolation as findAppViolation } from '../module-boundaries.js';
import { findViolation as findServerViolation } from '../server-boundaries.js';
import { pathBelow, refuse } from './report.js';
import { unquote } from './syntax.js';

const SERVER = 'server/src/';
const APP = 'src/';

/** Refuses an import that ARCHITECTURE.md, or server/ARCHITECTURE.md, forbids. */
export const boundaries = defineRule({
	query: ast('JS_MODULE_SOURCE', 'JS_IMPORT_CALL_EXPRESSION'),
	run(node, { filePath }) {
		const source = sourceOf(node);
		const message = source && findViolation(filePath, source);
		if (message) refuse(node, message);
	},
});

function sourceOf(node) {
	if (node.kind === 'JS_MODULE_SOURCE') return unquote(node.text);
	const [imported] = node.arguments?.args ?? [];
	return imported?.kind === 'JS_STRING_LITERAL_EXPRESSION'
		? unquote(imported.text)
		: null;
}

function findViolation(filePath, source) {
	const serverFile = pathBelow(SERVER, filePath);
	if (serverFile) return findServerViolation({ file: serverFile, source });
	const file = pathBelow(APP, filePath);
	return file && findAppViolation({ file, source });
}
