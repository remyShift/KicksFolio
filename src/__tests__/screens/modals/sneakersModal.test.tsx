import { act } from 'react';

import { Alert } from 'react-native';

import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { SneakersModal } from '@/components/ui/modals/SneakersModal';
import { CatalogProvider } from '@/modules/catalog';
import { createMemorySearch } from '@/modules/catalog/infra/memory-search';
import { toItem, toLegacySneaker } from '@/modules/collection';
import type { ItemRepository } from '@/modules/collection/domain/item-repository';
import { createMemoryItems } from '@/modules/collection/infra/memory-items';
import {
	ACCOUNT_ID,
	renderInCollection,
} from '@/modules/collection/shared/render-in-collection';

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

const setup = async (overrides = {}, items?: ItemRepository) => {
	const mockSetModalStep = jest.fn();
	const mockStore = {
		modalStep: 'index',
		isVisible: true,
		currentSneaker: null,
		foundReference: null,
		setModalStep: mockSetModalStep,
		setIsVisible: jest.fn(),
		setCurrentSneaker: jest.fn(),
		setFoundReference: jest.fn(),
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
		</CatalogProvider>,
		{ items }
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
			setModalStep: mockSetModalStep,
			setIsVisible: jest.fn(),
			setCurrentSneaker: jest.fn(),
			setFoundReference: jest.fn(),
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

	it('should close the modal once the sneaker is deleted', async () => {
		const alert = jest.spyOn(Alert, 'alert').mockImplementation();
		const setIsVisible = jest.fn();
		const mine = toItem({ ...mockSneaker, user_id: ACCOUNT_ID });
		await setup(
			{
				modalStep: 'edit',
				currentSneaker: toLegacySneaker(mine),
				setIsVisible,
			},
			createMemoryItems([mine])
		);

		await fireEvent.press(await screen.findByTestId('delete-button'));
		expect(setIsVisible).not.toHaveBeenCalled();

		const [, confirm] = alert.mock.calls[0][2] ?? [];
		await act(async () => confirm.onPress?.());

		expect(setIsVisible).toHaveBeenCalledWith(false);
	});

	it('should keep the price paid when a shared link opened the sneaker without it', async () => {
		const mine = {
			...toItem({ ...mockSneaker, user_id: ACCOUNT_ID }),
			pricePaid: 210,
		};
		const items = createMemoryItems([mine]);
		const setModalStep = jest.fn();
		await setup(
			{
				modalStep: 'edit',
				currentSneaker: toLegacySneaker({ ...mine, pricePaid: null }),
				setModalStep,
			},
			items
		);

		await fireEvent.press(await screen.findByTestId('edit-button'));

		await waitFor(() => expect(setModalStep).toHaveBeenCalledWith('view'));
		expect(await items.ownedBy(ACCOUNT_ID)).toMatchObject([
			{ pricePaid: 210 },
		]);
	});

	it('should show the sneaker once it is edited', async () => {
		const setCurrentSneaker = jest.fn();
		const setModalStep = jest.fn();
		const mine = toItem({ ...mockSneaker, user_id: ACCOUNT_ID });
		await setup(
			{
				modalStep: 'edit',
				currentSneaker: toLegacySneaker(mine),
				setCurrentSneaker,
				setModalStep,
			},
			createMemoryItems([mine])
		);

		await fillAndBlurInput(
			await screen.findByTestId('condition-input'),
			'3'
		);
		await fireEvent.press(screen.getByTestId('edit-button'));

		await waitFor(() => expect(setModalStep).toHaveBeenCalledWith('view'));
		expect(setCurrentSneaker).toHaveBeenCalledWith(
			expect.objectContaining({ id: mockSneaker.id, condition: 3 })
		);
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

			expect(mockSetModalStep).toHaveBeenCalledWith('edit');
		});
	});
});
