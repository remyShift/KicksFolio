import { Alert } from 'react-native';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import i18n from '@/locales/i18n';
import { usePreferences } from '@/platform/preferences/preferences';

import { createMemoryWishes } from '../../infra/memory-wishes';
import { KAYANO, SAMBA } from '../../infra/wish-repository.contract';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '../../shared/render-in-collection';
import { WishlistScreen } from './WishlistScreen';

jest.mock('@shopify/flash-list', () => ({
	FlashList: jest.requireActual('react-native').FlatList,
}));

const showAs = (mode: 'cards' | 'list') =>
	usePreferences.setState({ displayMode: mode });

const onOpen = jest.fn();

async function wishBoth() {
	const wishes = createMemoryWishes([SAMBA, KAYANO]);
	await wishes.add(ACCOUNT_ID, KAYANO.id);
	await wishes.add(ACCOUNT_ID, SAMBA.id);
	return wishes;
}

describe('WishlistScreen', () => {
	beforeEach(() => {
		onOpen.mockClear();
		showAs('list');
	});

	afterEach(() => i18n.changeLanguage('en'));

	it('lists the wishes by model', async () => {
		await renderInCollection(<WishlistScreen onOpen={onOpen} />, {
			wishes: await wishBoth(),
		});

		expect(await screen.findByText('2 in your wishlist')).toBeOnTheScreen();
		const rows = screen.getAllByText(/ - /);
		expect(rows[0]).toHaveTextContent('Asics - Gel-Kayano 14');
		expect(rows[1]).toHaveTextContent('Adidas - Samba OG');
	});

	it('translates who a model is made for', async () => {
		await i18n.changeLanguage('fr');
		await renderInCollection(<WishlistScreen onOpen={onOpen} />, {
			wishes: await wishBoth(),
		});

		expect(await screen.findByText('Homme')).toBeOnTheScreen();
		expect(screen.getByText('Femme')).toBeOnTheScreen();
	});

	it('says when the brand is unknown', async () => {
		const wishes = createMemoryWishes([{ ...SAMBA, brand: null }]);
		await wishes.add(ACCOUNT_ID, SAMBA.id);
		await renderInCollection(<WishlistScreen onOpen={onOpen} />, {
			wishes,
		});

		expect(
			await screen.findByText('Unknown brand - Samba OG')
		).toBeOnTheScreen();
	});

	it('shows cards when the display is set to cards', async () => {
		showAs('cards');
		await renderInCollection(<WishlistScreen onOpen={onOpen} />, {
			wishes: await wishBoth(),
		});

		await fireEvent.press(await screen.findByText('Samba OG'));

		// Cards come grouped by brand, in the order of the first model.
		expect(onOpen).toHaveBeenCalledWith(
			expect.objectContaining({ reference: SAMBA }),
			[KAYANO, SAMBA].map((reference) =>
				expect.objectContaining({ reference })
			)
		);
	});

	it('opens a wish when its row is pressed', async () => {
		await renderInCollection(<WishlistScreen onOpen={onOpen} />, {
			wishes: await wishBoth(),
		});

		await fireEvent.press(
			await screen.findByRole('button', { name: /Samba OG/ })
		);

		expect(onOpen).toHaveBeenCalledWith(
			expect.objectContaining({ reference: SAMBA }),
			expect.anything()
		);
	});

	it('opens a wish', async () => {
		await renderInCollection(<WishlistScreen onOpen={onOpen} />, {
			wishes: await wishBoth(),
		});

		await fireEvent.press((await screen.findAllByText('View'))[1]);

		expect(onOpen).toHaveBeenCalledWith(
			expect.objectContaining({ reference: SAMBA }),
			expect.anything()
		);
	});

	it('removes a wish once confirmed, and refreshes the list', async () => {
		const wishes = await wishBoth();
		const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
		await renderInCollection(<WishlistScreen onOpen={onOpen} />, {
			wishes,
		});

		await fireEvent.press((await screen.findAllByText('Delete'))[1]);
		expect(await wishes.list(ACCOUNT_ID)).toHaveLength(2);

		const buttons = alert.mock.calls[0][2];
		await act(async () => buttons?.[1].onPress?.());

		expect(await screen.findByText('1 in your wishlist')).toBeOnTheScreen();
		expect(screen.queryByText('Adidas - Samba OG')).toBeNull();
	});

	it('explains how to fill an empty wishlist', async () => {
		await renderInCollection(<WishlistScreen onOpen={onOpen} />, {
			wishes: createMemoryWishes([]),
		});

		expect(await screen.findByText('No sneakers yet')).toBeOnTheScreen();
	});

	it('does not call the wishlist empty while it loads', async () => {
		const wishes = {
			...createMemoryWishes([]),
			list: () => new Promise<never>(() => {}),
		};
		await renderInCollection(<WishlistScreen onOpen={onOpen} />, {
			wishes,
		});

		expect(screen.queryByText('No sneakers yet')).toBeNull();
	});

	it('says when loading fails, and loads again on pull', async () => {
		const wishes = await wishBoth();
		const list = jest
			.spyOn(wishes, 'list')
			.mockRejectedValueOnce(new Error('offline'));
		await renderInCollection(<WishlistScreen onOpen={onOpen} />, {
			wishes,
		});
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
