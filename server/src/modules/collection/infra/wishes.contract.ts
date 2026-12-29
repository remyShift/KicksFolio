import type { Reference } from '@/modules/catalog/domain/reference';
import {
	itBehavesLikeAWishRepository,
	KAYANO,
	SAMBA,
} from '@/modules/collection/infra/wish-repository.contract';

import type { Wishes } from '../domain/wishes';

/**
 * What every `Wishes` does: the same as the wishes of the app, and refusing what does not
 * exist. `create` starts from a catalogue holding `known`.
 */
export function itBehavesLikeWishes(
	create: (known: Reference[]) => Promise<{
		wishes: Wishes;
		accountId: string;
		otherAccountId: string;
	}>
) {
	itBehavesLikeAWishRepository(() => create([SAMBA, KAYANO]));

	it('says when each reference was wished', async () => {
		const { wishes, accountId } = await create([SAMBA]);
		await wishes.add(accountId, SAMBA.id);

		const [wish] = await wishes.list(accountId);
		expect(new Date(wish!.addedAt).toISOString()).toBe(wish!.addedAt);
	});

	it('refuses a reference that does not exist', async () => {
		const { wishes, accountId } = await create([SAMBA]);

		await expect(wishes.add(accountId, KAYANO.id)).rejects.toMatchObject({
			reason: 'not_found',
		});
		expect(await wishes.list(accountId)).toEqual([]);
	});
}
