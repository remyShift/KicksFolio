import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import * as ImagePicker from 'expo-image-picker';

import { imageService } from '@/services/ImageService';
import { SneakerPhoto } from '@/types/image';

export type ImageSelectionType = 'camera' | 'gallery';
export type ImagePurpose = 'profile' | 'sneaker';

interface ImageManagerOptions {
	onPhotosChange?: (photos: SneakerPhoto[]) => void;
	scrollToIndex?: (index: number) => void;
	currentIndex?: number;
	maxImages?: number;
}

export function useImageManager(
	photos?: SneakerPhoto[],
	options?: ImageManagerOptions
) {
	const {
		onPhotosChange,
		scrollToIndex,
		currentIndex,
		maxImages = 3,
	} = options || {};

	const { t } = useTranslation();

	const requestPermissions = async (
		type: ImageSelectionType
	): Promise<boolean> => {
		let status: ImagePicker.PermissionStatus;

		if (type === 'camera') {
			({ status } = await ImagePicker.requestCameraPermissionsAsync());
			if (status !== 'granted') {
				console.warn(
					'⚠️ useImageManager: Camera permission not granted'
				);
				return false;
			}
		} else {
			({ status } =
				await ImagePicker.requestMediaLibraryPermissionsAsync());
			if (status !== 'granted') {
				console.warn(
					'⚠️ useImageManager: Media library permission not granted'
				);
				return false;
			}
		}

		return true;
	};

	const selectSingleImage = async (
		type: ImageSelectionType,
		purpose: ImagePurpose = 'profile'
	): Promise<string | null> => {
		const hasPermission = await requestPermissions(type);
		if (!hasPermission) return null;

		if (type === 'camera') {
			return purpose === 'profile'
				? await imageService.takeProfilePhoto()
				: await imageService.takeSneakerPhoto();
		} else {
			return purpose === 'profile'
				? await imageService.pickUserProfileImage()
				: await imageService.pickSneakerImage();
		}
	};

	const selectMultipleImages = async (
		maxCount: number = maxImages
	): Promise<string[] | null> => {
		const hasPermission = await requestPermissions('gallery');
		if (!hasPermission) return null;

		return await imageService.pickMultipleSneakerImages(maxCount);
	};

	const handleImageSelection = async (
		type: ImageSelectionType,
		replaceIndex?: number
	) => {
		if (!photos || !onPhotosChange) {
			console.warn(
				'⚠️ useImageManager: photos and onPhotosChange are required for advanced image handling'
			);
			return;
		}

		const hasPermission = await requestPermissions(type);
		if (!hasPermission) return;

		if (type === 'camera') {
			const imageUri = await imageService.takeSneakerPhoto();
			if (!imageUri) return;

			await updatePhotosArray(imageUri, replaceIndex);
		} else {
			const canAddMultiple =
				replaceIndex === undefined && photos.length < maxImages;

			if (canAddMultiple) {
				const availableSlots = maxImages - photos.length;
				const imageUris =
					await imageService.pickMultipleSneakerImages(
						availableSlots
					);
				if (!imageUris || imageUris.length === 0) return;

				await addMultiplePhotos(imageUris);
			} else {
				const imageUri = await imageService.pickSneakerImage();
				if (!imageUri) return;

				await updatePhotosArray(imageUri, replaceIndex);
			}
		}
	};

	const updatePhotosArray = async (
		imageUri: string,
		replaceIndex?: number
	) => {
		if (!photos || !onPhotosChange) return;

		const newPhotos = [...photos];

		if (replaceIndex !== undefined) {
			newPhotos[replaceIndex] = {
				id: `temp_${Date.now()}`,
				uri: imageUri,
				alt: newPhotos[replaceIndex].alt,
			};
		} else {
			newPhotos.push({
				id: `temp_${Date.now()}`,
				uri: imageUri,
			});
			setTimeout(() => scrollToIndex?.(newPhotos.length - 1), 100);
		}

		onPhotosChange(newPhotos);
	};

	const addMultiplePhotos = async (imageUris: string[]) => {
		if (!photos || !onPhotosChange) return;

		const newPhotos = [...photos];

		imageUris.forEach((uri: string, index: number) => {
			newPhotos.push({
				id: `temp_${Date.now()}_${index}`,
				uri: uri,
			});
		});

		onPhotosChange(newPhotos);

		if (imageUris.length > 0) {
			const firstNewIndex = photos.length;
			setTimeout(() => scrollToIndex?.(firstNewIndex), 100);
		}
	};

	const removeImage = async (index: number) => {
		if (!photos || !onPhotosChange) return;

		const newPhotos = photos.filter((_, i) => i !== index);
		onPhotosChange(newPhotos);

		if (
			currentIndex !== undefined &&
			currentIndex >= newPhotos.length &&
			newPhotos.length > 0
		) {
			setTimeout(() => scrollToIndex?.(newPhotos.length - 1), 100);
		}
	};

	const showImagePicker = (replaceIndex?: number) => {
		Alert.alert(
			t(
				`collection.photos.${replaceIndex !== undefined ? 'replace' : 'add'}`
			),
			t('collection.photos.advice'),
			[
				{
					text: t('collection.photos.gallery'),
					onPress: () =>
						handleImageSelection('gallery', replaceIndex),
				},
				{
					text: t('collection.photos.camera'),
					onPress: () => handleImageSelection('camera', replaceIndex),
				},
				{
					text: t('alert.choices.cancel'),
					style: 'cancel',
				},
			]
		);
	};

	const showSimpleImagePicker = (
		purpose: ImagePurpose = 'profile',
		onSelection: (uri: string | null) => void
	) => {
		Alert.alert(
			t('collection.photos.choose'),
			t('collection.photos.chooseDescription'),
			[
				{
					text: t('collection.photos.gallery'),
					onPress: async () => {
						const uri = await selectSingleImage('gallery', purpose);
						onSelection(uri);
					},
				},
				{
					text: t('collection.photos.camera'),
					onPress: async () => {
						const uri = await selectSingleImage('camera', purpose);
						onSelection(uri);
					},
				},
				{
					text: t('alert.choices.cancel'),
					style: 'cancel',
				},
			]
		);
	};

	return {
		selectSingleImage,
		selectMultipleImages,
		showSimpleImagePicker,

		handleImageSelection,
		removeImage,
		showImagePicker,

		requestPermissions,
	};
}
