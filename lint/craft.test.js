import { lintCode } from './testing/lint-code';

/** Each name is a note of the owner, or a rule of SonarJS or eslint-plugin-clean-code. */
const REFUSED = [
	[
		'a file that leaves the type check',
		"// @ts-nocheck\nexport const size: number = 'x';",
		/type check/i,
	],
	[
		'a type error silenced without a reason',
		"// @ts-expect-error\nexport const size: number = 'x';",
		/type check/i,
	],
	[
		'a number without a name in a compound assignment',
		'export function raise(total: number) { let price = total; price += 45; return price; }',
		/magic number/i,
	],
	[
		'a recursive function above its caller',
		'function walk(depth: number): number { return depth === 0 ? 0 : walk(depth - 1); }\nexport function start() { return walk(2); }',
		/Move walk below start/,
	],
	[
		'a boolean given beside other arguments',
		'processOrder(order, true);',
		/flag argument/i,
	],
	[
		'a boolean parameter beside others',
		'export const add = (model: string, isForWomen: boolean) => [model, isForWomen];',
		/flag argument/i,
	],
	[
		'a boolean default beside others',
		'export const add = (model: string, isForWomen = false) => [model, isForWomen];',
		/flag argument/i,
	],
	[
		'code left in a comment',
		'// const total = applyLegacyPromo(order);\nexport const total = 1;',
		/commented-out code/i,
	],
	[
		'a call left in a comment',
		'export const total = 1;\n// applyLegacyPromo(order);',
		/commented-out code/i,
	],
	[
		'code left in a block comment',
		'/*\nif (order.promoCode) {\n  return 1;\n}\n*/\nexport const total = 1;',
		/commented-out code/i,
	],
	[
		'a chain of ifs on the same value',
		"export function rate(kind: string) {\n if (kind === 'a') { return 1; } else if (kind === 'b') { return 2; } else if ('c' === kind) { return 10; }\n return 0;\n}",
		/strategy/i,
	],
	[
		'a chain of early returns on the same value',
		"export function rate(kind: string) {\n if (kind === 'a') return 1;\n if (kind === 'b') return 2;\n if (kind === 'c') return 10;\n return 0;\n}",
		/strategy/i,
	],
	[
		'a condition with many operators',
		'export const pick = (a: boolean, b: boolean) => { if (a && b && !(a || b)) return 1; return 0; };',
		/name this condition/i,
	],
	[
		'a walk through the getters of others',
		'export const rate = (user: User) => user.getProfile().getAddress();',
		/law of demeter/i,
	],
	[
		'a number without a name in a comparison',
		'export const isLong = (label: string) => label.length > 40;',
		/magic number/i,
	],
	[
		'a negative number without a name',
		'export const isGone = (offset: number) => offset < -40;',
		/magic number/i,
	],
	[
		'a number without a name in a calculation',
		'export const withTax = (price: number) => price * 0.2;',
		/magic number/i,
	],
	[
		'a function above the one that calls it',
		'function detail() { return 1; }\nexport function story() { return detail(); }',
		/below story/i,
	],
	[
		'a function above the arrow that calls it',
		'function detail() { return 1; }\nexport const story = () => detail();',
		/below story/i,
	],
	[
		'a parameter that is sorted in place',
		'export function first(items: string[]) { items.sort(); return items[0]; }',
		/changes the parameter items/i,
	],
	[
		'a list inside a parameter that is filled',
		'export function add(order: Order) { order.lines.push(1); }',
		/changes the parameter order/i,
	],
	[
		'a name that says nothing',
		'export const data = read();',
		/says nothing/i,
	],
	[
		'a parameter that says nothing',
		'export const open = (info: string) => info.trim();',
		/says nothing/i,
	],
	[
		'a name of one letter',
		'export const names = users.map((u) => u.name);',
		/says nothing/i,
	],
	[
		'a class called Manager',
		'export class UserManager { save() { return 1; } }',
		/says nothing/i,
	],
	[
		'the same function twice',
		'export function a1() { const one = read(); const two = one.next(); return two.name; }\nexport function a2() { const one = read(); const two = one.next(); return two.name; }',
		/same body as a1/i,
	],
	[
		'a class with only getters and setters',
		'export class Order { #status = 1; getStatus() { return this.#status; } setStatus(status: number) { this.#status = status; } }',
		/data class/i,
	],
	[
		'a class that refuses what it inherits',
		"export class Frozen extends List { add() { throw new Error('No.'); } size() { return 1; } }",
		/refused bequest/i,
	],
	[
		'a singleton',
		'export class Pool { static instance: Pool; static getInstance() { return Pool.instance; } }',
		/singleton/i,
	],
	[
		'a class that only delegates',
		'export class Facade { constructor(orders: Orders) { this.orders = orders; } create(order: Order) { return this.orders.create(order); } cancel(id: string) { return this.orders.cancel(id); } }',
		/middle man/i,
	],
	[
		'a module read with require',
		"export const fs = require('fs');",
		/import/i,
	],
];

