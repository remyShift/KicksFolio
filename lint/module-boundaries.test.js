import { findViolation, locate } from './module-boundaries';
import { lintCode } from './testing/lint-code';

const addItem = 'modules/collection/features/add-item/AddItemScreen.tsx';
const item = 'modules/collection/domain/item.ts';

describe('module boundaries', () => {
	it.each([
		['a package', addItem, 'react'],
		['a file of its own slice', addItem, './useAddItem'],
		['its own domain', addItem, '../../domain/item'],
		['its shared folder', addItem, '@/modules/collection/shared/ItemCard'],
		['catalog', addItem, '@/modules/catalog'],
		['code not migrated yet', addItem, '@/components/ui/buttons/Button'],
	])('lets a slice import %s', (_, file, source) => {
		expect(findViolation({ file, source })).toBeNull();
	});

	it.each([
		['another slice', '../edit-item/useEditItem', /another slice/],
		[
			'another slice by alias',
			'@/modules/collection/features/edit-item/useEditItem',
			/another slice/,
		],
		['infra', '../../infra/memory-items', /composition/],
		['composition', '@/composition/repositories', /receives its adapters/],
		[
			'the inside of catalog',
			'@/modules/catalog/domain/reference',
			/index\.ts/,
		],
		[
			'a context other than catalog',
			'@/modules/account',
			/cannot import account/,
		],
		['its own index', '@/modules/collection', /file itself/],
		[
			'the client of the server',
			'@/platform/server',
			/talks to the server/,
		],
	])('stops a slice from importing %s', (_, source, reason) => {
		expect(findViolation({ file: addItem, source })).toMatch(reason);
	});

	it('lets a slice test use the in-memory adapter', () => {
		expect(
			findViolation({
				file: 'modules/collection/features/add-item/add-item.test.ts',
				source: '../../infra/memory-items',
			})
		).toBeNull();
	});

	it.each([
		['its own domain', './condition'],
		['the kernel', '@/kernel/shoe-size'],
		['the domain of catalog', '@/modules/catalog/domain/reference'],
	])('lets a domain import %s', (_, source) => {
		expect(findViolation({ file: item, source })).toBeNull();
	});

	it.each([
		['a package', 'zod'],
		['the index of catalog', '@/modules/catalog'],
		['the domain of another context', '@/modules/account/domain/account'],
		['a slice', '../features/add-item/add-item'],
		['shared', '../shared/ItemCard'],
		['app code', '@/platform/server'],
	])('stops a domain from importing %s', (_, source) => {
		expect(findViolation({ file: item, source })).not.toBeNull();
	});

	it('makes an adapter read the domain of catalog, not its index', () => {
		const file = 'modules/collection/infra/memory-items.ts';

		expect(
			findViolation({
				file,
				source: '@/modules/catalog/domain/reference',
			})
		).toBeNull();
		expect(
			findViolation({ file, source: '@/modules/catalog' })
		).not.toBeNull();
	});

	it('lets only collection, sharing and social import catalog', () => {
		const importCatalog = (context) =>
			findViolation({
				file: `modules/${context}/shared/labels.ts`,
				source: '@/modules/catalog',
			});

		expect(importCatalog('sharing')).toBeNull();
		expect(importCatalog('social')).toBeNull();
		expect(importCatalog('notifications')).toMatch(/cannot import/);
	});

	it('lets only composition import infra', () => {
		const source = '@/modules/collection/infra/http-items';

		expect(
			findViolation({ file: 'composition/repositories.ts', source })
		).toBeNull();
		expect(findViolation({ file: 'app/_layout.tsx', source })).toMatch(
			/composition/
		);
	});

	it('lets the tests of the screens import in-memory adapters', () => {
		expect(
			findViolation({
				file: '__tests__/app/index.test.tsx',
				source: '@/modules/collection/infra/memory-items',
			})
		).toBeNull();
	});

	it('lets infra import the client of the server but no slice', () => {
		const file = 'modules/collection/infra/http-items.ts';

		expect(findViolation({ file, source: '@/platform/server' })).toBeNull();
		expect(
			findViolation({ file, source: '../features/add-item/add-item' })
		).toMatch(/cannot import a slice/);
	});

	it.each(['ui/Button.tsx', 'support/BugReport.tsx'])(
		'keeps the server out of %s',
		(file) => {
			expect(
				findViolation({ file, source: '@/platform/server' })
			).toMatch(/talks to the server/);
			expect(
				findViolation({ file, source: '@/composition/server-backend' })
			).toMatch(/Only app/);
		}
	);

	it('has no slice for a file at the root of features', () => {
		expect(locate('modules/collection/features/index.ts').slice).toBe(
			undefined
		);
		expect(locate(addItem).slice).toBe('add-item');
	});

	it('keeps routes on the index of a context', () => {
		const file = 'app/(app)/(tabs)/wishlist.tsx';

		expect(
			findViolation({ file, source: '@/modules/collection' })
		).toBeNull();
		expect(
			findViolation({
				file,
				source: '@/modules/collection/features/browse-wishes/WishList',
			})
		).toMatch(/index\.ts/);
	});

	it('keeps the kernel and ui free of contexts', () => {
		expect(
			findViolation({
				file: 'kernel/shoe-size.ts',
				source: '@/modules/collection',
			})
		).not.toBeNull();
		expect(
			findViolation({
				file: 'ui/Button.tsx',
				source: '@/modules/collection',
			})
		).not.toBeNull();
	});
});

describe('pnpm run lint', () => {
	it.each([
		['an import', "import { edit } from '../edit-item/edit';\nedit();"],
		['an export', "export { edit } from '../edit-item/edit';"],
		['an export of everything', "export * from '../edit-item/edit';"],
		['a type', "export type { Edit } from '../edit-item/edit';"],
		[
			'an import while it runs',
			"export const edit = () => import('../edit-item/edit');",
		],
	])('refuses another slice in %s', (_, code) => {
		expect(lintCode(code, `src/${addItem}`)).toContain(
			'A slice never imports another slice.'
		);
	});
});
