import {
	KAYANO,
	SAMBA,
} from '@/modules/collection/infra/wish-repository.contract';

import { createMemoryWishes } from '../../infra/memory-wishes';
import { addWish } from './add-wish';

function setUp() {
	const wishes = createMemoryWishes([SAMBA]);
	const complete = vi.fn(async () => {});
	return { wishes, complete, add: addWish({ wishes, complete }) };
}

describe('adding a wish', () => {
	it('keeps it, then completes its reference', async () => {
		const { wishes, complete, add } = setUp();
		complete.mockImplementation(async () => {
			expect(await wishes.list('ada')).toHaveLength(1);
		});

		await add('ada', SAMBA.id);

		expect(complete).toHaveBeenCalledExactlyOnceWith('ada', SAMBA.id);
	});

	it('searches nothing for a reference that does not exist', async () => {
		const { complete, add } = setUp();

		await expect(add('ada', KAYANO.id)).rejects.toMatchObject({
			reason: 'not_found',
		});
		expect(complete).not.toHaveBeenCalled();
	});
});
