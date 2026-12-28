import { Alert } from 'react-native';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { useModalStore } from '@/store/useModalStore';
import {
	useViewDisplayStateStore,
	ViewDisplayState,
} from '@/store/useViewDisplayStateStore';

import { createMemoryWishes } from '../../infra/memory-wishes';
import { KAYANO, SAMBA } from '../../infra/wish-repository.contract';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '../../shared/render-in-collection';
import { WishlistScreen } from './WishlistScreen';

// The setup file replaces these stores.
jest.unmock('@/store/useViewDisplayStateStore');
jest.unmock('@/store/useModalStore');
jest.mock('@shopify/flash-list', () => ({
	FlashList: jest.requireActual('react-native').FlatList,
}));

const showAs = (viewDisplayState: ViewDisplayState) =>
	useViewDisplayStateStore.setState({ viewDisplayState });

async function wishBoth() {
	const wishes = createMemoryWishes([SAMBA, KAYANO]);
	await wishes.add(ACCOUNT_ID, KAYANO.id);
	await wishes.add(ACCOUNT_ID, SAMBA.id);
	return wishes;
}

describe('WishlistScreen', () => {
	beforeEach(() => {
		useModalStore.getState().resetModalData();
		showAs(ViewDisplayState.List);
	});

	it('lists the wishes by model', async () => {
		await renderInCollection(<WishlistScreen />, {
			wishes: await wishBoth(),
		});

		expect(await screen.findByText('2 in your wishlist')).toBeOnTheScreen();
		const rows = screen.getAllByText(/ - /);
		expect(rows[0]).toHaveTextContent('Asics - Gel-Kayano 14');
		expect(rows[1]).toHaveTextContent('Adidas - Samba OG');
	});

	it('says when the brand is unknown', async () => {
		const wishes = createMemoryWishes([{ ...SAMBA, brand: null }]);
		await wishes.add(ACCOUNT_ID, SAMBA.id);
		await renderInCollection(<WishlistScreen />, { wishes });

		expect(
			await screen.findByText('Unknown brand - Samba OG')
		).toBeOnTheScreen();
	});

	it('shows cards when the display is set to cards', async () => {
		showAs(ViewDisplayState.Card);
		await renderInCollection(<WishlistScreen />, {
			wishes: await wishBoth(),
		});

		await fireEvent.press(await screen.findByText('Samba OG'));

		// Cards come grouped by brand, in the order of the first model.
		const { currentSneaker, contextSneakers } = useModalStore.getState();
		expect(currentSneaker?.id).toBe(SAMBA.id);
		expect(contextSneakers?.map(({ id }) => id)).toEqual([
			KAYANO.id,
			SAMBA.id,
		]);
	});

	it('opens a wish in the detail modal', async () => {
		await renderInCollection(<WishlistScreen />, {
			wishes: await wishBoth(),
		});

		await fireEvent.press((await screen.findAllByText('View'))[1]);

		expect(useModalStore.getState()).toMatchObject({
			isVisible: true,
			modalStep: 'wishlist-view',
			currentSneaker: { id: SAMBA.id, model: 'Samba OG' },
		});
	});

	it('removes a wish once confirmed, and refreshes the list', async () => {
		const wishes = await wishBoth();
		const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
		await renderInCollection(<WishlistScreen />, { wishes });

		await fireEvent.press((await screen.findAllByText('Delete'))[1]);
		expect(await wishes.list(ACCOUNT_ID)).toHaveLength(2);

		const buttons = alert.mock.calls[0][2];
		await act(async () => buttons?.[1].onPress?.());

		expect(await screen.findByText('1 in your wishlist')).toBeOnTheScreen();
		expect(screen.queryByText('Adidas - Samba OG')).toBeNull();
	});

	it('explains how to fill an empty wishlist', async () => {
		await renderInCollection(<WishlistScreen />, {
			wishes: createMemoryWishes([]),
		});

		expect(await screen.findByText('No sneakers yet')).toBeOnTheScreen();
	});

	it('does not call the wishlist empty while it loads', async () => {
		const wishes = {
			...createMemoryWishes([]),
			list: () => new Promise<never>(() => {}),
		};
		await renderInCollection(<WishlistScreen />, { wishes });

		expect(screen.queryByText('No sneakers yet')).toBeNull();
	});

	it('says when loading fails, and loads again on pull', async () => {
		const wishes = await wishBoth();
		const list = jest
			.spyOn(wishes, 'list')
			.mockRejectedValueOnce(new Error('offline'));
		await renderInCollection(<WishlistScreen />, { wishes });
		expect(
			await screen.findByText('Your wishlist could not be loaded')
		).toBeOnTheScreen();

		const { refreshControl } = screen.getByTestId(
			'wishlist-scroll-view'
		).props;
		await act(async () => refreshControl.props.onRefresh());

		await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
		expect(await screen.findByText('2 in your wishlist')).toBeOnTheScreen();
	});
});
