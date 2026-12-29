import { Share } from 'react-native';
import Toast from 'react-native-toast-message';

import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
} from '@testing-library/react-native';

import { UnreachableError } from '@/platform/unreachable';

import { EVERYTHING } from '../../domain/shared-collection.fixtures';
import { createMemorySharedCollections } from '../../infra/memory-shared-collections';
import { ACCOUNT_ID, sharingWrapper } from '../../shared/sharing-wrapper';
import { type Selection, ShareSheet } from './ShareSheet';

const ALL: Selection = { choices: {}, count: 2, username: 'collector' };
const PART: Selection = {
	choices: { size: 42, status: 'selling', brand: undefined },
	count: 1,
	username: 'collector',
};

async function setup(selection: Selection | null = ALL) {
	const sharedCollections = createMemorySharedCollections();
	const share = jest.spyOn(sharedCollections, 'share');
	const onClose = jest.fn();
	const sheet = (shown: Selection | null) => (
		<ShareSheet selection={shown} onClose={onClose} />
	);
	const { rerender } = await render(sheet(selection), {
		wrapper: sharingWrapper(sharedCollections),
	});
	return {
		share,
		onClose,
		show: (shown: Selection | null) => rerender(sheet(shown)),
	};
}

const choice = (name: string) => screen.getByRole('radio', { name });
const pressShare = () =>
	act(async () => {
		fireEvent(screen.getByRole('button', { name: 'Share' }), 'touchEnd');
	});

describe('ShareSheet', () => {
	let openSheet: jest.SpyInstance;
	let showToast: jest.SpyInstance;

	beforeEach(() => {
		jest.clearAllMocks();
		showToast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
		openSheet = jest.spyOn(Share, 'share').mockResolvedValue({
			action: 'sharedAction',
			activityType: undefined,
		});
	});

	it('shares everything for a week unless I choose otherwise', async () => {
		const { share } = await setup();

		expect(choice('1 week')).toBeChecked();
		expect(share).not.toHaveBeenCalled();
		await pressShare();

		expect(share).toHaveBeenCalledWith(ACCOUNT_ID, EVERYTHING, 'week');
		await waitFor(() => expect(openSheet).toHaveBeenCalledTimes(1));
		const { title, message } = openSheet.mock.calls[0][0];
		expect(title).toContain('@collector');
		expect(message).toContain('Complete collection (2)');
		expect(message).toContain('https://share.test/?token=0');
	});

	it.each([
		['1 day', 'day'],
		['1 month', 'month'],
		['Permanent', 'permanent'],
	])('shares for the time I choose: %s', async (name, lifetime) => {
		const { share } = await setup();

		await fireEvent.press(choice(name));

		expect(choice(name)).toBeChecked();
		expect(choice('1 week')).not.toBeChecked();
		await pressShare();
		expect(share).toHaveBeenCalledWith(ACCOUNT_ID, EVERYTHING, lifetime);
	});

	it('says that the filters only share a part of it', async () => {
		const { share } = await setup(PART);

		expect(
			screen.getByText(/the sneakers that your filters keep: 1/)
		).toBeOnTheScreen();
		await pressShare();

		expect(share).toHaveBeenCalledWith(
			ACCOUNT_ID,
			{ ...EVERYTHING, sizes: [42], statuses: ['selling'] },
			'week'
		);
		await waitFor(() =>
			expect(openSheet.mock.calls[0][0].message).toContain(
				'Filtered collection (1)'
			)
		);
	});

	it('says nothing about filters when there are none', async () => {
		await setup();

		expect(screen.queryByText(/your filters keep/)).not.toBeOnTheScreen();
	});

	// iOS cannot open its own sheet over one that is going away.
	it('closes once the share sheet of the phone is done', async () => {
		let finish = () => {};
		openSheet.mockReturnValue(
			new Promise<void>((resolve) => {
				finish = resolve;
			})
		);
		const { onClose } = await setup();

		await pressShare();
		await waitFor(() => expect(openSheet).toHaveBeenCalled());
		expect(onClose).not.toHaveBeenCalled();

		await act(async () => finish());
		await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
	});

	it('makes one link when I press twice', async () => {
		const { share } = await setup();
		share.mockReturnValue(new Promise(() => {}));

		await pressShare();
		await waitFor(() =>
			expect(screen.getByRole('button', { name: 'Share' })).toBeDisabled()
		);
		await pressShare();

		expect(share).toHaveBeenCalledTimes(1);
	});

	it('opens nothing when I closed it meanwhile', async () => {
		const { share, show } = await setup();
		let answer: (url: string) => void = () => {};
		share.mockReturnValue(
			new Promise((resolve) => {
				answer = resolve;
			})
		);
		await pressShare();

		await show(null);
		await act(async () => answer('https://share.test/?token=0'));

		expect(openSheet).not.toHaveBeenCalled();
	});

	// The sheet takes a moment to slide down, and only then says it is closed.
	it('opens nothing when the link comes while the sheet goes down', async () => {
		const { share, onClose } = await setup();
		let answer: (url: string) => void = () => {};
		share.mockReturnValue(
			new Promise((resolve) => {
				answer = resolve;
			})
		);
		await pressShare();

		await fireEvent.press(screen.getByTestId('around-sheet'));
		await act(async () => answer('https://share.test/?token=0'));

		expect(openSheet).not.toHaveBeenCalled();
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('goes back to a week the next time', async () => {
		const { show } = await setup();
		await fireEvent.press(choice('Permanent'));

		await show(null);
		await show(ALL);

		expect(choice('1 week')).toBeChecked();
	});

	it('says when the link cannot be made, and stays open', async () => {
		const { share, onClose } = await setup();
		share.mockRejectedValue(new UnreachableError());

		await pressShare();

		await waitFor(() =>
			expect(showToast).toHaveBeenCalledWith(
				expect.objectContaining({
					type: 'error',
					text2: 'The server does not answer. Check your connection, then try again.',
				})
			)
		);
		expect(openSheet).not.toHaveBeenCalled();
		expect(onClose).not.toHaveBeenCalled();
	});
});