const ACCEPTED = [
	[
		'a type error silenced with its reason',
		"// @ts-expect-error: the library types it as a string\nexport const size: number = 'x';",
	],
	[
		'a number given to a variable',
		'export function reset() { let price = 0; price = 45; return price; }',
	],
	[
		'a duration in an object of constants',
		'export const LIMITS = { staleMs: 5 * 60 * 1000 };',
	],
	['a setter given a boolean', 'setIsOpen(true);'],
	[
		'one boolean parameter',
		'export const show = (isOn: boolean) => (isOn ? 1 : 0);',
	],
	[
		'a comment that explains why',
		'// Stripe gives cents; the app shows euros.\n// if a price is missing, it is free\nexport const cents = 100;',
	],
	[
		'a TypeScript or Biome directive',
		'// @ts-expect-error: no types\nexport const total = read();',
	],
	[
		'two ifs on the same value',
		"export function rate(kind: string) {\n if (kind === 'a') { return 1; } else if (kind === 'b') { return 2; }\n return 0;\n}",
	],
	[
		'three values that may be missing',
		'export function rate(one?: string, two?: string, three?: string) {\n if (one === undefined) return 1;\n if (two === undefined) return 2;\n if (three === undefined) return 10;\n return 0;\n}',
	],
	[
		'early returns on different questions',
		"export function rate(kind: string, size: number) {\n if (kind === 'a') return 1;\n if (size === 1) return 2;\n if (kind === 'b') return 10;\n return 0;\n}",
	],
	[
		'a chain of ifs on different questions',
		'export function rate(order: Order) {\n if (order.isPaid) { return 1; } else if (order.isLate) { return 2; } else if (order.isNew) { return 10; }\n return 0;\n}',
	],
	['a fluent builder', 'export const schema = text().trim().min(1).max(5);'],
	[
		'the fields of a data structure',
		'export const city = (user: User) => user.address.city.name;',
	],
	[
		'a number with a name',
		'const MAX_LENGTH = 40;\nexport const isLong = (label: string) => label.length > MAX_LENGTH;',
	],
	[
		'a duration in a constant',
		'export const SESSION_MS = 7 * 24 * 60 * 60 * 1000;',
	],
	[
		'a universal number',
		'export const half = (price: number) => (price * 100) / 2 - 1;',
	],
	[
		'a function below the one that calls it',
		'export function story() { return detail(); }\nfunction detail() { return 1; }',
	],
	[
		'an exported function above the one that calls it',
		'export function detail() { return 1; }\nexport function story() { return detail(); }',
	],
	[
		'a function that runs while the module loads',
		'function detail() { return 1; }\nexport const story = detail();',
	],
	[
		'a function called from above and from below',
		'export function first() { return detail(); }\nfunction detail() { return 1; }\nexport function last() { return detail(); }',
	],
	[
		'a sorted copy',
		'export const sorted = (items: string[]) => [...items].sort((a, b) => a.localeCompare(b));',
	],
	[
		'a router that opens a screen',
		"export const open = (router: Router) => router.push('/login');",
	],
	[
		'a list of its own that is filled',
		'export function list() { const names: string[] = []; names.push(read()); return names; }',
	],
	[
		'the data of a library, by its name',
		'export function useAll() { const { data } = useQuery(all); return data; }',
	],
	[
		'coordinates and comparators',
		'export const move = (x: number, y: number) => [x, y];',
	],
	[
		'an error class',
		'export class Refused extends Error { constructor(readonly reason: string) { super(reason); } }',
	],
	[
		'a class with a behaviour',
		"export class Order { #status = 'new'; getStatus() { return this.#status; } confirm() { this.#status = 'done'; } }",
	],
	[
		'a facade that adds something',
		'export class Payment { constructor(bank: Bank) { this.bank = bank; } charge(amount: number) { check(amount); return this.bank.charge(amount); } refund(id: string) { return this.bank.refund(id); } }',
	],
	[
		'a picture read with require',
		"export const logo = require('./logo.png');",
	],
];

