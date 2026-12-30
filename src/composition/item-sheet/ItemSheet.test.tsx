import { Alert } from 'react-native';
import Toast from 'react-native-toast-message';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { fillAndBlurInput } from '@/__tests__/setup';
import { ME, renderInApp } from '@/__tests__/support/render-in-app';
import { createMemorySessions } from '@/modules/account/infra/memory-sessions';
import { SearchUnavailable } from '@/modules/catalog';
import type { ReferenceSearch } from '@/modules/catalog/domain/reference-search';
import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';
import { createMemorySearch } from '@/modules/catalog/infra/memory-search';
import type { Item, Wish } from '@/modules/collection';
import type { ItemRepository } from '@/modules/collection/domain/item-repository';
import {
	AIR_MAX,
	JORDAN,
	PEGASUS,
} from '@/modules/collection/domain/item.fixtures';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import {
	KAYANO,
	SAMBA,
} from '@/modules/collection/infra/wish-repository.contract';

import { ItemSheet } from './ItemSheet';
import { useSheet } from './sheet';

jest.mock('expo-camera', () => ({
	Camera: {
		requestCameraPermissionsAsync: async () => ({ granted: true }),
	},
	CameraView: jest.requireActual('react-native').View,
}));

type Step = Parameters<ReturnType<typeof useSheet.getState>['open']>[0];

async function setup(
	step: Step,
	{
		mine = [],
		isVisitor = false,
		search = createMemorySearch([RUNNER]),
	}: {
		mine?: Item[];
		isVisitor?: boolean;
		search?: ReferenceSearch;
	} = {}
) {
	const items = createMemoryItems(mine);
	await renderInApp(<ItemSheet />, {
		items,
		search,
		sessions: isVisitor ? createMemorySessions('nobody') : undefined,
	});
	await act(async () => useSheet.getState().open(step));
	// Who I am and what I own come after the first render.
	await act(async () => {
		await new Promise((resolve) => setTimeout(resolve, 0));
	});
	return items;
}

/** What someone does while the item is being saved. */
function duringSave(items: ItemRepository, whatHappens: () => void) {
	const { add, save } = items;
	jest.spyOn(items, 'add').mockImplementation(async (...args) => {
		whatHappens();
		return add(...args);
	});
	jest.spyOn(items, 'save').mockImplementation(async (...args) => {
		whatHappens();
		return save(...args);
	});
}

const wishOf = (reference: Wish['reference']): Wish => ({
	reference,
	addedAt: '2026-01-01T00:00:00Z',
});

