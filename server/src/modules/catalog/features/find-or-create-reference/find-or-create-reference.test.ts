import type { Reference } from '@/modules/catalog/domain/reference';

import { OTHER_BRAND_ID } from '../../domain/references';
import { createMemoryReferences } from '../../infra/memory-references';
import {
	type DescribedReference,
	findOrCreateReference,
} from './find-or-create-reference';

const SAMBA: Reference = {
	id: 'samba',
	brand: { id: 2, name: 'Adidas' },
	model: 'Samba OG',
	sku: 'B75806',
	gender: 'men',
	description: null,
	imageUrl: null,
};

const described = (
	changes: Partial<DescribedReference> = {}
): DescribedReference => ({
	brand: { id: 2 },
	model: 'Gazelle',
	sku: null,
	gender: 'men',
	description: null,
	...changes,
});

const find = (changes?: Partial<DescribedReference>) => {
	const references = createMemoryReferences([SAMBA]);
	return findOrCreateReference(references, 'ada', described(changes));
};

describe('the reference that someone describes', () => {
	it('is the one with this SKU, whatever its name', async () => {
		expect(await find({ sku: 'B75806', model: 'Another' })).toBe('samba');
	});

	it('is the same model of the brand, however it is typed', async () => {
		expect(await find({ model: ' samba  og' })).toBe('samba');
	});

	it('is the same model of Jordan, typed with the brand or not', async () => {
		const brand = { id: 6, name: 'Jordan' };
		const references = createMemoryReferences([
			{ ...SAMBA, id: 'jordan-4', brand, model: '4 Retro', sku: 'TEST' },
		]);

		expect(
			await findOrCreateReference(
				references,
				'ada',
				described({ brand, model: 'Jordan 4 Retro' })
			)
		).toBe('jordan-4');
	});

	it.each([
		['another model', {}],
		['another brand', { model: 'Samba OG', brand: { id: 1 } }],
		['another gender', { model: 'Samba OG', gender: 'women' as const }],
	])('is a new one for %s', async (_, changes) => {
		expect(await find(changes)).not.toBe('samba');
	});

	it('is created without its SKU, which nothing proves', async () => {
		const references = createMemoryReferences();

		const id = await findOrCreateReference(
			references,
			'ada',
			described({ sku: 'FAKE-001', description: 'Mine' })
		);

		expect(await references.bySku('FAKE-001')).toBeNull();
		expect(await references.claimModels(2, 'men')).toEqual([
			{ id, model: 'Gazelle' },
		]);
	});

	it('is of the brand "Other" without a brand', async () => {
		const references = createMemoryReferences();

		const id = await findOrCreateReference(
			references,
			'ada',
			described({ brand: null })
		);

		expect(await references.claimModels(OTHER_BRAND_ID, 'men')).toEqual([
			{ id, model: 'Gazelle' },
		]);
	});
});
