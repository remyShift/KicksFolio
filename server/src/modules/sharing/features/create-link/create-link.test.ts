import { EVERYTHING } from '@/modules/sharing/domain/shared-collection.fixtures';

import { createLink } from './create-link';

const NOW = new Date('2026-12-29T10:00:00Z');

function setUp() {
	const links = { add: vi.fn(async () => {}) };
	return { links, create: createLink(links, () => NOW) };
}

it('keeps what the link shows, under a token that nobody can guess', async () => {
	const { links, create } = setUp();

	const token = await create('ada', EVERYTHING, 'week');

	expect(links.add).toHaveBeenCalledExactlyOnceWith({
		token,
		ownerId: 'ada',
		filters: EVERYTHING,
		expiresAt: new Date('2027-01-05T10:00:00Z'),
	});
	// 128 random bits.
	expect(token).toMatch(/^[\w-]{22}$/);
	expect(await create('ada', EVERYTHING, 'week')).not.toBe(token);
});

it('gives no end to a permanent link', async () => {
	const { links, create } = setUp();

	await create('ada', EVERYTHING, 'permanent');

	expect(links.add).toHaveBeenCalledWith(
		expect.objectContaining({ expiresAt: null })
	);
});
