import { StyleSheet } from 'react-native';
import Toast from 'react-native-toast-message';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { UnreachableError } from '@/platform/unreachable';
import { palettes } from '@/ui/theme/tokens';

import { createMemoryWishes } from '../../infra/memory-wishes';
import { KAYANO, SAMBA } from '../../infra/wish-repository.contract';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '../../shared/render-in-collection';
import { WishButton } from './WishButton';

const wishedHeart = () =>
	screen.findByRole('button', { name: 'Wishlist', selected: true });
const emptyHeart = () =>
	screen.findByRole('button', { name: 'Wishlist', selected: false });

const heartColor = () => {
	const [heart] = screen.root!.queryAll(
		({ props }) => props.allowFontScaling === false
	);
	return StyleSheet.flatten(heart.props.style).color;
};

describe('WishButton', () => {
	let showToast: jest.SpyInstance;

	beforeEach(() => {
		showToast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
	});

	it('tells whether the reference is already wished', async () => {
		const wishes = createMemoryWishes([SAMBA, KAYANO]);
		await wishes.add(ACCOUNT_ID, SAMBA.id);

		await renderInCollection(<WishButton referenceId={SAMBA.id} />, {
			wishes,
		});

		expect(await wishedHeart()).toBeOnTheScreen();
	});

	it('colors the heart of what is wished', async () => {
		await renderInCollection(<WishButton referenceId={SAMBA.id} />, {
			wishes: createMemoryWishes([SAMBA]),
		});

		await emptyHeart();
		expect(heartColor()).toBe(palettes.light.ink);

		await fireEvent.press(await emptyHeart());
		await wishedHeart();
		expect(heartColor()).toBe(palettes.light.primary);
	});

	it('wishes the reference, then stops', async () => {
		const wishes = createMemoryWishes([SAMBA]);
		await renderInCollection(<WishButton referenceId={SAMBA.id} />, {
			wishes,
		});

		await fireEvent.press(await emptyHeart());
		await waitFor(async () =>
			expect(await wishes.list(ACCOUNT_ID)).toHaveLength(1)
		);
		await waitFor(() => expect(screen.getByRole('button')).toBeEnabled());
		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({ type: 'success' })
		);

		await fireEvent.press(await wishedHeart());
		await waitFor(async () =>
			expect(await wishes.list(ACCOUNT_ID)).toEqual([])
		);
		expect(await emptyHeart()).toBeOnTheScreen();
	});

	it('fills the heart at once, and empties it when saving fails', async () => {
		let fail = () => {};
		const wishes = {
			...createMemoryWishes([SAMBA]),
			add: () =>
				new Promise<void>((_, reject) => {
					fail = () => reject(new UnreachableError());
				}),
		};
		await renderInCollection(<WishButton referenceId={SAMBA.id} />, {
			wishes,
		});

		await fireEvent.press(await emptyHeart());
		expect(await wishedHeart()).toBeDisabled();

		await act(async () => fail());

		expect(await emptyHeart()).toBeEnabled();
		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({
				type: 'error',
				text2: 'The server does not answer. Check your connection, then try again.',
			})
		);
	});
});
