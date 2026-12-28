import { Pressable, Text } from 'react-native';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { ALICE, DUNK, GAZELLE } from '../../domain/collector.fixtures';
import { createMemoryCollectors } from '../../infra/memory-collectors';
import { socialWrapper } from '../../shared/social-wrapper';
import { CollectorView } from './CollectorView';

function setup() {
	const collectors = createMemoryCollectors([ALICE], {
		[ALICE.id]: [DUNK, GAZELLE],
	});
	const onLeave = jest.fn();
	const show = (collectorId = ALICE.id) =>
		render(
			<CollectorView
				collectorId={collectorId}
				onLeave={onLeave}
				renderVisit={({ collector, items, hasFailed, onRefresh }) => (
					<Pressable onPress={onRefresh}>
						<Text>{collector.username}</Text>
						{hasFailed && <Text>No items to show</Text>}
						{items?.map(({ id, details }) => (
							<Text key={id}>{details.reference.model}</Text>
						))}
					</Pressable>
				)}
			/>,
			{ wrapper: socialWrapper(collectors) }
		);
	return { collectors, onLeave, show };
}

describe('CollectorView', () => {
	it('shows a profile and its items', async () => {
		const { show } = setup();
		await show();

		expect(await screen.findByText('alice')).toBeOnTheScreen();
		expect(await screen.findByText('Dunk Low')).toBeOnTheScreen();
		expect(screen.getByText('Gazelle')).toBeOnTheScreen();
	});

	it('says when nobody is there, and goes back', async () => {
		const { onLeave, show } = setup();
		await show('nobody');

		expect(await screen.findByText('User not found')).toBeOnTheScreen();
		await fireEvent(screen.getByText('Back'), 'touchEnd');
		expect(onLeave).toHaveBeenCalled();
	});

	it('tells a failure from nobody', async () => {
		const { collectors, show } = setup();
		jest.spyOn(collectors, 'find').mockRejectedValue(new Error('offline'));
		await show();

		expect(
			await screen.findByText('This profile could not be loaded')
		).toBeOnTheScreen();
	});

	it('shows the profile even when the items fail', async () => {
		const { collectors, show } = setup();
		jest.spyOn(collectors, 'itemsOf').mockRejectedValue(
			new Error('offline')
		);
		await show();

		expect(await screen.findByText('alice')).toBeOnTheScreen();
		expect(await screen.findByText('No items to show')).toBeOnTheScreen();
	});

	it('reads both again on refresh', async () => {
		const { collectors, show } = setup();
		const find = jest.spyOn(collectors, 'find');
		const itemsOf = jest.spyOn(collectors, 'itemsOf');
		await show();
		await screen.findByText('Dunk Low');

		await fireEvent.press(screen.getByText('alice'));

		expect(find).toHaveBeenCalledTimes(2);
		expect(itemsOf).toHaveBeenCalledTimes(2);
	});
});
