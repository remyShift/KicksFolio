import { ast, defineRule } from '@biomejs/runtime/plugin';

import { findRawColor } from '../raw-colors.js';
import { isTest, pathBelow, refuse } from './report.js';
import { unquote } from './syntax.js';

const THEME = 'ui/theme/';

export const rawColors = defineRule({
	query: ast(
		'JS_STRING_LITERAL_EXPRESSION',
		'JSX_STRING',
		'JS_TEMPLATE_CHUNK_ELEMENT'
	),
	run(node, { filePath }) {
		if (!isInApp(filePath) || isTest(filePath) || isTheme(filePath)) return;
		const text =
			node.kind === 'JS_TEMPLATE_CHUNK_ELEMENT'
				? node.text
				: unquote(node.text);
		const color = findRawColor(text, { isColor: isInColor(node) });
		if (color) {
			refuse(
				node,
				`Use a color of src/${THEME}tokens.ts instead of ${color}.`
			);
		}
	},
});

const isInApp = (filePath) => pathBelow('server/src/', filePath) === null;

const isTheme = (filePath) => pathBelow('src/', filePath)?.startsWith(THEME);

/** What holds the string is called `color`, `tintColor`, `backgroundColor`... */
function isInColor(node) {
	for (const holder of node.ancestors()) {
		const name = nameOf(holder);
		if (name !== undefined && /color['"]?$/i.test(name.trim())) return true;
		if (/STATEMENT$|FUNCTION/.test(holder.kind)) return false;
	}
	return false;
}

function nameOf(holder) {
	switch (holder.kind) {
		case 'JSX_ATTRIBUTE':
		case 'JS_PROPERTY_OBJECT_MEMBER':
			return holder.name?.text;
		case 'JS_VARIABLE_DECLARATOR':
			return holder.id?.text;
		case 'JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY':
			return holder.identifier?.text;
		case 'JS_OBJECT_BINDING_PATTERN_PROPERTY':
			return holder.pattern?.text;
		case 'JS_FORMAL_PARAMETER':
			return holder.binding?.text;
		default:
			return undefined;
	}
}