describe('ItemSheet', () => {
	beforeEach(() => useSheet.getState().close());

	describe('adding', () => {
		it.each([
			['Search', () => screen.getByPlaceholderText('CJ5482-100')],
			['Barcode', () => screen.findByTestId('camera')],
			['Manually', () => screen.getByText('Add a photo')],
		])('offers "%s"', async (way, findStep) => {
			await setup({ name: 'waysToAdd' });

			await fireEvent.press(screen.getByText(way));

			expect(await findStep()).toBeOnTheScreen();
		});

		async function findRunner() {
			const items = await setup({ name: 'sku' });
			await fireEvent.changeText(
				screen.getByPlaceholderText('CJ5482-100'),
				'test01-001'
			);
			await fireEvent.press(screen.getByTestId('search-button'));
			await screen.findByTestId('next-to-details-button');
			return items;
		}

		it('goes from the search to the added item', async () => {
			const items = await findRunner();

			await fireEvent.press(screen.getByTestId('next-to-details-button'));
			await fillAndBlurInput(screen.getByTestId('size-input'), '9.5');
			await fillAndBlurInput(screen.getByTestId('condition-input'), '8');
			await fireEvent.press(screen.getByTestId('add-button'));

			expect(await screen.findByText('8/10')).toBeOnTheScreen();
			expect(screen.getByText(RUNNER.model)).toBeOnTheScreen();
			expect(await items.ownedBy(ME.id)).toHaveLength(1);
		});

		it('stays closed when it was closed before the item is added', async () => {
			const items = await findRunner();
			duringSave(items, () => useSheet.getState().close());

			await fireEvent.press(screen.getByTestId('next-to-details-button'));
			await fillAndBlurInput(screen.getByTestId('size-input'), '9.5');
			await fillAndBlurInput(screen.getByTestId('condition-input'), '8');
			await fireEvent.press(screen.getByTestId('add-button'));

			await waitFor(async () =>
				expect(await items.ownedBy(ME.id)).toHaveLength(1)
			);
			expect(useSheet.getState().step).toBeNull();
		});

		const noSearch = async () => {
			throw new SearchUnavailable();
		};
		const search = { bySku: noSearch, byBarcode: noSearch };
		const NO_SEARCH = expect.objectContaining({
			text1: 'The search is taking a break',
		});
		const BY_HAND = expect.objectContaining({
			type: 'info',
			text2: 'Fill in your pair by hand.',
		});

		it('goes on by hand, with the SKU, when there is no search for now', async () => {
			const toast = jest.spyOn(Toast, 'show');
			await setup({ name: 'sku' }, { search });
			await fireEvent.changeText(
				screen.getByPlaceholderText('CJ5482-100'),
				'test01-001'
			);

			await fireEvent.press(screen.getByTestId('search-button'));

			expect(await screen.findByText('Add a photo')).toBeOnTheScreen();
			expect(useSheet.getState().step).toEqual({
				name: 'add',
				found: null,
				sku: 'TEST01-001',
			});
			expect(toast).toHaveBeenLastCalledWith(
				expect.objectContaining({
					type: 'info',
					text2: 'Fill in your pair by hand. Its SKU will be left out.',
				})
			);
		});

		it('goes on by hand after a barcode too', async () => {
			const toast = jest.spyOn(Toast, 'show');
			await setup({ name: 'barcode' }, { search });
			const camera = await screen.findByTestId('camera');

			await act(async () =>
				camera.props.onBarcodeScanned({ data: '0123456789012' })
			);

			expect(await screen.findByText('Add a photo')).toBeOnTheScreen();
			expect(toast).toHaveBeenLastCalledWith(BY_HAND);
		});

		it.each([
			['finds something', async () => RUNNER],
			['cannot answer', noSearch],
		])(
			'leaves what is shown when a search left behind %s',
			async (_, answer) => {
				const toast = jest.spyOn(Toast, 'show').mockClear();
				let finish = () => {};
				const bySku = async () => {
					await new Promise<void>((resolve) => {
						finish = resolve;
					});
					return answer();
				};
				await setup({ name: 'sku' }, { search: { ...search, bySku } });
				await fireEvent.changeText(
					screen.getByPlaceholderText('CJ5482-100'),
					'test01-001'
				);
				await fireEvent.press(screen.getByTestId('search-button'));

				await fireEvent.press(screen.getByTestId('back-button'));
				await act(async () => finish());

				expect(useSheet.getState().step).toEqual({ name: 'waysToAdd' });
				expect(toast).not.toHaveBeenCalledWith(NO_SEARCH);
			}
		);

		it('forgets what was found when going back', async () => {
			await findRunner();

			await fireEvent.press(screen.getByTestId('back-button'));

			expect(useSheet.getState().step).toEqual({ name: 'waysToAdd' });
		});
	});

	describe('an item', () => {
		const next = () =>
			fireEvent.press(screen.getByTestId('next-sneaker-button'));
		const previous = () =>
			fireEvent.press(screen.getByTestId('back-button'));

		it('goes to the ones around it, in the order of the screen', async () => {
			await setup({
				name: 'item',
				item: JORDAN,
				shown: [PEGASUS, JORDAN, AIR_MAX],
			});

			await next();
			expect(screen.getByText('Air Max 90')).toBeOnTheScreen();

			await previous();
			await previous();
			expect(screen.getByText('Pegasus 40')).toBeOnTheScreen();
		});

		it('shows mine as they are now, not as the screen showed them', async () => {
			await setup(
				{ name: 'item', item: JORDAN, shown: [JORDAN, AIR_MAX] },
				{ mine: [{ ...AIR_MAX, condition: 2 }] }
			);

			await next();

			expect(screen.getByText('2/10')).toBeOnTheScreen();
		});

		it('goes through my collection after an addition', async () => {
			await setup(
				{ name: 'item', item: JORDAN },
				{ mine: [JORDAN, AIR_MAX] }
			);

			await next();

			expect(screen.getByText('Air Max 90')).toBeOnTheScreen();
		});

		it('has a heart, and no pencil when it is not mine', async () => {
			await setup({
				name: 'item',
				item: { ...JORDAN, ownerId: 'someone' },
			});

			expect(
				await screen.findByRole('button', { name: 'Wishlist' })
			).toBeOnTheScreen();
			expect(screen.queryByTestId('edit-button')).toBeNull();
		});

		it('is read-only for a visitor', async () => {
			await setup({ name: 'item', item: JORDAN }, { isVisitor: true });

			expect(screen.getByText('Air Jordan 1')).toBeOnTheScreen();
			expect(
				screen.queryByRole('button', { name: 'Wishlist' })
			).toBeNull();
			expect(screen.queryByTestId('edit-button')).toBeNull();
		});
	});

	describe('editing', () => {
		it('shows the item once it is edited', async () => {
			await setup({ name: 'item', item: JORDAN }, { mine: [JORDAN] });
			await fireEvent.press(await screen.findByTestId('edit-button'));

			await fillAndBlurInput(
				await screen.findByTestId('condition-input'),
				'3'
			);
			await fireEvent.press(screen.getByTestId('edit-button'));

			expect(await screen.findByText('3/10')).toBeOnTheScreen();
		});

		it('shows what was saved even when the collection cannot be read again', async () => {
			const items = await setup(
				{ name: 'item', item: JORDAN },
				{ mine: [JORDAN] }
			);
			await fireEvent.press(await screen.findByTestId('edit-button'));
			await fillAndBlurInput(
				await screen.findByTestId('condition-input'),
				'3'
			);
			jest.spyOn(items, 'ownedBy').mockRejectedValue(
				new Error('offline')
			);

			await fireEvent.press(screen.getByTestId('edit-button'));

			expect(await screen.findByText('3/10')).toBeOnTheScreen();
		});

		it.each([
			['the item again', { name: 'item', item: JORDAN }, '3/10'],
			[
				'a wish',
				{ name: 'wish', wish: wishOf(SAMBA), shown: [] },
				'Samba OG',
			],
		] as [string, Step, string][])(
			'can show %s before the change is saved',
			async (_, opened, shown) => {
				const items = await setup(
					{ name: 'edit', item: JORDAN },
					{ mine: [JORDAN] }
				);
				duringSave(items, () => useSheet.getState().open(opened));
				await fillAndBlurInput(
					await screen.findByTestId('condition-input'),
					'3'
				);

				await fireEvent.press(screen.getByTestId('edit-button'));

				await waitFor(async () =>
					expect(await items.ownedBy(ME.id)).toMatchObject([
						{ condition: 3 },
					])
				);
				expect(await screen.findByText(shown)).toBeOnTheScreen();
			}
		);

		it('keeps the price paid and the note when a shared link opened my item without them', async () => {
			const items = await setup(
				{ name: 'edit', item: { ...JORDAN, pricePaid: null } },
				{ mine: [{ ...JORDAN, note: 'Found in Seoul' }] }
			);

			await fireEvent.press(await screen.findByTestId('edit-button'));

			await waitFor(() =>
				expect(useSheet.getState().step?.name).toBe('item')
			);
			expect(await items.ownedBy(ME.id)).toMatchObject([
				{ pricePaid: JORDAN.pricePaid, note: 'Found in Seoul' },
			]);
		});

		it('closes once the item is deleted', async () => {
			const alert = jest.spyOn(Alert, 'alert').mockImplementation();
			await setup({ name: 'edit', item: JORDAN }, { mine: [JORDAN] });

			await fireEvent.press(await screen.findByTestId('delete-button'));
			expect(screen.getByTestId('item-sheet')).toBeOnTheScreen();

			const [, confirm] = alert.mock.lastCall?.[2] ?? [];
			await act(async () => confirm.onPress?.());

			await waitFor(() =>
				expect(screen.queryByTestId('item-sheet')).toBeNull()
			);
		});
	});

	it('shows my own item as I know it, even from a link that hides its price', async () => {
		const mine = { ...JORDAN, pricePaid: 150 };
		await setup(
			{ name: 'item', item: { ...mine, pricePaid: null } },
			{ mine: [mine] }
		);

		expect(screen.getByText('Price paid')).toBeOnTheScreen();
	});

	describe('leaving a form', () => {
		const WAYS_OUT = [
			[
				'the back button of Android',
				() =>
					fireEvent(screen.getByTestId('item-sheet'), 'requestClose'),
			],
			[
				'a press around the sheet',
				() => fireEvent.press(screen.getByTestId('around-sheet')),
			],
		] as const;

		const alert = jest.spyOn(Alert, 'alert');
		const leaveAnyway = () =>
			act(async () => alert.mock.lastCall?.[2]?.[1].onPress?.());

		beforeEach(() => alert.mockReset().mockImplementation());
		afterAll(() => alert.mockRestore());

		async function typeCondition() {
			await setup({ name: 'edit', item: JORDAN }, { mine: [JORDAN] });
			await fillAndBlurInput(
				await screen.findByTestId('condition-input'),
				'3'
			);
		}

		it.each(WAYS_OUT)(
			'asks before %s loses what is typed',
			async (_, leave) => {
				await typeCondition();

				await leave();

				expect(alert).toHaveBeenCalledTimes(1);
				expect(screen.getByDisplayValue('3')).toBeOnTheScreen();

				await leaveAnyway();

				await waitFor(() =>
					expect(useSheet.getState().step).toBeNull()
				);
			}
		);

		it('asks before the back arrow of the first step loses what is typed', async () => {
			await typeCondition();

			await fireEvent.press(screen.getByTestId('back-button'));

			expect(alert).toHaveBeenCalledTimes(1);
			expect(useSheet.getState().step?.name).toBe('edit');

			await leaveAnyway();

			expect(useSheet.getState().step?.name).toBe('item');
		});

		it.each(WAYS_OUT)(
			'closes at once with %s when nothing is typed',
			async (_, leave) => {
				await setup({ name: 'add', found: null });

				await leave();

				await waitFor(() =>
					expect(useSheet.getState().step).toBeNull()
				);
				expect(alert).not.toHaveBeenCalled();
			}
		);

		it('stays closed when the item is gone before the answer', async () => {
			await typeCondition();
			await fireEvent.press(screen.getByTestId('back-button'));

			await act(async () => useSheet.getState().close());
			await leaveAnyway();

			expect(useSheet.getState().step).toBeNull();
		});

		it('has nothing left to ask once the form is left', async () => {
			await typeCondition();
			await fireEvent.press(screen.getByTestId('back-button'));
			await leaveAnyway();
			alert.mockClear();

			await fireEvent.press(screen.getByTestId('around-sheet'));

			await waitFor(() => expect(useSheet.getState().step).toBeNull());
			expect(alert).not.toHaveBeenCalled();
		});
	});

	it('goes from a wish to the next', async () => {
		const [samba, kayano] = [SAMBA, KAYANO].map(wishOf);
		await setup({ name: 'wish', wish: samba, shown: [samba, kayano] });
		expect(screen.getByText('Samba OG')).toBeOnTheScreen();

		await fireEvent.press(screen.getByTestId('next-sneaker-button'));

		expect(screen.getByText('Gel-Kayano 14 - WMNS')).toBeOnTheScreen();
		expect(screen.queryByTestId('edit-button')).toBeNull();
	});
});
