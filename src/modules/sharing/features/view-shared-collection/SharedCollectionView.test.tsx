import { Pressable, Text } from 'react-native';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { UnreachableError } from '@/platform/unreachable';

import {
	DUNK,
	EVERYTHING,
	GAZELLE,
	OWNER,
} from '../../domain/shared-collection.fixtures';
import { createMemorySharedCollections } from '../../infra/memory-shared-collections';
import { sharingWrapper } from '../../shared/sharing-wrapper';
import { SharedCollectionView } from './SharedCollectionView';

const createCollections = () =>
	createMemorySharedCollections({
		owner: { owner: OWNER, items: [DUNK, GAZELLE], clothes: [] },
	});

async function setup(sharedCollections = createCollections()) {
	const address = await sharedCollections.share(
		'owner',
		{
			...EVERYTHING,
			brands: ['Nike'],
		},
		'week'
	);
	const token = new URL(address).searchParams.get('token') ?? '';
	const open = jest.spyOn(sharedCollections, 'open');

	const show = (tokenToOpen = token) =>
		render(
			<SharedCollectionView
				token={tokenToOpen}
				onLeave={jest.fn()}
				renderCollection={({ owner, items }, { onRefresh }) => (
					<Pressable onPress={onRefresh}>
						<Text>{owner.username}</Text>
						{items.map(({ id, details }) => (
							<Text key={id}>{details.reference.model}</Text>
						))}
					</Pressable>
				)}
			/>,
			{ wrapper: sharingWrapper(sharedCollections) }
		);
	return { open, show };
}

describe('SharedCollectionView', () => {
	it('shows what the link holds', async () => {
		const { show } = await setup();
		await show();

		expect(await screen.findByText('collector')).toBeOnTheScreen();
		expect(screen.getByText('Dunk Low')).toBeOnTheScreen();
		expect(screen.queryByText('Gazelle')).toBeNull();
	});

	it('waits while it opens', async () => {
		const { open, show } = await setup();
		open.mockReturnValue(new Promise(() => {}));
		await show();

		expect(
			screen.getByText('Loading shared collection...')
		).toBeOnTheScreen();
	});

	it('tells an unknown link from a failure', async () => {
		const { open, show } = await setup();
		const { unmount } = await show('unknown');
		expect(
			await screen.findByText('Shared collection not found or expired')
		).toBeOnTheScreen();
		await unmount();

		open.mockRejectedValue(new Error('offline'));
		await show();
		expect(
			await screen.findByText('This collection could not be loaded')
		).toBeOnTheScreen();
		expect(screen.getByText('Back')).toBeOnTheScreen();
	});

	it('keeps its messages off the edges of the screen, however large the text', async () => {
		const { open, show } = await setup();
		open.mockReturnValue(new Promise(() => {}));
		const { unmount } = await show();
		expect(screen.getByTestId('opening').props.className).toContain('px-6');
		expect(
			screen.getByText('Loading shared collection...').props.className
		).toContain('text-center');
		await unmount();

		open.mockRejectedValue(new Error('offline'));
		await show();
		expect(
			(await screen.findByTestId('not-opened')).props.className
		).toContain('px-6');
	});

	it('opens at the next try, once the server can be reached', async () => {
		const { open, show } = await setup();
		open.mockRejectedValueOnce(new UnreachableError());
		await show();
		expect(
			await screen.findByText(
				'The server does not answer. Check your connection, then try again.'
			)
		).toBeOnTheScreen();

		await fireEvent.press(screen.getByText('Try again'));

		expect(await screen.findByText('Dunk Low')).toBeOnTheScreen();
	});

	it('has nothing to try again for an unknown link', async () => {
		const { show } = await setup();
		await show('unknown');

		expect(await screen.findByText('Back')).toBeOnTheScreen();
		expect(screen.queryByText('Try again')).toBeNull();
	});

	it('keeps the collection on screen when a refresh fails', async () => {
		const { open, show } = await setup();
		await show();
		await screen.findByText('Dunk Low');

		open.mockRejectedValue(new Error('offline'));
		await fireEvent.press(screen.getByText('collector'));

		expect(open).toHaveBeenCalledTimes(2);
		expect(screen.getByText('Dunk Low')).toBeOnTheScreen();
	});
});
