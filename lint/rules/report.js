import { registerDiagnostic } from '@biomejs/runtime/plugin';

export const refuse = (node, message) =>
	registerDiagnostic(node, 'error', message);

/** Where a file sits below `root` ("src/", "server/src/"), or null. */
export function pathBelow(root, filePath) {
	const file = filePath.replaceAll('\\', '/');
	const start = `/${file}`.lastIndexOf(`/${root}`);
	return start === -1 ? null : file.slice(start + root.length);
}

export const isTest = (filePath) =>
	/(\.(test|contract)\.tsx?$)|\/__tests__\/|\/test-[^/]+\.ts$/.test(filePath);
