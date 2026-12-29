const FUNCTIONS = [
	'JS_FUNCTION_DECLARATION',
	'JS_FUNCTION_EXPORT_DEFAULT_DECLARATION',
	'JS_FUNCTION_EXPRESSION',
	'JS_ARROW_FUNCTION_EXPRESSION',
	'JS_METHOD_CLASS_MEMBER',
	'JS_CONSTRUCTOR_CLASS_MEMBER',
];

export const isFunction = (node) => FUNCTIONS.includes(node?.kind);

/** `node` and everything it holds, tokens left out. */
export function* everyNode(node) {
	yield node;
	for (const child of node.children()) yield* everyNode(child);
}

export function* everyToken(node) {
	for (const child of node.childrenWithTokens()) {
		if (typeof child.childrenWithTokens === 'function') {
			yield* everyToken(child);
		} else {
			yield child;
		}
	}
}

/** The code, whatever its spaces. */
export const codeOf = (node) => (node?.text ?? '').replace(/\s+/g, ' ').trim();

/** The inside of a string literal. */
export const unquote = (text) => text.trim().slice(1, -1);

/** The object `a` of `a.b.c`. */
export function rootOf(node) {
	let at = node;
	while (at?.kind === 'JS_STATIC_MEMBER_EXPRESSION') at = at.object;
	return at;
}
