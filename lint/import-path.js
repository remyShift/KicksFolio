/** Biome runs the rules without the modules of Node, `node:path` included. */
export const baseName = (file) => file.split('/').pop();

/** Where the relative import `source`, written in `file`, leads. */
export function followImport(file, source) {
	const folders = file.split('/').slice(0, -1);
	for (const step of source.split('/')) {
		if (step === '..') folders.pop();
		else if (step !== '.') folders.push(step);
	}
	return folders.join('/');
}
