import { ast, defineRule } from '@biomejs/runtime/plugin';

import { refuse } from './report.js';
import { codeOf } from './syntax.js';

/** Coordinates, the two sides of a comparison, and `t`, which translates. */
const LETTERS = ['a', 'b', 'x', 'y', 'z', 't', '_'];
const VAGUE_NAME =
	/^(data|info|manager|helper|utils?|temp|tmp|obj|arr|val|str|num|cb|fn|idx|el|btn|msg)$/;
const VAGUE_ENDING = /(Manager|Helper|Utils?|Processor)$/;

export const vagueName = defineRule({
	query: ast('JS_IDENTIFIER_BINDING'),
	run(name) {
		// The name of an import, or of a field, is chosen elsewhere.
		if (/IMPORT|SHORTHAND/.test(name.parent?.kind ?? '')) return;
		const text = codeOf(name);
		if (!isVague(text)) return;
		refuse(
			name,
			`"${text}" says nothing of what it holds or does: rename it.`
		);
	},
});

const isVague = (text) =>
	(text.length === 1 && !LETTERS.includes(text)) ||
	VAGUE_NAME.test(text) ||
	VAGUE_ENDING.test(text);
