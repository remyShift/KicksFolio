import { act } from 'react';

import { Alert } from 'react-native';

import { fireEvent, screen } from '@testing-library/react-native';

import { SneakersModal } from '@/components/ui/modals/SneakersModal';
import { CatalogProvider } from '@/modules/catalog';
import { createMemorySearch } from '@/modules/catalog/infra/memory-search';
import { renderInCollection } from '@/modules/collection/shared/render-in-collection';

import { fillAndBlurInput } from '../../setup';
import { mockSneaker } from './modalSetup';

const mockUseModalStoreFn = jest.fn();

jest.mock('@/store/useModalStore', () => ({
	useModalStore: (selector?: (state: unknown) => unknown) => {
		const state = mockUseModalStoreFn();
		return selector ? selector(state) : state;
	},
}));

jest.mock('expo-camera', () => ({
	Camera: {
		requestCameraPermissionsAsync: async () => ({ granted: true }),
	},
	CameraView: jest.requireActual('react-native').View,
}));

const setup = async (overrides = {}) => {
	const mockSetModalStep = jest.fn();
	const mockStore = {
		modalStep: 'index',
		isVisible: true,
		currentSneaker: null,
		fetchedSneaker: null,
		sneakerToAdd: null,
		errorMsg: '',
		validateForm: null,
		clearFormErrors: null,
		setModalStep: mockSetModalStep,
		setIsVisible: jest.fn(),
		setCurrentSneaker: jest.fn(),
		setFetchedSneaker: jest.fn(),
		setSneakerToAdd: jest.fn(),
		setErrorMsg: jest.fn(),
		setValidateForm: jest.fn(),
		setClearFormErrors: jest.fn(),
		resetModalData: jest.fn(),
		estimatedValue: 0,
		setEstimatedValue: jest.fn(),
		setGender: jest.fn(),
		setSku: jest.fn(),
		...overrides,
	};

	mockSetModalStep.mockImplementation((newStep) => {
		mockStore.modalStep = newStep;
	});

	mockUseModalStoreFn.mockReturnValue(mockStore);
	return await renderInCollection(
		<CatalogProvider search={createMemorySearch([])}>
			<SneakersModal />
		</CatalogProvider>
	);
};

