import { Alert, type AlertButton } from 'react-native';
import Toast from 'react-native-toast-message';

import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { fillAndBlurInput } from '@/__tests__/setup';
import { usePreferences } from '@/platform/preferences/preferences';
import { UnreachableError } from '@/platform/unreachable';
import { BUTTONS_HEIGHT } from '@/ui/form/ButtonsAboveKeyboard';
import { FIELD_MARGIN, TEXT_AREA_MARGIN } from '@/ui/form/field-margin';

import type { Item } from '../../domain/item';
import { anItem } from '../../domain/item.fixtures';
import { createMemoryItems } from '../../infra/memory-items';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '../../shared/render-in-collection';
import { EditItemForm } from './EditItemForm';

const ITEM = anItem({
	id: 'air-max',
	condition: 7,
	status: 'stocking',
	pricePaid: 99.9,
	photos: [{ id: 'side', url: 'https://images.test/side.jpg' }],
	details: {
		size: { EU: 40, US: 8.5 },
		hasOriginalBox: true,
		reference: {
			id: 'ref-air-max',
			brand: { id: 1, name: 'Nike' },
			model: 'Air Max 90',
			gender: 'women',
			description: 'Infrared',
			imageUrl: 'https://images.test/air-max.png',
		},
	},
});

async function setup(item: Item = ITEM) {
	const twin = { ...item, id: 'twin', addedAt: '2025-01-01T00:00:00Z' };
	const items = createMemoryItems([item, twin]);
	const save = jest.spyOn(items, 'save');
	const onEdited = jest.fn();
	const onRemove = jest.fn();
	const onBack = jest.fn();
	await renderInCollection(
		<EditItemForm
			itemId={item.id}
			onEdited={onEdited}
			onRemove={onRemove}
			onBack={onBack}
		/>,
		{ items }
	);
	await screen.findByTestId('model-input');
	return { items, save, onEdited, onRemove, onBack, twin };
}

const press = (testID: string) => fireEvent.press(screen.getByTestId(testID));
const input = (name: string) => screen.getByTestId(`${name}-input`).props;
const fill = (name: string, text: string) =>
	fillAndBlurInput(screen.getByTestId(`${name}-input`), text);
const focus = (name: string) =>
	fireEvent(screen.getByTestId(`${name}-input`), 'focus');
const bottomOffset = () => screen.getByTestId('item-form').props.bottomOffset;
const error = () => screen.queryByTestId('error-message')?.props.children;

