import { StyleSheet } from 'react-native';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { Collector } from '../../domain/collector';
import { ALICE, BOB } from '../../domain/collector.fixtures';
import { createMemoryCollectors } from '../../infra/memory-collectors';
import { ACCOUNT_ID, socialWrapper } from '../../shared/social-wrapper';
import { CollectorSearch } from './CollectorSearch';

const CROWD: Collector[] = Array.from({ length: 25 }, (_, index) => ({
	...BOB,
	id: `fan-${index}`,
	username: `fan${String(index).padStart(2, '0')}`,
}));

const wait = (ms: number) =>
	act(async () => {
		await jest.advanceTimersByTimeAsync(ms);
	});

/** The answer comes in a turn of its own. */
const answer = () => wait(1);

const type = async (text: string) => {
	await fireEvent.changeText(screen.getByTestId('search-input'), text);
	await wait(500);
	await answer();
};

async function setup() {
	const collectors = createMemoryCollectors([ALICE, BOB, ...CROWD]);
	const search = jest.spyOn(collectors, 'search');
	const onOpen = jest.fn();
	await render(<CollectorSearch onOpen={onOpen} />, {
		wrapper: socialWrapper(collectors),
	});
	return { collectors, onOpen, search };
}

describe('CollectorSearch', () => {
	beforeEach(() => jest.useFakeTimers());
	afterEach(() => jest.useRealTimers());

	// Left out, the phone chooses it, and it can be the one of the field.
	it('sets the color of what is typed', async () => {
		await setup();

		expect(screen.getByTestId('search-input').props.className).toContain(
			'text-ink'
		);
	});

	it('searches once the typing pauses, and opens a result', async () => {
		const { onOpen, search } = await setup();

		await fireEvent.changeText(screen.getByTestId('search-input'), 'al');
		await wait(400);
		await fireEvent.changeText(screen.getByTestId('search-input'), 'ali');
		await wait(400);
		expect(search).not.toHaveBeenCalled();
		await wait(100);

		expect(search).toHaveBeenCalledTimes(1);
		expect(search).toHaveBeenCalledWith(ACCOUNT_ID, 'ali', 0);
		await answer();
		await fireEvent.press(screen.getByRole('button', { name: 'alice' }));
		expect(onOpen).toHaveBeenCalledWith(ALICE.id);
	});

	it('searches at once on submit', async () => {
		const { search } = await setup();

		await fireEvent.changeText(screen.getByTestId('search-input'), 'bob');
		await fireEvent(screen.getByTestId('search-input'), 'submitEditing');

		expect(search).toHaveBeenCalledWith(ACCOUNT_ID, 'bob', 0);
	});

	it('asks for two characters, and forgets the results below that', async () => {
		const { search } = await setup();
		await type('a');
		expect(search).not.toHaveBeenCalled();
		expect(
			screen.getByText('Type at least 2 characters to search users')
		).toBeOnTheScreen();

		await type('alice');
		expect(screen.getByText('@alice')).toBeOnTheScreen();
		await type('a');
		expect(screen.queryByText('@alice')).toBeNull();
	});

	it('tells nobody from a failure', async () => {
		const { search } = await setup();
		await type('zed');
		expect(screen.getByText('No users found')).toBeOnTheScreen();

		search.mockRejectedValue(new Error('offline'));
		await type('zeda');
		expect(
			screen.getByText('Unable to search users at the moment')
		).toBeOnTheScreen();
	});

	it('loads the next page at the end of the list, until the last', async () => {
		const { search } = await setup();
		await type('fan');
		const list = screen.getByTestId('search-results-list');

		await fireEvent(list, 'endReached');
		await answer();
		expect(search).toHaveBeenLastCalledWith(ACCOUNT_ID, 'fan', 1);
		expect(list.props.data).toHaveLength(25);

		await fireEvent(list, 'endReached');
		await answer();
		expect(search).toHaveBeenCalledTimes(2);
	});

	it('aligns the names, with a picture or without', async () => {
		await setup();
		const pictureWidth = () =>
			StyleSheet.flatten(
				screen.getByTestId('collector-picture').props.style
			).width;

		await type('alice');
		const withPicture = pictureWidth();
		await type('bob');

		expect(pictureWidth()).toBe(withPicture);
	});

	it('marks who I follow', async () => {
		const { collectors } = await setup();
		await collectors.follow(ACCOUNT_ID, ALICE.id);

		await type('alice');

		expect(screen.getByText('1 Followers')).toBeOnTheScreen();
		expect(screen.getAllByText(/Following/)).toHaveLength(2);
	});
});
