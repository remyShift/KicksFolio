import { ast, defineRule } from '@biomejs/runtime/plugin';

import { refuse } from './report.js';
import { codeOf } from './syntax.js';

const classRule = (check) =>
	defineRule({
		query: ast(
			'JS_CLASS_DECLARATION',
			'JS_CLASS_EXPORT_DEFAULT_DECLARATION',
			'JS_CLASS_EXPRESSION'
		),
		run: check,
	});

export const dataClass = classRule((node) => {
	const methods = methodsOf(node);
	if (methods.length > 1 && methods.every(isAccessor)) {
		refuse(
			node,
			'Data class: it only has getters and setters. Give it the behaviour that uses them, or make it a plain type.'
		);
	}
});

const isAccessor = (method) =>
	/^[gs]et[A-Z]/.test(codeOf(method.name)) &&
	statementsOf(method).length <= 1;

export const refusedBequest = classRule((node) => {
	if (!node.extendsClause) return;
	const refused = methodsOf(node).find(
		(method) => soleStatementOf(method)?.kind === 'JS_THROW_STATEMENT'
	);
	if (refused) {
		refuse(
			refused,
			`Refused bequest: ${codeOf(refused.name)} only throws, so this class is not a ${codeOf(node.extendsClause.superClass)}. Use composition.`
		);
	}
});

export const singleton = classRule((node) => {
	const accessor = methodsOf(node).find(
		({ name }) => codeOf(name) === 'getInstance'
	);
	if (accessor) {
		refuse(
			accessor,
			'Singleton: create it once in composition/, and give it to what needs it.'
		);
	}
});

export const middleMan = classRule((node) => {
	const methods = methodsOf(node);
	if (methods.length > 1 && methods.every(onlyDelegates)) {
		refuse(
			node,
			'Middle man: every method only calls the same one of another object. Use that object.'
		);
	}
});

/** `cancel(id) { return this.orders.cancel(id); }` */
function onlyDelegates(method) {
	const name = codeOf(method.name);
	const given = [...(method.parameters?.items ?? [])]
		.map(({ binding }) => codeOf(binding))
		.join(', ');
	const statement = codeOf(soleStatementOf(method));
	return /^(return )?(await )?this\.#?\w+\.(.*)$/.test(statement)
		? statement.replace(/;$/, '').endsWith(`.${name}(${given})`)
		: false;
}

const methodsOf = (node) =>
	[...node.members].filter(({ kind }) => kind === 'JS_METHOD_CLASS_MEMBER');
const statementsOf = (method) => [...(method.body?.statements ?? [])];
const soleStatementOf = (method) =>
	statementsOf(method).length === 1 ? statementsOf(method)[0] : undefined;