describe('the craft rules', () => {
	it.each(REFUSED)('refuse %s', (_, code, message) => {
		expect(lintCode(code)).toEqual(
			expect.arrayContaining([expect.stringMatching(message)])
		);
	});

	it.each(ACCEPTED)('accept %s', (_, code) => {
		expect(ourMessages(lintCode(code))).toEqual([]);
	});

	it('leave the colors of a page to the server', () => {
		const code = "export const color = '#ff0000';";

		expect(lintCode(code, 'server/src/http/page.ts')).toEqual([]);
	});

	it('let a test repeat numbers and flags', () => {
		const code =
			"it('adds', () => { expect(add(40 * 3, true)).toBe(120); });";

		expect(lintCode(code, 'src/ui/example.test.ts')).toEqual([]);
	});
});

const BUILT_IN = [
	[
		'four parameters',
		'useMaxParams',
		'export const at = (a: 1, b: 1, x: 1, y: 1) => [a, b, x, y];',
	],
	[
		'three levels of blocks',
		'noExcessiveNestedBlocks',
		'export function deep(rows: string[][]) { for (const row of rows) { for (const cell of row) { if (cell) { read(cell); } } } }',
	],
	[
		'a nested ternary',
		'noNestedTernary',
		'export const pick = (a: 1, b: 1) => (a ? 1 : b ? 2 : 0);',
	],
	[
		'a parameter that is given another value',
		'noParameterAssign',
		"export function trim(name: string) { name = 'x'; return name; }",
	],
	[
		'a namespace',
		'noNamespace',
		'export namespace Price { export const LOWEST = 1; }',
	],
	[
		'a literal type that repeats its value',
		'useAsConstAssertion',
		"export const unit: 'EU' = 'EU';",
	],
	[
		'a hook that forgets a dependency',
		'useExhaustiveDependencies',
		"import { useEffect } from 'react';\nexport function useTitle(title: string) { useEffect(() => { show(title); }, []); }",
	],
	[
		'a hook in a condition',
		'useHookAtTopLevel',
		"import { useState } from 'react';\nexport function useTitle(isShown: boolean) { if (isShown) useState(''); }",
	],
	[
		'a comparison meant as an assignment',
		'noUnusedExpressions',
		'export function finish(isDone: boolean) { isDone === true; }',
	],
	[
		'an unused variable',
		'noUnusedVariables',
		'export function rest() { const unused = read(); }',
	],
	[
		'a call to what the name calls private',
		'noDanglingUnderscore',
		'export const status = (payment: Payment) => payment._status;',
	],
	['a console', 'noConsole', "console.info('here');"],
	['any', 'noExplicitAny', 'export const read = (row: any) => row;'],
	[
		'two branches that do the same',
		'noDuplicateIfBranches',
		'export function go(a: 1, b: 1) { if (a) { left(); } else if (b) { left(); } else { right(); } }',
	],
];

describe('the rules of Biome', () => {
	it.each(BUILT_IN)('refuse %s', (_, rule, code) => {
		expect(lintCode(code)).toContain(rule);
	});
});

/** Our messages are sentences, the rules of Biome have a name. */
const ourMessages = (found) => found.filter((text) => text.includes(' '));
