import path from 'node:path';

const THEME = 'src/ui/theme/';

const FAMILIES =
	'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';
/** `text-gray-900`, `border-b-white`, `bg-black/50`. */
const PALETTE_CLASS = new RegExp(
	`(?<![\\w-])[a-z]+(-[a-z]+)*-(white|black|(${FAMILIES})-\\d{2,3})(?![\\w-])`
);
/** `#fff` alone, or among other values, as in a shadow. */
const HEX = /(?<![a-z\d&/])#([\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])/i;
const FUNCTION = /\b(rgb|hsl)a?\(/;
/** `bg-[white]`. */
const NAMED_CLASS = /(?<![\w-])(bg|text|border|shadow|fill|stroke)-\[[a-z]+\]/;
/** React Native knows some 150 names: any word is one, but these. */
const NAMED = /^(?!(transparent|inherit|currentColor)$)[a-z]+$/i;

/** The color that `text` writes by its value, or null. `isColor` when it can only be one. */
export function findRawColor(text, { isColor = false } = {}) {
	for (const pattern of [HEX, FUNCTION, PALETTE_CLASS, NAMED_CLASS]) {
		const found = text.match(pattern);
		if (found) return found[0];
	}
	return isColor && NAMED.test(text) ? text : null;
}

/** What holds the string is called `color`, `tintColor`, `backgroundColor`... */
function isInColor(node) {
	for (let at = node.parent; at; at = at.parent) {
		const name =
			at.type === 'JSXAttribute'
				? at.name.name
				: at.type === 'Property'
					? (at.key.name ?? at.key.value)
					: at.type === 'AssignmentPattern'
						? at.left.name
						: at.type === 'VariableDeclarator'
							? at.id.name
							: undefined;
		if (name !== undefined && /color$/i.test(String(name))) return true;
		if (at.type.endsWith('Statement') || at.type.includes('Function')) {
			return false;
		}
	}
	return false;
}

export default {
	meta: { type: 'problem', schema: [] },
	create(context) {
		const file = path
			.relative(context.cwd, context.filename)
			.split(path.sep)
			.join('/');
		if (file.startsWith(THEME) || /\.test\.tsx?$/.test(file)) return {};

		const check = (node, text) => {
			const color = findRawColor(text, { isColor: isInColor(node) });
			if (!color) return;
			context.report({
				node,
				message: `Use a color of ${THEME}tokens.ts instead of ${color}.`,
			});
		};

		return {
			Literal(node) {
				if (typeof node.value === 'string') check(node, node.value);
			},
			TemplateElement(node) {
				check(node, node.value.raw);
			},
		};
	},
};
