import { Alert, TextInput } from 'react-native';
import ImagePicker from 'react-native-image-crop-picker';
import Toast from 'react-native-toast-message';

import * as Permissions from 'expo-image-picker';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { fillAndBlurInput } from '@/__tests__/setup';
import {
	assureFocusedInputVisible,
	scrollTo,
} from '@/__tests__/support/KeyboardAwareScrollView';
import i18n from '@/locales/i18n';
import {
	CatalogProvider,
	type FoundReference,
	SearchUnavailable,
} from '@/modules/catalog';
import { usePreferences } from '@/platform/preferences/preferences';
import { UnreachableError } from '@/platform/unreachable';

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

const bySku = jest.fn<Promise<FoundReference | null>, [string]>();

beforeEach(() => {
	bySku.mockReset().mockResolvedValue(null);
	scrollTo.mockClear();
});

afterEach(() => i18n.changeLanguage('en'));

async function setup(found: FoundReference | null = FOUND, sku?: string) {
	const items = createMemoryItems([]);
	const add = jest.spyOn(items, 'add');
	const onAdded = jest.fn();
	const onBack = jest.fn();
	const onUnsavedInput = jest.fn();
	await renderInCollection(
		<CatalogProvider search={{ bySku, byBarcode: async () => null }}>
			<AddItemForm
				found={found}
				sku={sku}
				onAdded={onAdded}
				onBack={onBack}
				onUnsavedInput={onUnsavedInput}
			/>
		</CatalogProvider>,
		{ items }
	);
	return { items, add, onAdded, onBack, onUnsavedInput };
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

async function takePhoto() {
	const alert = jest.spyOn(Alert, 'alert').mockImplementation();
	(Permissions.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
		granted: true,
	});
	(ImagePicker.openCamera as jest.Mock).mockResolvedValue({
		path: 'file:///side.jpg',
	});
	await fireEvent.press(screen.getByText('Add a photo'));
	await act(async () => alert.mock.calls.at(-1)?.[2]?.[1].onPress?.());
}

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

	it('shows the picture of the model whole, and fills the frame with mine', async () => {
		await setup();
		expect(screen.getByTestId('photo').props.contentFit).toBe('contain');
		await press('next-to-details-button');
		expect(screen.getByTestId('thumbnail').props.resizeMode).toBe(
			'contain'
		);
		await screen.unmount();

		await setup(null);
		await takePhoto();
		await press('next-to-details-button');
		expect(screen.getByTestId('thumbnail').props.resizeMode).toBe('cover');
	});

	it('asks for a photo first, and takes one from the camera', async () => {
		await setup(null);

		await press('next-to-details-button');
		expect(error()).toBe(
			'Please add at least one image before continuing.'
		);

		await takePhoto();
		expect(error()).toBeUndefined();
		await press('next-to-details-button');

		expect(await screen.findByTestId('model-input')).toBeOnTheScreen();
	});

	it('has something to lose as soon as a photo is taken', async () => {
		const { onUnsavedInput } = await setup(null);
		expect(onUnsavedInput).toHaveBeenLastCalledWith(false);

		await takePhoto();

		expect(onUnsavedInput).toHaveBeenLastCalledWith(true);
	});

	it('starts empty when the owner fills everything', async () => {
		await setup({ ...FOUND, brand: null, model: '', description: null });
		await press('next-to-details-button');

		expect(screen.getByTestId('model-input').props.value).toBe('');
		expect(screen.getByTestId('brand-input-value').props.children).toBe(
			'OTHER'
		);
	});

	it('gives an example of price in the chosen currency', async () => {
		usePreferences.setState({ currency: 'EUR' });
		await setup();
		await press('next-to-details-button');
		expect(screen.getByPlaceholderText('€150')).toBeOnTheScreen();

		await act(() => usePreferences.setState({ currency: 'USD' }));
		expect(screen.getByPlaceholderText('$150')).toBeOnTheScreen();
	});

	it('names the brand that is not in the list in the language of the app', async () => {
		await i18n.changeLanguage('fr');
		await setup({ ...FOUND, brand: null });
		await press('next-to-details-button');

		expect(screen.getByText('AUTRE')).toBeOnTheScreen();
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
			'border-danger'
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

describe('AddItemForm, when the owner fills everything', () => {
	async function fillAll(sku: string) {
		const context = await setup(null);
		await takePhoto();
		await press('next-to-details-button');
		await fill('model-input', 'My runner');
		await fill('sku-input', sku);
		await fill('size-input', '9.5');
		await fill('condition-input', '8');
		return context;
	}
	const added = async ({
		items,
		onAdded,
	}: Awaited<ReturnType<typeof setup>>) => {
		await waitFor(() => expect(onAdded).toHaveBeenCalled());
		return (await items.ownedBy(ACCOUNT_ID))[0];
	};

	it('adds the model that the SKU names, with the photo of the owner', async () => {
		bySku.mockResolvedValue(FOUND);
		const context = await fillAll(' test01-001 ');

		await press('add-button');

		expect(await added(context)).toMatchObject({
			estimatedValue: 120,
			photos: [{ url: 'file:///side.jpg' }],
			details: { reference: { sku: 'TEST01-001' } },
		});
		expect(bySku).toHaveBeenCalledWith('TEST01-001');
	});

	it('searches nothing without a SKU', async () => {
		const context = await fillAll('');

		await press('add-button');

		expect(await added(context)).toMatchObject({
			details: { reference: { model: 'My runner', sku: null } },
		});
		expect(bySku).not.toHaveBeenCalled();
	});

	it.each<[string, () => Promise<FoundReference | null>, string]>([
		[
			'is unknown',
			async () => null,
			'No sneaker found for this SKU. Correct it or leave it empty.',
		],
		[
			'cannot be searched',
			async () => {
				throw new Error('offline');
			},
			'The SKU cannot be searched for now. Leave it empty or try again later.',
		],
		[
			'cannot be searched without a connection',
			async () => {
				throw new UnreachableError();
			},
			'The server does not answer. Check your connection, then try again.',
		],
		[
			'is a model for women',
			async () => ({ ...FOUND, gender: 'women' }),
			'This SKU comes in women\'s sizes. Tick "WMNS ?" and check the size.',
		],
	])(
		'says that the SKU %s, and adds without it once it is empty',
		async (_, search, message) => {
			bySku.mockImplementation(search);
			const toast = jest.spyOn(Toast, 'show');
			const context = await fillAll('TEST01-001');

			await press('add-button');

			await waitFor(() => expect(error()).toBe(message));
			expect(scrollTo).toHaveBeenCalledWith({ y: 0 });
			expect(toast).toHaveBeenLastCalledWith(
				expect.objectContaining({ type: 'error', text2: message })
			);
			expect(context.add).not.toHaveBeenCalled();

			await fill('sku-input', '');
			await press('add-button');

			expect(await added(context)).toMatchObject({
				details: { reference: { model: 'My runner', sku: null } },
			});
		}
	);

	it('says that the SKU is left out when there is no search for now, and lets the owner describe the pair', async () => {
		bySku.mockRejectedValue(new SearchUnavailable());
		const context = await fillAll(' test01-001 ');

		await press('add-button');

		await waitFor(() =>
			expect(error()).toBe(
				'The search is taking a break, so this SKU will be left out. Describe your pair if you like, then add it.'
			)
		);
		expect(context.add).not.toHaveBeenCalled();

		expect(screen.getByTestId('description-input').props.editable).toBe(
			true
		);
		await fill('description-input', 'Found in Seoul');
		await press('add-button');

		expect(await added(context)).toMatchObject({
			photos: [{ url: 'file:///side.jpg' }],
			details: {
				reference: {
					model: 'My runner',
					sku: null,
					description: 'Found in Seoul',
				},
			},
		});
	});

	it('adds at once when the search already left this SKU without an answer', async () => {
		bySku.mockRejectedValue(new SearchUnavailable());
		const context = await setup(null, 'TEST01-001');
		await takePhoto();
		await press('next-to-details-button');
		await fill('model-input', 'My runner');
		await fill('size-input', '9.5');
		await fill('condition-input', '8');

		await press('add-button');

		expect(await added(context)).toMatchObject({
			details: { reference: { model: 'My runner', sku: null } },
		});
	});

	it('starts with the SKU of a search that could not be made', async () => {
		await setup(null, 'TEST01-001');
		await takePhoto();
		await press('next-to-details-button');

		expect(screen.getByTestId('sku-input').props.value).toBe('TEST01-001');
	});

	it('lets the owner describe the model of a SKU that nobody could search', async () => {
		await setup(null, 'TEST01-001');
		await takePhoto();
		await press('next-to-details-button');
		const isOpen = () =>
			screen.getByTestId('description-input').props.editable;
		expect(isOpen()).toBe(true);

		await fill('sku-input', 'TEST01-002');

		expect(isOpen()).toBe(false);
	});

	it('keeps the estimated value when the first submit does not go through', async () => {
		// The catalogue, which answers the next searches, has no price.
		bySku.mockResolvedValue({ ...FOUND, estimatedValue: null });
		bySku.mockResolvedValueOnce(FOUND);
		const context = await fillAll('TEST01-001');
		context.add.mockRejectedValueOnce(new Error('offline'));

		await press('add-button');
		await waitFor(() => expect(error()).toBeTruthy());
		await press('add-button');

		expect(await added(context)).toMatchObject({ estimatedValue: 120 });
	});

	it.each(['men', null] as const)(
		'asks for the size of men when the gender of the SKU is %s',
		async (gender) => {
			bySku.mockResolvedValue({ ...FOUND, gender });
			const context = await fillAll('TEST01-001');
			await press('isForWomen-checkbox');

			await press('add-button');

			await waitFor(() =>
				expect(error()).toBe(
					'This SKU comes in men\'s sizes. Untick "WMNS ?" and check the size.'
				)
			);
			expect(context.add).not.toHaveBeenCalled();
		}
	);

	it('scrolls up to the message when a field is wrong', async () => {
		await fillAll('');
		await fill('size-input', '');
		scrollTo.mockClear();

		await press('add-button');

		await waitFor(() => expect(scrollTo).toHaveBeenCalledWith({ y: 0 }));
	});

	it('names the model and the SKU above their fields', async () => {
		await fillAll('');

		expect(screen.getByText('Model*')).toBeOnTheScreen();
		expect(screen.getByText('SKU (optional)')).toBeOnTheScreen();
		expect(screen.getByTestId('sku-input').props.placeholder).toBe(
			'CJ5482-100'
		);
	});

	it('keeps the keyboard open from one field to the next', async () => {
		await fillAll('');
		const behavior = (testID: string) =>
			screen.getByTestId(testID).props.submitBehavior;

		for (const name of ['model', 'sku', 'size', 'condition', 'price']) {
			expect(behavior(`${name}-input`)).toBe('submit');
		}

		// The description is closed: nothing takes the keyboard after the price.
		await fill('sku-input', 'TEST01-001');
		expect(behavior('price-input')).toBeUndefined();
		expect(await next('price-input')).toEqual([]);
	});

	it('leaves the SKU as it is typed', async () => {
		await fillAll('');

		expect(screen.getByTestId('sku-input').props.autoCorrect).toBe(false);
	});

	it('closes the description once there is a SKU, which has its own', async () => {
		await fillAll('');
		const isOpen = () =>
			screen.getByTestId('description-input').props.editable;
		expect(isOpen()).toBe(true);

		await fill('sku-input', 'TEST01-001');

		expect(isOpen()).toBe(false);
		expect(
			screen.getByText(
				'With a SKU, the description comes from the catalog.'
			)
		).toBeOnTheScreen();
	});

	it('goes from the model to the SKU with the keyboard, then to the size', async () => {
		await fillAll('');

		expect(await next('model-input')).toEqual(['sku-input']);
		expect(await next('sku-input')).toEqual(['size-input']);
	});
});

it('does not ask for the SKU of a sneaker that a search found', async () => {
	await setup();
	await press('next-to-details-button');

	expect(screen.queryByTestId('sku-input')).toBeNull();
});
