import { ast, defineRule } from '@biomejs/runtime/plugin';

import { isTest, refuse } from './report.js';
import { codeOf } from './syntax.js';

const MAX_BRANCHES = 2;

export const conditionalChain = defineRule({
	query: ast('JS_IF_STATEMENT'),
	run(first) {
		if (first.parent?.kind !== 'JS_ELSE_CLAUSE')
			refuseChain(branchesOf(first));
	},
});

/** The same chain, written with one `if` after the other. */
export const earlyReturnChain = defineRule({
	query: ast('JS_STATEMENT_LIST'),
	run(statements) {
		let run = [];
		for (const statement of statements.children()) {
			const next = [...run, statement];
			if (isLoneIf(statement) && sharedSubject(next)) {
				run = next;
				continue;
			}
			refuseChain(run);
			run = isLoneIf(statement) ? [statement] : [];
		}
		refuseChain(run);
	},
});

const isLoneIf = (node) => node.kind === 'JS_IF_STATEMENT' && !node.elseClause;

function refuseChain(branches) {
	if (branches.length <= MAX_BRANCHES) return;
	const shared = sharedSubject(branches);
	if (shared) {
		refuse(
			branches[0],
			`Every branch asks what ${shared} is: use an object with one entry per case (Strategy), or a switch.`
		);
	}
}

/** What every branch compares, if there is one. */
function sharedSubject(branches) {
	const [first, ...others] = branches.map(({ test }) => subjectsOf(test));
	return first.find((subject) =>
		others.every((subjects) => subjects.includes(subject))
	);
}

function branchesOf(first) {
	const branches = [];
	let at = first;
	while (at?.kind === 'JS_IF_STATEMENT') {
		branches.push(at);
		at = at.elseClause?.alternate;
	}
	return branches;
}

/** What a comparison compares, literals left out. */
const subjectsOf = (test) =>
	test?.kind === 'JS_BINARY_EXPRESSION' && /^={2,3}$/.test(test.operatorToken)
		? [test.left, test.right]
				.filter(({ kind }) => !kind.includes('LITERAL'))
				.map(codeOf)
				.filter((subject) => subject !== 'undefined')
		: [];

const MAX_OPERATORS = 2;

export const unnamedCondition = defineRule({
	query: ast(
		'JS_IF_STATEMENT',
		'JS_WHILE_STATEMENT',
		'JS_CONDITIONAL_EXPRESSION'
	),
	run({ test }) {
		if (countOperators(test) > MAX_OPERATORS) {
			refuse(
				test,
				'Name this condition: put it in a constant or a function that says what it means.'
			);
		}
	},
});

function countOperators(node) {
	switch (node?.kind) {
		case 'JS_PARENTHESIZED_EXPRESSION':
			return countOperators(node.expression);
		case 'JS_UNARY_EXPRESSION':
			return countOperators(node.argument);
		case 'JS_LOGICAL_EXPRESSION':
			return 1 + countOperators(node.left) + countOperators(node.right);
		default:
			return 0;
	}
}

const isGetterCall = (node) =>
	node?.kind === 'JS_CALL_EXPRESSION' &&
	node.callee?.kind === 'JS_STATIC_MEMBER_EXPRESSION' &&
	/^get[A-Z]/.test(codeOf(node.callee.member));

export const messageChain = defineRule({
	query: ast('JS_CALL_EXPRESSION'),
	run(call, { filePath }) {
		if (isTest(filePath)) return;
		if (isGetterCall(call) && isGetterCall(call.callee.object)) {
			refuse(
				call,
				'Law of Demeter: ask the first object for what you want, instead of walking through what it holds.'
			);
		}
	},
});

/** Nothing to explain: halves, percents, and the parts of a duration. */
const UNIVERSAL = ['0', '1', '2', '10', '24', '60', '100', '1000', '1024'];
const CONSTANT = /^[A-Z][A-Z\d_]*$/;

export const magicNumber = defineRule({
	query: ast('JS_NUMBER_LITERAL_EXPRESSION'),
	run(number, { filePath }) {
		if (isTest(filePath) || UNIVERSAL.includes(codeOf(number))) return;
		if (!isCalculation(calculationAround(number))) return;
		if (isInConstant(number)) return;
		refuse(
			number,
			`Magic number: name ${codeOf(number)} after what it means, in a constant.`
		);
	},
});

/** What compares or calculates with the number, past its minus sign. */
const calculationAround = ({ parent }) =>
	parent?.kind === 'JS_UNARY_EXPRESSION' ? parent.parent : parent;

const isCalculation = (node) =>
	node?.kind === 'JS_BINARY_EXPRESSION' ||
	(node?.kind === 'JS_ASSIGNMENT_EXPRESSION' &&
		!/^=$/.test(node.operatorToken));

/** `const SESSION_MS = 7 * 24 * ...`, the function around it left out. */
function isInConstant(number) {
	const holder = number
		.ancestors()
		.find(({ kind }) =>
			/DECLARATOR$|FUNCTION|(?<!PROPERTY_OBJECT_)MEMBER$/.test(kind)
		);
	return (
		holder?.kind === 'JS_VARIABLE_DECLARATOR' &&
		CONSTANT.test(codeOf(holder.id))
	);
}
