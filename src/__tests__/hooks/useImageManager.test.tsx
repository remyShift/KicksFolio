import * as ImagePicker from 'expo-image-picker';

import { renderHook } from '@testing-library/react-native';

import { useImageManager } from '@/hooks/useImageManager';
import { imageService } from '@/services/ImageService';

jest.mock('expo-image-picker', () => ({
	requestCameraPermissionsAsync: jest.fn(),
	requestMediaLibraryPermissionsAsync: jest.fn(),
}));

jest.mock('@/services/ImageService', () => ({
	imageService: {
		takeProfilePhoto: jest.fn(),
		pickUserProfileImage: jest.fn(),
		takeSneakerPhoto: jest.fn(),
		pickSneakerImage: jest.fn(),
		pickMultipleSneakerImages: jest.fn(),
	},
}));

jest.mock('@/tech/proxy/ImageProxy', () => ({
	imageStorageProxy: {
		deleteSpecificSneaker: jest.fn(),
	},
}));

jest.mock('@/contexts/authContext', () => ({
	useSession: jest.fn(() => ({
		user: { id: 'test-user-id' },
	})),
}));

describe('useImageManager', () => {
	let consoleWarnSpy: jest.SpyInstance;

	beforeAll(() => {
		consoleWarnSpy = jest
			.spyOn(console, 'warn')
			.mockImplementation(() => {});
	});

	beforeEach(() => {
		jest.clearAllMocks();
	});

	afterAll(() => {
		consoleWarnSpy.mockRestore();
	});

	describe('selectSingleImage', () => {
		it('should select profile image from camera with permission', async () => {
			const mockImageUri = 'file://profile.jpg';

			jest.mocked(
				ImagePicker.requestCameraPermissionsAsync
			).mockResolvedValue({
				status: 'granted',
			} as any);

			jest.mocked(imageService.takeProfilePhoto).mockResolvedValue(
				mockImageUri
			);

			const { result } = await renderHook(() => useImageManager());
			const imageUri = await result.current.selectSingleImage(
				'camera',
				'profile'
			);

			expect(imageUri).toBe(mockImageUri);
			expect(
				ImagePicker.requestCameraPermissionsAsync
			).toHaveBeenCalled();
			expect(imageService.takeProfilePhoto).toHaveBeenCalled();
		});

		it('should select sneaker image from gallery with permission', async () => {
			const mockImageUri = 'file://sneaker.jpg';

			jest.mocked(
				ImagePicker.requestMediaLibraryPermissionsAsync
			).mockResolvedValue({
				status: 'granted',
			} as any);

			jest.mocked(imageService.pickSneakerImage).mockResolvedValue(
				mockImageUri
			);

			const { result } = await renderHook(() => useImageManager());
			const imageUri = await result.current.selectSingleImage(
				'gallery',
				'sneaker'
			);

			expect(imageUri).toBe(mockImageUri);
			expect(
				ImagePicker.requestMediaLibraryPermissionsAsync
			).toHaveBeenCalled();
			expect(imageService.pickSneakerImage).toHaveBeenCalled();
		});

		it('should return null when camera permission is denied', async () => {
			jest.mocked(
				ImagePicker.requestCameraPermissionsAsync
			).mockResolvedValue({
				status: 'denied',
			} as any);

			const { result } = await renderHook(() => useImageManager());
			const imageUri = await result.current.selectSingleImage(
				'camera',
				'profile'
			);

			expect(imageUri).toBeNull();
			expect(consoleWarnSpy).toHaveBeenCalledWith(
				'⚠️ useImageManager: Camera permission not granted'
			);
		});

		it('should return null when media library permission is denied', async () => {
			jest.mocked(
				ImagePicker.requestMediaLibraryPermissionsAsync
			).mockResolvedValue({
				status: 'denied',
			} as any);

			const { result } = await renderHook(() => useImageManager());
			const imageUri = await result.current.selectSingleImage(
				'gallery',
				'profile'
			);

			expect(imageUri).toBeNull();
			expect(consoleWarnSpy).toHaveBeenCalledWith(
				'⚠️ useImageManager: Media library permission not granted'
			);
		});
	});

	describe('selectMultipleImages', () => {
		it('should select multiple images with permission', async () => {
			const mockImageUris = ['file://image1.jpg', 'file://image2.jpg'];

			jest.mocked(
				ImagePicker.requestMediaLibraryPermissionsAsync
			).mockResolvedValue({
				status: 'granted',
			} as any);

			jest.mocked(
				imageService.pickMultipleSneakerImages
			).mockResolvedValue(mockImageUris);

			const { result } = await renderHook(() => useImageManager());
			const imageUris = await result.current.selectMultipleImages(2);

			expect(imageUris).toEqual(mockImageUris);
			expect(
				ImagePicker.requestMediaLibraryPermissionsAsync
			).toHaveBeenCalled();
			expect(imageService.pickMultipleSneakerImages).toHaveBeenCalledWith(
				2
			);
		});

		it('should return null when permission is denied', async () => {
			jest.mocked(
				ImagePicker.requestMediaLibraryPermissionsAsync
			).mockResolvedValue({
				status: 'denied',
			} as any);

			const { result } = await renderHook(() => useImageManager());
			const imageUris = await result.current.selectMultipleImages();

			expect(imageUris).toBeNull();
			expect(consoleWarnSpy).toHaveBeenCalledWith(
				'⚠️ useImageManager: Media library permission not granted'
			);
		});
	});

	describe('Advanced photo management', () => {
		const mockPhotos = [
			{ id: '1', uri: 'file://photo1.jpg' },
			{ id: '2', uri: 'file://photo2.jpg' },
		];

		it('should handle image selection for carousel', async () => {
			const mockOnPhotosChange = jest.fn();
			const mockImageUri = 'file://new-photo.jpg';

			jest.mocked(
				ImagePicker.requestCameraPermissionsAsync
			).mockResolvedValue({
				status: 'granted',
			} as any);

			jest.mocked(imageService.takeSneakerPhoto).mockResolvedValue(
				mockImageUri
			);

			const { result } = await renderHook(() =>
				useImageManager(mockPhotos, {
					onPhotosChange: mockOnPhotosChange,
				})
			);

			await result.current.handleImageSelection('camera');

			expect(mockOnPhotosChange).toHaveBeenCalled();
		});

		it('should remove image from carousel', async () => {
			const mockOnPhotosChange = jest.fn();

			const { result } = await renderHook(() =>
				useImageManager(mockPhotos, {
					onPhotosChange: mockOnPhotosChange,
				})
			);

			await result.current.removeImage(0);

			expect(mockOnPhotosChange).toHaveBeenCalledWith([
				{
					id: '2',
					uri: 'file://photo2.jpg',
				},
			]);
		});

		it('should warn when photos or onPhotosChange are missing for advanced operations', async () => {
			const consoleWarnSpy = jest
				.spyOn(console, 'warn')
				.mockImplementation(() => {});

			const { result } = await renderHook(() => useImageManager());

			await result.current.handleImageSelection('camera');

			expect(consoleWarnSpy).toHaveBeenCalledWith(
				'⚠️ useImageManager: photos and onPhotosChange are required for advanced image handling'
			);

			consoleWarnSpy.mockRestore();
		});
	});

	describe('requestPermissions', () => {
		it('should return true when camera permission is granted', async () => {
			jest.mocked(
				ImagePicker.requestCameraPermissionsAsync
			).mockResolvedValue({
				status: 'granted',
			} as any);

			const { result } = await renderHook(() => useImageManager());
			const hasPermission =
				await result.current.requestPermissions('camera');

			expect(hasPermission).toBe(true);
		});

		it('should return false when camera permission is denied', async () => {
			jest.mocked(
				ImagePicker.requestCameraPermissionsAsync
			).mockResolvedValue({
				status: 'denied',
			} as any);

			const { result } = await renderHook(() => useImageManager());
			const hasPermission =
				await result.current.requestPermissions('camera');

			expect(hasPermission).toBe(false);
		});

		it('should return true when media library permission is granted', async () => {
			jest.mocked(
				ImagePicker.requestMediaLibraryPermissionsAsync
			).mockResolvedValue({
				status: 'granted',
			} as any);

			const { result } = await renderHook(() => useImageManager());
			const hasPermission =
				await result.current.requestPermissions('gallery');

			expect(hasPermission).toBe(true);
		});

		it('should return false when media library permission is denied', async () => {
			jest.mocked(
				ImagePicker.requestMediaLibraryPermissionsAsync
			).mockResolvedValue({
				status: 'denied',
			} as any);

			const { result } = await renderHook(() => useImageManager());
			const hasPermission =
				await result.current.requestPermissions('gallery');

			expect(hasPermission).toBe(false);
		});
	});
});