describe('SneakersModal', () => {
	beforeEach(() => {
		jest.clearAllMocks();

		const mockSetModalStep = jest.fn();
		const mockStore = {
			modalStep: 'index',
			isVisible: true,
			currentSneaker: null,
			fetchedSneaker: null,
			sneakerToAdd: null,
			errorMsg: '',
			validateForm: null,
			clearFormErrors: null,
			estimatedValue: 0,
			setModalStep: mockSetModalStep,
			setIsVisible: jest.fn(),
			setCurrentSneaker: jest.fn(),
			setFetchedSneaker: jest.fn(),
			setSneakerToAdd: jest.fn(),
			setErrorMsg: jest.fn(),
			setValidateForm: jest.fn(),
			setClearFormErrors: jest.fn(),
			resetModalData: jest.fn(),
			setEstimatedValue: jest.fn(),
			setGender: jest.fn(),
			setSku: jest.fn(),
		};

		mockSetModalStep.mockImplementation((newStep) => {
			mockStore.modalStep = newStep;
		});

		mockUseModalStoreFn.mockReturnValue(mockStore);
	});

	describe('Modal visibility', () => {
		it('should not render if isVisible is false', async () => {
			await setup({ isVisible: false });
			expect(screen.queryByTestId('sneakers-modal')).toBeNull();
		});

		it('should render if isVisible is true', async () => {
			await setup({ isVisible: true });
			expect(screen.getByTestId('sneakers-modal')).toBeOnTheScreen();
		});
	});

	describe('InitialStep (index)', () => {
		beforeEach(async () => {
			await setup({ modalStep: 'index' });
		});

		it('should render InitialStep with correct content', () => {
			expect(screen.getByText(/add/i)).toBeOnTheScreen();
			expect(
				screen.getByText(/how do you want to proceed/i)
			).toBeOnTheScreen();
		});

		it('should have SKU search button', () => {
			expect(screen.getByText(/search/i)).toBeOnTheScreen();
		});

		it('should have barcode search button', () => {
			expect(screen.getByText('Barcode')).toBeOnTheScreen();
		});

		it('should have manual add button', () => {
			expect(screen.getByText('Manually')).toBeOnTheScreen();
		});
	});

	it('should open the search of the sku step', async () => {
		await setup({ modalStep: 'sku' });

		expect(screen.getByPlaceholderText('CJ5482-100')).toBeOnTheScreen();
	});

	it('should open the search of the barcode step', async () => {
		await setup({ modalStep: 'barcode' });

		expect(await screen.findByTestId('camera')).toBeOnTheScreen();
	});

	describe('FormDetailsStep (addFormDetails)', () => {
		let modelInput: any;
		let brandInput: any;
		let statusInput: any;
		let sizeInput: any;
		let conditionInput: any;
		let priceInput: any;
		let descriptionInput: any;

		beforeEach(async () => {
			await setup({ modalStep: 'addFormDetails' });

			modelInput = screen.getByTestId('model-input');
			brandInput = screen.getByTestId('brand_id-input');
			statusInput = screen.getByTestId('status_id-input');
			sizeInput = screen.getByTestId('size-input');
			conditionInput = screen.getByTestId('condition-input');
			priceInput = screen.getByTestId('price-input');
			descriptionInput = screen.getByTestId('description-input');
		});

		it('should render FormDetailsStep with all form fields', () => {
			expect(modelInput).toBeOnTheScreen();
			expect(brandInput).toBeOnTheScreen();
			expect(statusInput).toBeOnTheScreen();
			expect(sizeInput).toBeOnTheScreen();
			expect(conditionInput).toBeOnTheScreen();
			expect(priceInput).toBeOnTheScreen();
			expect(descriptionInput).toBeOnTheScreen();
		});

		it('should render form fields with empty values initially', () => {
			expect(modelInput.props.value).toBe('');
			expect(
				screen.getByTestId('brand_id-input-value').props.children
			).toBe('OTHER');
			expect(
				screen.getByTestId('status_id-input-value').props.children
			).toBe('ROCKING');
			expect(sizeInput.props.value).toBe('');
			expect(conditionInput.props.value).toBe('');
			expect(priceInput.props.value).toBe('');
			expect(descriptionInput.props.value).toBe('');
		});

		describe('form focus', () => {
			it('should display fields with orange border on focus', async () => {
				await fireEvent(modelInput, 'focus');
				await fireEvent(brandInput, 'press');

				await fireEvent(statusInput, 'press');

				await fireEvent(sizeInput, 'focus');

				await fireEvent(conditionInput, 'focus');

				await fireEvent(priceInput, 'focus');

				await fireEvent(descriptionInput, 'focus');

				expect(modelInput.props.className).toContain(
					'border-orange-500'
				);
				expect(brandInput.props.className).toContain(
					'border-2 border-primary'
				);
				expect(statusInput.props.className).toContain(
					'border-2 border-primary'
				);
				expect(sizeInput.props.className).toContain(
					'border-orange-500'
				);
				expect(conditionInput.props.className).toContain(
					'border-orange-500'
				);
				expect(priceInput.props.className).toContain(
					'border-orange-500'
				);
				expect(descriptionInput.props.className).toContain(
					'border-orange-500'
				);
			});
		});

		describe('form validation', () => {
			describe('model field validation', () => {
				it('should display error if model is less than 2 characters on blur', async () => {
					await fillAndBlurInput(modelInput, 'A');
					const errorMessage = screen.getByTestId('error-message');

					expect(errorMessage.props.children).toBe(
						'Sneaker model must be at least 2 characters long.'
					);
				});

				it('should display error if model contains brand name on blur', async () => {
					await fillAndBlurInput(modelInput, 'Nike Air Max');
					const errorMessage = screen.getByTestId('error-message');
					expect(errorMessage.props.children).toBe(
						'The model cannot contain the brand.'
					);
				});
			});

			describe('size field validation', () => {
				it('should display error if size is less than 3 on blur', async () => {
					await fillAndBlurInput(sizeInput, '2');
					const errorMessage = screen.getByTestId('error-message');

					expect(errorMessage.props.children).toBe(
						'Size must be between 7 and 15 (US).'
					);
				});

				it('should display error if size is greater than 16 on blur', async () => {
					await fillAndBlurInput(sizeInput, '16');
					const errorMessage = screen.getByTestId('error-message');

					expect(errorMessage.props.children).toBe(
						'Size must be between 7 and 15 (US).'
					);
				});

				it('should display error if size is not a multiple of 0.5 on blur', async () => {
					await fillAndBlurInput(sizeInput, '9.3');
					const errorMessage = screen.getByTestId('error-message');

					expect(errorMessage.props.children).toBe(
						'Size must be a multiple of 0.5 (e.g., 7, 7.5, 8, 8.5).'
					);
				});

				it('should display error if size is not a number on blur', async () => {
					await fillAndBlurInput(sizeInput, 'a');
					const errorMessage = screen.getByTestId('error-message');

					expect(errorMessage.props.children).toBe(
						'Size must be between 7 and 15 (US).'
					);
				});
			});

			describe('condition field validation', () => {
				it('should display error if condition is less than 0 on blur', async () => {
					await fillAndBlurInput(conditionInput, '-1');
					const errorMessage = screen.getByTestId('error-message');

					expect(errorMessage.props.children).toBe(
						'Condition must be between 1 and 10.'
					);
				});

				it('should display error if condition is greater than 10 on blur', async () => {
					await fillAndBlurInput(conditionInput, '11');
					const errorMessage = screen.getByTestId('error-message');

					expect(errorMessage.props.children).toBe(
						'Condition must be between 1 and 10.'
					);
				});

				it('should display error if condition is not a number on blur', async () => {
					await fillAndBlurInput(conditionInput, 'a');
					const errorMessage = screen.getByTestId('error-message');

					expect(errorMessage.props.children).toBe(
						'Condition must be between 1 and 10.'
					);
				});
			});

			describe('price field validation', () => {
				it('should display error if price is negative on blur', async () => {
					await fillAndBlurInput(priceInput, '-50');
					const errorMessage = screen.getByTestId('error-message');
					expect(errorMessage.props.children).toBe(
						'Please enter a valid price.'
					);
				});

				it('should display error if price is not a number on blur', async () => {
					await fillAndBlurInput(priceInput, 'a');
					const errorMessage = screen.getByTestId('error-message');

					expect(errorMessage.props.children).toBe(
						'Please enter a valid price.'
					);
				});
			});

			describe('displaying fields with red border', () => {
				it('should display fields with red border if errors are present', async () => {
					await fillAndBlurInput(modelInput, 'A');
					await fillAndBlurInput(sizeInput, '2');
					await fillAndBlurInput(conditionInput, '11');
					await fillAndBlurInput(priceInput, '-50');

					expect(modelInput.props.className).toContain(
						'border-red-500'
					);
					expect(sizeInput.props.className).toContain(
						'border-red-500'
					);
					expect(conditionInput.props.className).toContain(
						'border-red-500'
					);
					expect(priceInput.props.className).toContain(
						'border-red-500'
					);
				});
			});
		});
	});

	describe('EditFormStep (editForm)', () => {
		let modelInput: any;
		let brandInput: any;
		let statusInput: any;
		let sizeInput: any;
		let conditionInput: any;
		let priceInput: any;
		let descriptionInput: any;

		beforeEach(async () => {
			await setup({
				modalStep: 'editForm',
				currentSneaker: mockSneaker,
			});

			modelInput = screen.getByTestId('model-input');
			brandInput = screen.getByTestId('brand_id-input');
			statusInput = screen.getByTestId('status_id-input');
			sizeInput = screen.getByTestId('size-input');
			conditionInput = screen.getByTestId('condition-input');
			priceInput = screen.getByTestId('price-input');
			descriptionInput = screen.getByTestId('description-input');
		});

		it('should render EditFormStep with pre-filled values', () => {
			expect(modelInput.props.value).toBe('Air Max 1');
			expect(
				screen.getByTestId('brand_id-input-value').props.children
			).toBe('NIKE');
		});

		it('should have update button', () => {
			expect(screen.getByTestId('edit-button')).toBeOnTheScreen();
		});

		it('should close the modal once the sneaker is deleted', async () => {
			const alert = jest.spyOn(Alert, 'alert').mockImplementation();
			const setIsVisible = jest.fn();
			await setup({
				modalStep: 'editForm',
				currentSneaker: mockSneaker,
				setIsVisible,
			});

			await fireEvent.press(screen.getAllByTestId('delete-button')[0]);
			expect(setIsVisible).not.toHaveBeenCalled();

			const [, confirm] = alert.mock.calls[0][2] ?? [];
			await act(async () => confirm.onPress?.());

			expect(setIsVisible).toHaveBeenCalledWith(false);
		});

		it('should have delete button', () => {
			expect(screen.getByTestId('delete-button')).toBeOnTheScreen();
		});

		describe('form validation', () => {
			it('should display error if model is invalid on blur', async () => {
				await fillAndBlurInput(modelInput, 'A');
				const errorMessage = screen.getByTestId('error-message');
				expect(errorMessage.props.children).toBe(
					'Sneaker model must be at least 2 characters long.'
				);
			});

			it('should display error if size is invalid on blur', async () => {
				await fillAndBlurInput(sizeInput, '2');
				const errorMessage = screen.getByTestId('error-message');
				expect(errorMessage.props.children).toBe(
					'Size must be between 7 and 15 (US).'
				);
			});
		});
	});

	describe('ViewStep (view)', () => {
		beforeEach(async () => {
			await setup({
				modalStep: 'view',
				currentSneaker: mockSneaker,
			});
		});

		it('should render ViewStep with sneaker details', () => {
			expect(screen.getByText('Air Max 1')).toBeOnTheScreen();
			expect(screen.getByText('NIKE')).toBeOnTheScreen();
			expect(screen.getByText('ROCKING')).toBeOnTheScreen();
		});

		it('should have the heart of the wishlist', async () => {
			expect(
				await screen.findByRole('button', { name: 'Wishlist' })
			).toBeOnTheScreen();
		});

		it('should have edit button', () => {
			expect(screen.getByTestId('edit-button')).toBeOnTheScreen();
		});

		it('should have next button', () => {
			expect(screen.getByTestId('next-sneaker-button')).toBeOnTheScreen();
		});

		it('should render the edit form step when edit button is pressed', async () => {
			const mockSetModalStep = jest.fn();
			await setup({
				modalStep: 'view',
				currentSneaker: mockSneaker,
				setModalStep: mockSetModalStep,
			});

			act(async () => {
				await fireEvent.press(screen.getByTestId('edit-button'));
			});

			expect(mockSetModalStep).toHaveBeenCalledWith('editForm');
		});
	});
});
