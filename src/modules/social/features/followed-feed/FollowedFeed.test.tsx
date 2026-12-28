import { fireEvent, render, screen } from '@testing-library/react-native';

import { ALICE, BOB, DUNK, GAZELLE } from '../../domain/collector.fixtures';
import { createMemoryCollectors } from '../../infra/memory-collectors';
import { ACCOUNT_ID, socialWrapper } from '../../shared/social-wrapper';
import { FollowedFeed } from './FollowedFeed';

async function setup(collectors = createMemoryCollectors()) {
	const onOpen = jest.fn();
	const onBrowse = jest.fn();
	await render(<FollowedFeed onOpen={onOpen} onBrowse={onBrowse} />, {
		wrapper: socialWrapper(collectors),
	});
	return { onOpen, onBrowse };
}

describe('FollowedFeed', () => {
	it('shows the collections I follow, the latest addition first', async () => {
		const collectors = createMemoryCollectors([ALICE, BOB], {
			[ALICE.id]: [GAZELLE],
			[BOB.id]: [DUNK],
		});
		await collectors.follow(ACCOUNT_ID, ALICE.id);
		await collectors.follow(ACCOUNT_ID, BOB.id);
		const { onOpen } = await setup(collectors);

		const names = await screen.findAllByText(/^@/);
		expect(names.map(({ props }) => props.children.join(''))).toEqual([
			'@bob',
			'@alice',
		]);
		expect(screen.getAllByText('1 shoes')).toHaveLength(2);

		await fireEvent.press(screen.getAllByTestId('collection-card')[0]);
		expect(onOpen).toHaveBeenCalledWith(BOB.id);
	});

	it('invites to find someone when I follow nobody', async () => {
		const { onBrowse } = await setup();

		expect(await screen.findByText('No following users')).toBeOnTheScreen();
		await fireEvent(screen.getByText('Browse'), 'touchEnd');

		expect(onBrowse).toHaveBeenCalled();
	});

	it('tells a failure from nobody', async () => {
		await setup({
			...createMemoryCollectors(),
			followedBy: () => Promise.reject(new Error('offline')),
		});

		expect(
			await screen.findByText(
				'The collections you follow could not be loaded'
			)
		).toBeOnTheScreen();
		expect(screen.queryByText('Browse')).toBeNull();
	});
});
