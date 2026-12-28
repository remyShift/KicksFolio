import type { Reference } from '@/modules/catalog/domain/reference';

import type { WishRepository } from '../domain/wish-repository';

export const SAMBA: Reference = {
	id: 'b3c1f6de-0a55-4b0c-9a53-3f6b1f0f7a01',
	brand: { id: 2, name: 'Adidas' },
	model: 'Samba OG',
	sku: 'B75806',
	gender: 'men',
	description: 'White and black',
	imageUrl: 'https://images.test/samba.png',
};

export const KAYANO: Reference = {
	id: 'b3c1f6de-0a55-4b0c-9a53-3f6b1f0f7a02',
	brand: { id: 7, name: 'Asics' },
	model: 'Gel-Kayano 14',
	sku: null,
	gender: 'women',
	description: null,
	imageUrl: null,
};

/** What every WishRepository does. `create` starts from a catalogue holding SAMBA and KAYANO. */
export function itBehavesLikeAWishRepository(
	create: () => Promise<{
		wishes: WishRepository;
		accountId: string;
		otherAccountId: string;
	}>
) {
	it('starts empty', async () => {
		const { wishes, accountId } = await create();

		expect(await wishes.list(accountId)).toEqual([]);
	});

	it('lists the wished references, most recent first', async () => {
		const { wishes, accountId } = await create();
		await wishes.add(accountId, SAMBA.id);
		await wishes.add(accountId, KAYANO.id);

		const list = await wishes.list(accountId);

		expect(list.map((wish) => wish.reference)).toEqual([KAYANO, SAMBA]);
	});

	it('keeps one wish when the same reference is added twice', async () => {
		const { wishes, accountId } = await create();
		await wishes.add(accountId, SAMBA.id);
		await wishes.add(accountId, SAMBA.id);

		expect(await wishes.list(accountId)).toHaveLength(1);
	});

	it('removes a wish, and accepts to remove it again', async () => {
		const { wishes, accountId } = await create();
		await wishes.add(accountId, SAMBA.id);
		await wishes.add(accountId, KAYANO.id);

		await wishes.remove(accountId, SAMBA.id);
		await wishes.remove(accountId, SAMBA.id);

		const list = await wishes.list(accountId);
		expect(list.map((wish) => wish.reference.id)).toEqual([KAYANO.id]);
	});

	it('keeps the wishes of each account apart', async () => {
		const { wishes, accountId, otherAccountId } = await create();
		await wishes.add(accountId, SAMBA.id);
		await wishes.add(otherAccountId, SAMBA.id);

		await wishes.remove(otherAccountId, SAMBA.id);

		expect(await wishes.list(accountId)).toHaveLength(1);
		expect(await wishes.list(otherAccountId)).toEqual([]);
	});
}
