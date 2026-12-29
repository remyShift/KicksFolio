import { follow } from './follow';

function setUp({ isNew = true } = {}) {
	const follows = { add: vi.fn(async () => isNew) };
	const tellFollowed = vi.fn(async () => {});
	return { follows, tellFollowed, start: follow({ follows, tellFollowed }) };
}

describe('following someone', () => {
	it('tells them', async () => {
		const { follows, tellFollowed, start } = setUp();

		await start('ada', 'bob');

		expect(follows.add).toHaveBeenCalledExactlyOnceWith('ada', 'bob');
		expect(tellFollowed).toHaveBeenCalledExactlyOnceWith('ada', 'bob');
	});

	it('tells nothing to someone already followed', async () => {
		const { tellFollowed, start } = setUp({ isNew: false });

		await start('ada', 'bob');

		expect(tellFollowed).not.toHaveBeenCalled();
	});

	it('is not for oneself', async () => {
		const { follows, tellFollowed, start } = setUp();

		await expect(start('ada', 'ada')).rejects.toMatchObject({
			reason: 'invalid',
		});
		expect(follows.add).not.toHaveBeenCalled();
		expect(tellFollowed).not.toHaveBeenCalled();
	});
});
