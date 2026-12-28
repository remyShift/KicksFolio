import { readdirSync } from 'node:fs';
import path from 'node:path';

const READS_CATALOG = ['collection', 'sharing', 'social'];
const MAX_SLICE_FILES = 15;
/** What calls the server. */
const SERVER_CLIENT = 'platform/server';
const WITHOUT_SERVER = ['modules', 'ui', 'support'];
const JOINS_CONTEXTS = ['app', 'composition'];

/** Where a path relative to `src/` sits: its zone and, in a context, its layer and slice. */
export function locate(file) {
	const [zone, context, layer, slice, inSlice] = file.split('/');
	if (zone !== 'modules') return { zone };
	if (!layer || /^index(\.tsx?)?$/.test(layer)) {
		return { zone, context, layer: 'index' };
	}
	return layer === 'features' && inSlice
		? { zone, context, layer, slice }
		: { zone, context, layer };
}

/** Path relative to `src/` of an import, or null for a package. */
function resolveImport(source, file) {
	if (source.startsWith('@/')) return source.slice(2);
	if (source.startsWith('.')) {
		return path.posix.join(path.posix.dirname(file), source);
	}
	return null;
}

/** Why `file` (relative to `src/`) cannot import `source`, or null when it can. */
export function findViolation({ file, source }) {
	const from = locate(file);
	const isTest = /\.test\.tsx?$/.test(file);
	const imported = resolveImport(source, file);
	const inModules = from.zone === 'modules';

	if (imported === null) {
		const isPure = from.layer === 'domain' || from.zone === 'kernel';
		return isPure && !isTest
			? 'Domain and kernel code imports no package.'
			: null;
	}

	if (
		imported === SERVER_CLIENT &&
		WITHOUT_SERVER.includes(from.zone) &&
		from.layer !== 'infra'
	) {
		return 'Only infra/ talks to the server.';
	}
	const to = locate(imported);

	// Tests of what joins several contexts build each from its in-memory adapters.
	if (from.zone === '__tests__' || (from.zone === 'composition' && isTest)) {
		return null;
	}

	if (from.zone === 'kernel' && to.zone !== 'kernel') {
		return 'The kernel imports nothing from the app.';
	}
	if (['ui', 'platform'].includes(from.zone) && to.zone === 'modules') {
		return `${from.zone}/ knows no context.`;
	}
	if (inModules && to.zone === 'composition') {
		return 'A context receives its adapters, it does not import composition/.';
	}
	if (to.zone === 'composition' && !JOINS_CONTEXTS.includes(from.zone)) {
		return 'Only app/ imports composition/.';
	}

	if (to.zone !== 'modules') {
		return from.layer === 'domain' && to.zone !== 'kernel'
			? 'Domain code imports only its own domain and the kernel.'
			: null;
	}

	if (!inModules || from.context !== to.context) {
		if (to.layer === 'infra') {
			return from.zone === 'composition'
				? null
				: 'Only composition/ imports infra/.';
		}
		const isReadByServer = ['domain', 'infra'].includes(from.layer);
		const readsCatalogDomain =
			isReadByServer && to.context === 'catalog' && to.layer === 'domain';
		if (to.layer !== 'index' && !readsCatalogDomain) {
			return `Import the ${to.context} context through its index.ts.`;
		}
		if (!inModules) return null;
		if (to.context !== 'catalog' || !READS_CATALOG.includes(from.context)) {
			return `The ${from.context} context cannot import ${to.context}.`;
		}
		return isReadByServer && to.layer === 'index' && !isTest
			? 'domain/ and infra/ import the domain of catalog, not its index.ts.'
			: null;
	}

	if (to.layer === 'index' && from.layer !== 'index') {
		return 'Inside a context, import the file itself, not index.ts.';
	}
	if (from.layer === 'domain' && to.layer !== 'domain') {
		return 'Domain code imports only its own domain and the kernel.';
	}
	if (to.layer === 'infra' && from.layer !== 'infra' && !isTest) {
		return 'Only composition/ imports infra/.';
	}
	if (to.layer === 'features') {
		if (from.layer === 'infra' || from.layer === 'shared') {
			return `${from.layer}/ cannot import a slice.`;
		}
		if (from.layer === 'features' && from.slice !== to.slice) {
			return 'A slice never imports another slice.';
		}
	}
	return null;
}

function countSliceFiles(file) {
	const directory = file.split('/').slice(0, 4).join('/');
	return readdirSync(path.join('src', directory), {
		recursive: true,
		withFileTypes: true,
	}).filter((entry) => entry.isFile()).length;
}

export default {
	meta: { type: 'problem', schema: [] },
	create(context) {
		const file = path
			.relative(path.join(context.cwd, 'src'), context.filename)
			.split(path.sep)
			.join('/');

		const check = (node) => {
			if (typeof node.source?.value !== 'string') return;
			const message = findViolation({ file, source: node.source.value });
			if (message) context.report({ node: node.source, message });
		};

		return {
			Program(node) {
				const { layer, slice } = locate(file);
				if (layer !== 'features' || !slice) return;
				const count = countSliceFiles(file);
				if (count > MAX_SLICE_FILES) {
					context.report({
						node,
						message: `The ${slice} slice has ${count} files, split it by intention (maximum ${MAX_SLICE_FILES}).`,
					});
				}
			},
			ImportDeclaration: check,
			ExportNamedDeclaration: check,
			ExportAllDeclaration: check,
			ImportExpression: check,
		};
	},
};