describe('EditItemForm', () => {
	let showToast: jest.SpyInstance;

	afterEach(() => usePreferences.setState({ currency: 'USD' }));

	beforeEach(() => {
		showToast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
	});

	it('keeps its buttons above the keyboard while the note is typed', async () => {
		await setup();

		await focus('note');

		const aboveKeyboard = screen.getByTestId('above-keyboard');
		for (const name of ['edit-button', 'delete-button', 'back-button']) {
			expect(aboveKeyboard).toContainElement(screen.getByTestId(name));
		}
		expect(bottomOffset()).toBe(TEXT_AREA_MARGIN + BUTTONS_HEIGHT);
	});

	// Next leads to the note, and the form has little room to scroll.
	it('leaves the room to the other fields while they are typed', async () => {
		await setup();
		await focus('note');

		await focus('size');

		expect(screen.queryByTestId('above-keyboard')).toBeNull();
		expect(bottomOffset()).toBe(FIELD_MARGIN);
	});

	// A list leaves the focus, and the keyboard, to the note.
	it('keeps its buttons above the keyboard when a list opens meanwhile', async () => {
		await setup();
		await focus('note');

		await press('status-input');

		expect(screen.getByTestId('above-keyboard')).toContainElement(
			screen.getByTestId('edit-button')
		);
		expect(bottomOffset()).toBe(TEXT_AREA_MARGIN + BUTTONS_HEIGHT);
	});

	it('opens on what the item is, and saves it as it was', async () => {
		const { onEdited } = await setup();

		expect(input('model').value).toBe('Air Max 90');
		expect(screen.getByTestId('brand-input-value').props.children).toBe(
			'NIKE'
		);
		expect(input('size').value).toBe('8.5');
		expect(input('condition').value).toBe('7');
		// Rounded on screen, and kept to the cent when nobody touches it.
		expect(input('price').value).toBe('100');
		await press('edit-button');

		await waitFor(() => expect(onEdited).toHaveBeenCalledWith(ITEM));
		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({
				type: 'success',
				text1: expect.stringContaining('Air Max 90'),
			})
		);
	});

	it('shows and saves the price paid in the chosen currency', async () => {
		usePreferences.setState({ currency: 'EUR' });
		const { items, onEdited } = await setup({ ...ITEM, pricePaid: 200 });
		expect(input('price').value).toBe('170');

		await fill('price', '150');
		await press('edit-button');

		await waitFor(() => expect(onEdited).toHaveBeenCalled());
		const [saved] = await items.ownedBy(ACCOUNT_ID);
		expect(saved.pricePaid).toBe(176.47);
	});

	it('saves the changes, an emptied price included', async () => {
		const { items, onEdited } = await setup();

		await fill('size', '9');
		await fill('condition', '5');
		await fireEvent.changeText(screen.getByTestId('price-input'), '');
		await press('edit-button');

		await waitFor(() => expect(onEdited).toHaveBeenCalled());
		const [saved] = await items.ownedBy(ACCOUNT_ID);
		expect(saved).toMatchObject({
			condition: 5,
			pricePaid: null,
			details: {
				size: { EU: 40.5, US: 9 },
				reference: ITEM.details.reference,
			},
		});
	});

	it('opens on the note, which can be written then emptied without changing the model', async () => {
		const { items, onEdited } = await setup({
			...ITEM,
			note: 'Found in Seoul',
		});
		const saved = async () => (await items.ownedBy(ACCOUNT_ID))[0];
		expect(input('note').value).toBe('Found in Seoul');

		await fill('note', 'A gift from Mina');
		await press('edit-button');
		await waitFor(() => expect(onEdited).toHaveBeenCalledTimes(1));
		expect(await saved()).toEqual({ ...ITEM, note: 'A gift from Mina' });

		await fill('note', '');
		await press('edit-button');
		await waitFor(() => expect(onEdited).toHaveBeenCalledTimes(2));
		expect(await saved()).toEqual(ITEM);
	});

	it('opens on the 0 of a gift, and saves it as it was', async () => {
		const gift = { ...ITEM, pricePaid: 0 };
		const { onEdited } = await setup(gift);

		expect(input('price').value).toBe('0');
		await press('edit-button');

		await waitFor(() => expect(onEdited).toHaveBeenCalledWith(gift));
	});

	it('leaves the price of an item without one empty', async () => {
		const { onEdited } = await setup({ ...ITEM, pricePaid: null });

		expect(input('price').value).toBe('');
		await press('edit-button');

		await waitFor(() =>
			expect(onEdited).toHaveBeenCalledWith({ ...ITEM, pricePaid: null })
		);
	});

	it('corrects the model of this item only', async () => {
		const { items, onEdited, twin } = await setup();
		await fill('model', 'Air Max 95');
		await press('edit-button');

		await waitFor(() => expect(onEdited).toHaveBeenCalled());
		const [saved, other] = await items.ownedBy(ACCOUNT_ID);
		expect(saved.details.reference).toMatchObject({
			model: 'Air Max 95',
			description: null,
			gender: 'women',
		});
		expect(other).toEqual(twin);
	});

	describe('of a sneaker with a SKU and a value', () => {
		const KNOWN: Item = {
			...ITEM,
			estimatedValue: 90,
			details: {
				...ITEM.details,
				reference: { ...ITEM.details.reference, sku: 'CN8490-100' },
			},
		};
		let alert: jest.SpyInstance;
		/** What the owner does with the question, as soon as it shows. */
		const answerWith = (answer: 'cancel' | 'destructive' | 'dismiss') =>
			alert.mockImplementation((_title, _message, choices, options) =>
				answer === 'dismiss'
					? options.onDismiss()
					: choices
							.find(({ style }: AlertButton) => style === answer)
							.onPress()
			);

		beforeEach(() => {
			alert = jest.spyOn(Alert, 'alert');
			alert.mockClear();
		});

		it('corrects a misspelled name at once, and keeps both', async () => {
			const { items, onEdited } = await setup(KNOWN);

			await fill('model', 'Air Maxx 90');
			await press('edit-button');

			await waitFor(() => expect(onEdited).toHaveBeenCalled());
			expect(alert).not.toHaveBeenCalled();
			const [saved] = await items.ownedBy(ACCOUNT_ID);
			expect(saved).toMatchObject({
				estimatedValue: 90,
				details: {
					reference: { model: 'Air Maxx 90', sku: 'CN8490-100' },
				},
			});
		});

		it('warns before another model takes them away', async () => {
			const { items, onEdited } = await setup(KNOWN);
			answerWith('destructive');

			await fill('model', 'Dunk Low Panda');
			await press('edit-button');

			await waitFor(() => expect(onEdited).toHaveBeenCalled());
			expect(alert).toHaveBeenCalledTimes(1);
			const [title, message] = alert.mock.lastCall;
			expect(title).toBe('Another model?');
			expect(message).toBe(
				'The SKU and the estimated value are those of the current model. The sneaker will lose them.'
			);
			const [saved] = await items.ownedBy(ACCOUNT_ID);
			expect(saved).toMatchObject({
				estimatedValue: null,
				details: { reference: { model: 'Dunk Low Panda', sku: null } },
			});
		});

		it('asks for another gender in words that are true for it too', async () => {
			const { save } = await setup(KNOWN);
			answerWith('cancel');

			await press('isForWomen-checkbox');
			await press('edit-button');

			expect(alert).toHaveBeenCalledTimes(1);
			expect(alert.mock.lastCall[1]).not.toContain('Air Max 90');
			expect(save).not.toHaveBeenCalled();
		});

		it.each(['cancel', 'dismiss'] as const)(
			'keeps the form as typed, and can ask again, after a %s',
			async (answer) => {
				const { save, onEdited } = await setup(KNOWN);
				answerWith(answer);

				await fill('model', 'Dunk Low Panda');
				await press('edit-button');
				await press('edit-button');

				expect(alert).toHaveBeenCalledTimes(2);
				expect(save).not.toHaveBeenCalled();
				expect(onEdited).not.toHaveBeenCalled();
				expect(input('model').value).toBe('Dunk Low Panda');
				expect(error()).toBeUndefined();
			}
		);
	});

	it('comes back from the photos with what was typed', async () => {
		const { onBack } = await setup();
		await fill('condition', '5');

		await fireEvent.press(screen.getByText('Edit'));
		expect(screen.getByText('Edit photos')).toBeOnTheScreen();
		await press('back-button');

		expect(input('condition').value).toBe('5');
		expect(onBack).not.toHaveBeenCalled();
		await press('back-button');
		expect(onBack).toHaveBeenCalled();
	});

	it('sends nothing while a field is wrong', async () => {
		const { save } = await setup();

		await fill('condition', '11');
		await press('edit-button');

		expect(error()).toBe('Condition must be between 1 and 10.');
		expect(save).not.toHaveBeenCalled();
	});

	it('keeps what is typed when the backend fails', async () => {
		const { save, onEdited } = await setup();
		save.mockRejectedValue(new UnreachableError());
		await fill('condition', '5');

		await press('edit-button');

		await waitFor(() =>
			expect(error()).toBe(
				'The server does not answer. Check your connection, then try again.'
			)
		);
		expect(input('condition').value).toBe('5');
		expect(onEdited).not.toHaveBeenCalled();
		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({
				type: 'error',
				text2: 'The server does not answer. Check your connection, then try again.',
			})
		);
	});

	it('leaves the removal to its parent', async () => {
		const { onRemove } = await setup();

		await press('delete-button');

		expect(onRemove).toHaveBeenCalled();
	});
});
