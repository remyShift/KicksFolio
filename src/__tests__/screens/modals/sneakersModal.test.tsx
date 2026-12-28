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
		foundReference: null,
		sneakerToAdd: null,
		errorMsg: '',
		validateForm: null,
		clearFormErrors: null,
		setModalStep: mockSetModalStep,
		setIsVisible: jest.fn(),
		setCurrentSneaker: jest.fn(),
		setFoundReference: jest.fn(),
		setSneakerToAdd: jest.fn(),
		setErrorMsg: jest.fn(),
		setValidateForm: jest.fn(),
		setClearFormErrors: jest.fn(),
		resetModalData: jest.fn(),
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
			foundReference: null,
			sneakerToAdd: null,
			errorMsg: '',
			validateForm: null,
			clearFormErrors: null,
			setModalStep: mockSetModalStep,
			setIsVisible: jest.fn(),
			setCurrentSneaker: jest.fn(),
			setFoundReference: jest.fn(),
			setSneakerToAdd: jest.fn(),
			setErrorMsg: jest.fn(),
			setValidateForm: jest.fn(),
			setClearFormErrors: jest.fn(),
			resetModalData: jest.fn(),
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
