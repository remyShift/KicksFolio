import { ast, defineRule } from '@biomejs/runtime/plugin';

import { isTest, refuse } from './report.js';
import { codeOf, everyNode, isFunction, rootOf } from './syntax.js';

const FLAG =
	'Flag argument: a boolean beside other arguments hides two functions in one. Name each, or give an object with a named field.';

export const flagArgument = defineRule({
	query: ast('JS_CALL_EXPRESSION'),
	run(call, { filePath }) {
		const given = [...(call.arguments?.args ?? [])];
		const flag = given.find(isBoolean);
		if (flag && given.length > 1 && !isTest(filePath)) refuse(flag, FLAG);
	},
});

export const flagParameter = defineRule({
	query: ast('JS_PARAMETERS'),
	run(parameters, { filePath }) {
		const all = [...parameters.items];
		const flag = all.find(
			(parameter) =>
				codeOf(parameter.typeAnnotation?.ty) === 'boolean' ||
				isBoolean(parameter.initializer?.expression)
		);
		if (flag && all.length > 1 && !isTest(filePath)) refuse(flag, FLAG);
	},
});

const isBoolean = (node) => node?.kind === 'JS_BOOLEAN_LITERAL_EXPRESSION';

const CHANGES_ITS_ARRAY =
	/^(sort|reverse|splice|push|pop|shift|unshift|fill|copyWithin)$/;

/** Its `push` opens a screen. Biome gives a plugin no type to tell them apart. */
const IS_A_ROUTER = /router$/i;

export const outputArgument = defineRule({
	query: ast('JS_CALL_EXPRESSION', { semantic: true }),
	run(call, { model }) {
		const { callee } = call;
		if (callee?.kind !== 'JS_STATIC_MEMBER_EXPRESSION') return;
		if (!CHANGES_ITS_ARRAY.test(codeOf(callee.member))) return;
		if (IS_A_ROUTER.test(codeOf(callee.object))) return;
		const changed = rootOf(callee.object);
		if (changed?.kind !== 'JS_IDENTIFIER_EXPRESSION') return;
		if (!isParameter(model.binding(changed.name))) return;
		refuse(
			call,
			`This changes the parameter ${codeOf(changed)}, which belongs to the caller. Return a new value.`
		);
	},
});

function isParameter(binding) {
	const holder = binding
		?.syntax()
		.ancestors()
		.find(({ kind }) => /PARAMETER$|DECLARATOR$/.test(kind));
	return holder?.kind.endsWith('PARAMETER') ?? false;
}

/** A shorter body can be the same by chance. */
const MIN_STATEMENTS = 3;

export const identicalFunctions = defineRule({
	query: ast('JS_MODULE'),
	run(module, { filePath }) {
		if (isTest(filePath)) return;
		const known = new Map();
		for (const node of everyNode(module)) {
			if (!isFunction(node)) continue;
			if ([...(node.body?.statements ?? [])].length < MIN_STATEMENTS)
				continue;
			const body = codeOf(node.body);
			const twin = known.get(body);
			if (twin) refuse(node, `Same body as ${twin}: write it once.`);
			else known.set(body, nameOf(node));
		}
	},
});

const nameOf = (node) =>
	codeOf(node.id ?? node.name) ||
	codeOf(node.ancestors().find(({ id }) => id)?.id) ||
	'another function';

export const callersFirst = defineRule({
	query: ast('JS_FUNCTION_DECLARATION', { semantic: true }),
	run(called, { model, filePath }) {
		if (isTest(filePath)) return;
		const top = topLevelOf(called);
		const reads = model.asBinding(called.id)?.allReads() ?? [];
		if (!top || isExported(top)) return;
		const callers = reads
			.map((read) => callerOf(read.syntax()))
			.filter((caller) => caller?.start !== positionOf(top));
		if (callers.length === 0 || callers.includes(null)) return;
		if (callers.every(({ start }) => start > positionOf(top))) {
			refuse(
				called.id,
				`Move ${codeOf(called.id)} below ${callers[0].name}, which calls it: a file reads from the top down.`
			);
		}
	},
});

/** What a file offers can come first: its readers look for it there. */
const isExported = (top) => top.kind.startsWith('JS_EXPORT');

/** The top-level statement around a read, or null when it runs while the module loads. */
function callerOf(read) {
	const top = topLevelOf(read);
	const inFunction = read.ancestors().some(isFunction);
	if (!top || !inFunction) return null;
	return { start: positionOf(top), name: nameIn(top) };
}

const topLevelOf = (node) =>
	[node, ...node.ancestors()].find(
		({ parent }) => parent?.kind === 'JS_MODULE_ITEM_LIST'
	);

/** Nodes have no stable identity: the index in the module tells two apart. */
function positionOf(top) {
	const code = codeOf(top);
	return top.parent.children().findIndex((item) => codeOf(item) === code);
}

function nameIn(top) {
	for (const node of everyNode(top)) {
		if (node.kind === 'JS_IDENTIFIER_BINDING') return codeOf(node);
	}
	return 'its caller';
}
