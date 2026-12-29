import path from 'node:path';

import { locate } from './module-boundaries.js';

const LAYERS = ['domain', 'features', 'infra', 'index'];
const DATABASE_PACKAGE = /^(drizzle-orm|pg)(\/|$)/;
const BETTER_AUTH_PACKAGE = /^(@better-auth\/|better-auth(\/|$))/;
/** The only folder to rewrite when something else keeps the accounts. */
const BETTER_AUTH_FOLDER = 'modules/account/infra/better-auth/';
const SHARED_WITH_APP = /^@\/(kernel|modules\/[^/]+\/domain)\//;
/** They know no context. Only the list of tables, in database/, names them all. */
const WITHOUT_CONTEXT = ['http', 'files', 'email', 'github', 'database'];

const SHARED_ADAPTERS = ['files', 'email', 'github'];

/** `page.ts` is the HTML that a route answers with. */
const isRoute = (file) =>
	['route.ts', 'page.ts'].includes(path.posix.basename(file));
const isTest = (file) =>
	/\.(test|contract)\.ts$/.test(file) ||
	path.posix.basename(file).startsWith('test-');

function findPackageViolation({ file, source, from }) {
	if (from.zone === 'kernel' || from.layer === 'domain') {
		return 'Domain and kernel code imports no package.';
	}
	if (from.layer === 'features' && !isRoute(file)) {
		return 'A use case imports no package: it receives ports.';
	}
	if (
		BETTER_AUTH_PACKAGE.test(source) &&
		!file.startsWith(BETTER_AUTH_FOLDER)
	) {
		return `Only ${BETTER_AUTH_FOLDER} imports Better Auth.`;
	}
	if (
		DATABASE_PACKAGE.test(source) &&
		from.layer !== 'infra' &&
		from.zone !== 'database'
	) {
		return 'Only infra/ and database/ import a database package.';
	}
	if (
		source === 'express' &&
		from.zone !== 'http' &&
		file !== 'create-app.ts'
	) {
		return 'Only http/ and create-app.ts import express.';
	}
	return null;
}

function findContextViolation({ from, to }) {
	if (to.zone === 'composition') {
		return 'A context receives its adapters, it does not import composition/.';
	}
	if (from.layer === 'domain') {
		const isOwn = to.context === from.context && to.layer === 'domain';
		return isOwn || to.zone === 'kernel'
			? null
			: 'Domain code imports only its own domain and the kernel.';
	}
	return null;
}

/** Why `file` (relative to `server/src/`) cannot import `source`, or null when it can. */
export function findViolation({ file, source }) {
	if (isTest(file)) return null;

	const from = locate(file);
	const inModules = from.zone === 'modules';
	if (inModules && !LAYERS.includes(from.layer)) {
		return 'A file of a context sits in a layer: domain/, features/ or infra/.';
	}
	if (source.startsWith('@/')) {
		return SHARED_WITH_APP.test(source)
			? null
			: 'The server imports only domain/ and kernel/ from the app.';
	}
	if (!source.startsWith('.')) {
		return findPackageViolation({ file, source, from });
	}

	const imported = path.posix.join(path.posix.dirname(file), source);
	const to = locate(imported);
	if (
		inModules &&
		imported.startsWith(BETTER_AUTH_FOLDER) &&
		!file.startsWith(BETTER_AUTH_FOLDER)
	) {
		return `Only composition/, main.ts and database/ import ${BETTER_AUTH_FOLDER}.`;
	}
	if (from.zone === 'kernel' && to.zone !== 'kernel') {
		return 'The kernel imports nothing else.';
	}
	if (inModules) {
		const violation = findContextViolation({ from, to });
		if (violation) return violation;
		if (SHARED_ADAPTERS.includes(to.zone) && from.layer !== 'infra') {
			return `Only infra/ imports ${to.zone}/: a use case receives ports.`;
		}
		if (to.zone === 'http' && !isRoute(file)) {
			return 'Only a route imports http/.';
		}
	}
	if (
		to.zone === 'database' &&
		(from.zone === 'http' || (inModules && from.layer !== 'infra'))
	) {
		return 'Only infra/ and composition/ import the database.';
	}
	// It lists the tables of Better Auth too.
	if (inModules && imported === 'database/schema') {
		return 'Import a table from the schema.ts of its context, not from the list of all of them.';
	}
	if (to.zone !== 'modules') return null;

	const isTables = to.layer === 'infra' && /\/(schema|rows)$/.test(source);
	if (WITHOUT_CONTEXT.includes(from.zone)) {
		return from.zone === 'database' && isTables
			? null
			: `${from.zone}/ knows no context.`;
	}
	if (!inModules) {
		if (to.layer === 'index') return null;
		if (to.layer !== 'infra') {
			return `Import the ${to.context} context through its index.ts.`;
		}
		return from.zone === 'composition' || file === 'main.ts'
			? null
			: 'Only composition/ and main.ts import infra/.';
	}

	if (from.context !== to.context) {
		if (to.layer === 'index') return null;
		if (from.layer === 'infra') {
			return isTables
				? null
				: 'From another context, infra/ reads the tables and rows only.';
		}
		return `Import the ${to.context} context through its index.ts.`;
	}
	if (to.layer === 'infra' && from.layer !== 'infra') {
		return 'Only composition/ imports infra/.';
	}
	if (to.layer === 'features') {
		if (from.layer === 'infra') return 'infra/ cannot import a slice.';
		if (from.layer === 'features' && from.slice !== to.slice) {
			return 'A slice never imports another slice.';
		}
	}
	return null;
}

export default {
	meta: { type: 'problem', schema: [] },
	create(context) {
		const file = path
			.relative(path.join(context.cwd, 'server/src'), context.filename)
			.split(path.sep)
			.join('/');

		const check = (node) => {
			if (typeof node.source?.value !== 'string') return;
			const message = findViolation({ file, source: node.source.value });
			if (message) context.report({ node: node.source, message });
		};

		return {
			ImportDeclaration: check,
			ExportNamedDeclaration: check,
			ExportAllDeclaration: check,
			ImportExpression: check,
		};
	},
};
