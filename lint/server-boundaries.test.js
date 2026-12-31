import { findViolation } from './server-boundaries';
import { lintCode } from './testing/lint-code';

const useCase = 'modules/collection/features/add-item/add-item.ts';
const route = 'modules/collection/features/add-item/route.ts';
const domain = 'modules/collection/domain/items.ts';
const adapter = 'modules/collection/infra/drizzle-items.ts';

describe('server boundaries', () => {
	it.each([
		['its own domain', useCase, '../../domain/items'],
		['a file of its own slice', useCase, './lost-photos'],
		['another context', useCase, '../../../catalog'],
		['the kernel', useCase, '../../../../kernel/business-error'],
		['the domain of the app', useCase, '@/modules/catalog/domain/brand'],
		['zod in a route', route, 'zod'],
		['http/ in a route', route, '../../../../http/route'],
		[
			'http/ in the page of a route',
			'modules/sharing/features/open-link/page.ts',
			'../../../../http/html',
		],
		['the domain of the app in a domain', domain, '@/kernel/shoe-size'],
		['a database package in infra/', adapter, 'drizzle-orm'],
		['the database in infra/', adapter, '../../../database/database'],
		[
			'the tables of another context in infra/',
			adapter,
			'../../catalog/infra/schema',
		],
		[
			'the tables in database/',
			'database/schema.ts',
			'../modules/catalog/infra/schema',
		],
		[
			'what reads the rows of another context in infra/',
			adapter,
			'../../catalog/infra/rows',
		],
		[
			'infra/ in composition/',
			'composition/routes.ts',
			'../modules/collection/infra/drizzle-items',
		],
		[
			'its routes in the index of a context',
			'modules/collection/index.ts',
			'./features/add-item/route',
		],
		[
			'anything in a test',
			'modules/collection/features/add-item/add-item.test.ts',
			'../../infra/memory-items',
		],
		[
			'the suite of the app in a suite shared by adapters',
			'modules/collection/infra/wishes.contract.ts',
			'@/modules/collection/infra/wish-repository.contract',
		],
		['express in create-app.ts', 'create-app.ts', 'express'],
		['a shared adapter in infra/', adapter, '../../../files/files'],
		['the index of a context in main.ts', 'main.ts', './modules/catalog'],
		['express in http/', 'http/route.ts', 'express'],
		['infra/ in main.ts', 'main.ts', './modules/catalog/infra/pckt'],
		[
			'Better Auth in its folder',
			'modules/account/infra/better-auth/auth.ts',
			'better-auth/minimal',
		],
		[
			'the tables of Better Auth in database/',
			'database/schema.ts',
			'../modules/account/infra/better-auth/schema',
		],
	])('allow %s', (_, file, source) => {
		expect(findViolation({ file, source })).toBeNull();
	});

	it.each([
		['a package in a domain', domain, 'zod', /no package/],
		['a package in a use case', useCase, 'drizzle-orm', /no package/],
		['express in a route', route, 'express', /http\//],
		['a database package in a route', route, 'drizzle-orm', /infra\//],
		[
			'a database package in composition/',
			'composition/routes.ts',
			'pg',
			/infra\//,
		],
		[
			'the database in a route',
			route,
			'../../../../database/database',
			/infra\//,
		],
		['http/ in a use case', useCase, '../../../../http/errors', /route/],
		['http/ in infra/', adapter, '../../../http/errors', /route/],
		['http/ in a domain', domain, '../../../http/errors', /own domain/],
		[
			'infra/ in a use case',
			useCase,
			'../../infra/drizzle-items',
			/composition/,
		],
		['infra/ in a domain', domain, '../infra/schema', /own domain/],
		[
			'infra/ in the index of a context',
			'modules/collection/index.ts',
			'./infra/drizzle-items',
			/composition/,
		],
		['another slice', useCase, '../edit-item/edit-item', /another slice/],
		[
			'a slice in infra/',
			adapter,
			'../features/add-item/add-item',
			/slice/,
		],
		[
			'the inside of another context',
			useCase,
			'../../../catalog/domain/references',
			/index\.ts/,
		],
		[
			'the adapter of another context in infra/',
			adapter,
			'../../catalog/infra/drizzle-references',
			/tables/,
		],
		['another context in a domain', domain, '../../catalog', /own domain/],
		[
			'composition/ in a context',
			useCase,
			'../../../../composition/routes',
			/receives/,
		],
		['express in files/', 'files/picture.ts', 'express', /http\//],
		[
			'express in composition/',
			'composition/routes.ts',
			'express',
			/http\//,
		],
		[
			'a shared adapter in a use case',
			useCase,
			'../../../../files/files',
			/ports/,
		],
		[
			'a shared adapter in a route',
			route,
			'../../../../email/send-email',
			/ports/,
		],
		[
			'the inside of a context in composition/',
			'composition/routes.ts',
			'../modules/support/domain/bug-report',
			/index\.ts/,
		],
		[
			'a slice in composition/',
			'composition/routes.ts',
			'../modules/support/features/report-bug/route',
			/index\.ts/,
		],
		[
			'the database in http/',
			'http/rate-limit.ts',
			'../database/database',
			/infra\//,
		],
		[
			'a context in http/',
			'http/route.ts',
			'../modules/account',
			/no context/,
		],
		[
			'a context in the kernel',
			'kernel/business-error.ts',
			'../modules/account',
			/kernel/,
		],
		[
			'the tables of a context outside its infra/',
			'database/schema.ts',
			'../modules/account/schema',
			/no context/,
		],
		[
			'a file outside the layers in composition/',
			'composition/routes.ts',
			'../modules/account/routes',
			/index\.ts/,
		],
		[
			'infra/ in create-app.ts',
			'create-app.ts',
			'./modules/account/infra/better-auth',
			/composition/,
		],
		['React code of the app', useCase, '@/modules/catalog', /domain/],
		[
			'a file outside the layers',
			'modules/collection/items.ts',
			'zod',
			/layer/,
		],
		[
			'Better Auth elsewhere in the infra/ of account',
			'modules/account/infra/drizzle-profiles.ts',
			'better-auth/node',
			/better-auth\//,
		],
		[
			'a plugin of Better Auth in main.ts',
			'main.ts',
			'@better-auth/expo',
			/better-auth\//,
		],
		[
			'the tables of Better Auth in another context',
			adapter,
			'../../account/infra/better-auth/schema',
			/better-auth\//,
		],
		[
			'the list of all the tables in infra/',
			adapter,
			'../../../database/schema',
			/its context/,
		],
		[
			'the tables of Better Auth in the rest of account',
			'modules/account/infra/drizzle-profiles.ts',
			'./better-auth/schema',
			/better-auth\//,
		],
	])('refuse %s', (_, file, source, reason) => {
		expect(findViolation({ file, source })).toMatch(reason);
	});
});

it('checks the imports of the server in pnpm run lint', () => {
	const code = "import express from 'express';\nexpress();";

	expect(lintCode(code, `server/src/${useCase}`)).toContain(
		'A use case imports no package: it receives ports.'
	);
});
