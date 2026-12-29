import { EVERYTHING } from '@/modules/sharing/domain/shared-collection.fixtures';

import { createLink } from './create-link';

it('keeps what the link shows, under a token that nobody can guess', async () => {
	const links = { add: vi.fn(async () => {}) };
	const create = createLink(links);

	const token = await create('ada', EVERYTHING);

	expect(links.add).toHaveBeenCalledExactlyOnceWith({
		token,
		ownerId: 'ada',
		filters: EVERYTHING,
	});
	// 128 random bits.
	expect(token).toMatch(/^[\w-]{22}$/);
	expect(await create('ada', EVERYTHING)).not.toBe(token);
});
