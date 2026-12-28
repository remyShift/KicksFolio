import {
	SneakerHandler,
	SneakerHandlerInterface,
} from '@/domain/SneakerHandler';
import { SizeUnit } from '@/kernel/shoe-size';
import { BrandId, SneakerStatus } from '@/types/sneaker';
import { Sneaker } from '@/types/sneaker';

describe('SneakerHandler', () => {
	let mockSneakerProvider: SneakerHandlerInterface;
	let sneakerHandler: SneakerHandler;
	let consoleErrorSpy: any;

	beforeEach(() => {
		consoleErrorSpy = jest
			.spyOn(console, 'error')
			.mockImplementation(() => {});

		mockSneakerProvider = {
			update: jest.fn(),
			getReferenceImage: jest.fn(),
		};

		sneakerHandler = new SneakerHandler(mockSneakerProvider);
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	const mockSneaker: Sneaker = {
		id: '123',
		brand_id: BrandId.Nike,
		model: 'Air Max 90',
		size_eu: 42,
		size_us: 8.5,
		condition: 9,
		estimated_value: 200,
		description: 'Great sneaker',
		status_id: SneakerStatus.STOCKING,
		images: [{ id: '1', uri: 'test-uri' }],
		user_id: 'user-123',
		price_paid: 150,
		og_box: true,
		ds: false,
		gender: 'men',
		sku: 'DH4071-101',
	};

	describe('updateSneaker', () => {
		it('should successfully update a sneaker and return response', async () => {
			const updates = {
				model: 'Air Max 95',
				condition: 8,
			};
			(mockSneakerProvider.update as any).mockResolvedValue(mockSneaker);

			const result = await sneakerHandler.update(
				'123',
				updates,
				'EU' as SizeUnit
			);

			expect(mockSneakerProvider.update).toHaveBeenCalledWith(
				'123',
				updates,
				'EU'
			);
			expect(result).toEqual(mockSneaker);
			expect(consoleErrorSpy).not.toHaveBeenCalled();
		});

		it('should handle errors and rethrow them', async () => {
			const mockError = new Error('Update failed');
			const updates = { model: 'Air Max 95' };
			(mockSneakerProvider.update as any).mockRejectedValue(mockError);

			await expect(
				sneakerHandler.update('123', updates, 'US' as SizeUnit)
			).rejects.toThrow('Update failed');

			expect(mockSneakerProvider.update).toHaveBeenCalledWith(
				'123',
				updates,
				'US'
			);
			expect(consoleErrorSpy).toHaveBeenCalledWith(
				'❌ SneakerHandler.update: Error occurred:',
				mockError
			);
		});
	});
});
