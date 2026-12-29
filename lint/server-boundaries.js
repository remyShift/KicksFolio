import path from 'node:path';

import { locate } from './module-boundaries.js';

/**
 * The files written before these rules, relative to `server/src/`. Each leaves the list
 * when its context is split into layers. Never add one.
 */
export const NOT_LAYERED_YET = [
	'files/remove-files-of.ts',
	'modules/account/auth.ts',
	'modules/account/profile.ts',
	'modules/account/routes.ts',
	'modules/account/schema.ts',
	'modules/catalog/complete-reference.ts',
	'modules/catalog/find-or-create.ts',
	'modules/collection/items.ts',
	'modules/collection/photos.ts',
	'modules/collection/routes.ts',
	'modules/collection/schema.ts',
	'modules/notifications/expo-push.ts',
	'modules/notifications/notifier.ts',
	'modules/notifications/routes.ts',
	'modules/notifications/schema.ts',
	'modules/sharing/routes.ts',
	'modules/sharing/schema.ts',
	'modules/sharing/share-page.ts',
	'modules/social/collectors.ts',
	'modules/social/routes.ts',
	'modules/social/schema.ts',
];

const LAYERS = ['domain', 'features', 'infra', 'index'];
const DATABASE_PACKAGE = /^(drizzle-orm|pg)(\/|$)/;
const SHARED_WITH_APP = /^@\/(kernel|modules\/[^/]+\/domain)\//;
/** They know no context. Only the list of tables, in database/, names them all. */
const WITHOUT_CONTEXT = ['http', 'files', 'email', 'github', 'database'];

const SHARED_ADAPTERS = ['files', 'email', 'github'];

const isRoute = (file) => path.posix.basename(file) === 'route.ts';
const isTest = (file) =>
	/\.test\.ts$/.test(file) || path.posix.basename(file).startsWith('test-');

function findPackageViolation({ file, source, from }) {
	if (from.zone === 'kernel' || from.layer === 'domain') {
		return 'Domain and kernel code imports no package.';
	}
	if (from.layer === 'features' && !isRoute(file)) {
		return 'A use case imports no package: it receives ports.';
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

	const to = locate(path.posix.join(path.posix.dirname(file), source));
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
	if (to.zone !== 'modules') return null;

	// `modules/<context>/schema` is where the tables of NOT_LAYERED_YET still are.
	const isTables =
		['infra', 'schema'].includes(to.layer) &&
		/\/(schema|rows)$/.test(source);
	if (WITHOUT_CONTEXT.includes(from.zone)) {
		return from.zone === 'database' && isTables
			? null
			: `${from.zone}/ knows no context.`;
	}
	if (!inModules) {
		// A file of NOT_LAYERED_YET has none of these layers.
		return ['domain', 'features'].includes(to.layer)
			? `Import the ${to.context} context through its index.ts.`
			: null;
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
		if (NOT_LAYERED_YET.includes(file)) return {};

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
