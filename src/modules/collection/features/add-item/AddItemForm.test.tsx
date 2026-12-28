import { Alert, TextInput } from 'react-native';
import ImagePicker from 'react-native-image-crop-picker';

import * as Permissions from 'expo-image-picker';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { fillAndBlurInput } from '@/__tests__/setup';
import { assureFocusedInputVisible } from '@/__tests__/support/KeyboardAwareScrollView';
import type { FoundReference } from '@/modules/catalog';
import { setPreference } from '@/platform/preferences/preferences';

import { createMemoryItems } from '../../infra/memory-items';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '../../shared/render-in-collection';
import { AddItemForm } from './AddItemForm';

jest.mock('expo-image-picker', () => ({
	requestCameraPermissionsAsync: jest.fn(),
}));

const FOUND: FoundReference = {
	brand: { id: 1, name: 'Nike' },
	model: 'Test Runner 1',
	sku: 'TEST01-001',
	gender: 'men',
	description: 'Made up',
	imageUrl: 'https://images.test/runner.jpg',
	estimatedValue: 120,
};

async function setup(found: FoundReference | null = FOUND) {
	const items = createMemoryItems([]);
	const add = jest.spyOn(items, 'add');
	const onAdded = jest.fn();
	const onBack = jest.fn();
	await renderInCollection(
		<AddItemForm found={found} onAdded={onAdded} onBack={onBack} />,
		{ items }
	);
	return { items, add, onAdded, onBack };
}

const press = (testID: string) => fireEvent.press(screen.getByTestId(testID));
const fill = (testID: string, text: string) =>
	fillAndBlurInput(screen.getByTestId(testID), text);
/** Presses "Next" on the keyboard, and gives the field that takes over. */
const next = async (testID: string) => {
	const { focus } = TextInput.prototype as unknown as { focus: jest.Mock };
	focus.mockClear();
	await fireEvent(screen.getByTestId(testID), 'submitEditing');
	return focus.mock.contexts.map(({ props }) => props.testID);
};
const error = () => screen.queryByTestId('error-message')?.props.children;

describe('AddItemForm', () => {
	it('adds a sneaker that a search found', async () => {
		const { items, onAdded } = await setup();

		await press('next-to-details-button');
		await fill('size-input', '9.5');
		await fill('condition-input', '8');
		await press('add-button');

		await waitFor(() => expect(onAdded).toHaveBeenCalled());
		const [added] = await items.ownedBy(ACCOUNT_ID);
		expect(onAdded).toHaveBeenCalledWith(added);
		expect(added).toMatchObject({
			condition: 8,
			status: 'stocking',
			estimatedValue: 120,
			photos: [],
			details: {
				size: { EU: 43, US: 9.5 },
				reference: {
					brand: { name: 'Nike' },
					model: 'Test Runner 1',
					sku: 'TEST01-001',
					imageUrl: 'https://images.test/runner.jpg',
				},
			},
		});
	});

	it('asks for a photo first, and takes one from the camera', async () => {
		const alert = jest.spyOn(Alert, 'alert').mockImplementation();
		(
			Permissions.requestCameraPermissionsAsync as jest.Mock
		).mockResolvedValue({ granted: true });
		(ImagePicker.openCamera as jest.Mock).mockResolvedValue({
			path: 'file:///side.jpg',
		});
		await setup(null);

		await press('next-to-details-button');
		expect(error()).toBe(
			'Please add at least one image before continuing.'
		);

		await fireEvent.press(screen.getByText('Add a photo'));
		await act(async () => alert.mock.calls[0][2]?.[1].onPress?.());
		expect(error()).toBeUndefined();
		await press('next-to-details-button');

		expect(await screen.findByTestId('model-input')).toBeOnTheScreen();
	});

	it('starts empty when the owner fills everything', async () => {
		await setup({ ...FOUND, brand: null, model: '', description: null });
		await press('next-to-details-button');

		expect(screen.getByTestId('model-input').props.value).toBe('');
		expect(screen.getByTestId('brand-input-value').props.children).toBe(
			'OTHER'
		);
	});

	it('shows the brands only while one is being chosen', async () => {
		await setup();
		await press('next-to-details-button');
		expect(screen.queryByText('REEBOK')).toBeNull();

		await press('brand-input');
		await fireEvent.press(screen.getByText('REEBOK'));

		expect(screen.getByTestId('brand-input-value').props.children).toBe(
			'REEBOK'
		);
		expect(screen.queryByText('ASICS')).toBeNull();
	});

	it('goes through every field with the keyboard', async () => {
		await setup();
		await press('next-to-details-button');

		expect(await next('model-input')).toEqual(['size-input']);
		expect(await next('size-input')).toEqual(['condition-input']);
		expect(await next('condition-input')).toEqual(['price-input']);
		expect(await next('price-input')).toEqual(['description-input']);
	});

	it('skips the condition of a deadstock pair, which is locked', async () => {
		await setup();
		await press('next-to-details-button');

		await press('isDeadstock-checkbox');

		expect(await next('size-input')).toEqual(['price-input']);
	});

	it('gives an example of price in the chosen currency', async () => {
		await setup();
		await press('next-to-details-button');
		const example = () =>
			screen.getByTestId('price-input').props.placeholder;
		expect(example()).toBe('$150');

		await act(() => setPreference('currency', 'EUR'));

		expect(example()).toBe('150€');
	});

	it('checks that the field shows once the keyboard has stopped', async () => {
		await setup();
		await press('next-to-details-button');

		await fireEvent(screen.getByTestId('price-input'), 'focus');

		await waitFor(() =>
			expect(assureFocusedInputVisible).toHaveBeenCalledTimes(1)
		);
	});

	it('tells the error of a field when leaving it, until it is right', async () => {
		await setup();
		await press('next-to-details-button');

		await fill('model-input', 'A');
		expect(error()).toBe(
			'Sneaker model must be at least 2 characters long.'
		);
		expect(screen.getByTestId('model-input').props.className).toContain(
			'border-red-500'
		);

		await fill('size-input', '2');
		expect(error()).toBe('Please correct the errors in the form.');

		await fill('model-input', 'Air Max 90');
		await fill('size-input', '9');
		expect(error()).toBeUndefined();
	});

	it('sends nothing while a field is wrong', async () => {
		const { add } = await setup();
		await press('next-to-details-button');

		await fill('size-input', '9.5');
		await press('add-button');

		expect(error()).toBe('Please select a condition.');
		expect(add).not.toHaveBeenCalled();
	});

	it('rates a deadstock pair 10, whatever the owner typed', async () => {
		await setup();
		await press('next-to-details-button');
		await fill('condition-input', '7');

		await press('isDeadstock-checkbox');

		const condition = screen.getByTestId('condition-input');
		expect(condition.props.value).toBe('10');
		expect(condition.props.editable).toBe(false);
	});

	it('keeps what is typed when the backend fails, and going back to the photos', async () => {
		const { add, onAdded } = await setup();
		add.mockRejectedValue(new Error('offline'));
		await press('next-to-details-button');
		await fill('size-input', '9.5');
		await fill('condition-input', '8');

		await press('add-button');

		await waitFor(() =>
			expect(error()).toBe(
				'An error occurred while submitting the sneaker'
			)
		);
		expect(onAdded).not.toHaveBeenCalled();

		await press('back-button');
		await press('next-to-details-button');
		expect(screen.getByTestId('size-input').props.value).toBe('9.5');
	});

	it('leaves from the photos', async () => {
		const { onBack } = await setup();

		await press('back-button');

		expect(onBack).toHaveBeenCalled();
	});
});
