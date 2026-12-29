import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

const MODULES = path.join(__dirname, '..', 'src', 'modules');
const MAX_SLICE_FILES = 15;

const foldersIn = (folder) =>
	readdirSync(folder, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map(({ name }) => name);

/** A new context may have no slice yet. */
const slices = foldersIn(MODULES)
	.map((context) => path.join(context, 'features'))
	.filter((features) => existsSync(path.join(MODULES, features)))
	.flatMap((features) =>
		foldersIn(path.join(MODULES, features)).map((slice) =>
			path.join(features, slice)
		)
	);

const countFiles = (slice) =>
	readdirSync(path.join(MODULES, slice), {
		recursive: true,
		withFileTypes: true,
	}).filter((entry) => entry.isFile()).length;

/** See ARCHITECTURE.md: beyond that, split the slice by intention. */
it.each(slices)(`%s holds ${MAX_SLICE_FILES} files at most`, (slice) => {
	expect(countFiles(slice)).toBeLessThanOrEqual(MAX_SLICE_FILES);
});
