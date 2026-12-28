import ImagePicker from 'react-native-image-crop-picker';

import * as Permissions from 'expo-image-picker';

export type PictureSource = 'camera' | 'gallery';

type PickOptions = {
	/** Several can only come from the gallery, and are not cropped. */
	max?: number;
	/** Shows what a round picture will keep. */
	isRound?: boolean;
};

const QUALITY = {
	mediaType: 'photo',
	compressImageQuality: 0.9,
	compressImageMaxWidth: 1200,
	compressImageMaxHeight: 1200,
} as const;

/**
 * Asks for the permission if needed, then gives where the pictures are on the
 * device. None when the user gives up. Throws without the permission.
 */
export async function pickPictures(
	source: PictureSource,
	{ max = 1, isRound = false }: PickOptions = {}
): Promise<string[]> {
	const { granted } =
		source === 'camera'
			? await Permissions.requestCameraPermissionsAsync()
			: await Permissions.requestMediaLibraryPermissionsAsync();
	if (!granted) throw new Error(`No access to the ${source}`);

	try {
		if (source === 'gallery' && max > 1) {
			const pictures = await ImagePicker.openPicker({
				...QUALITY,
				multiple: true,
				maxFiles: max,
			});
			return pictures.map(({ path }) => path);
		}

		const crop = {
			...QUALITY,
			width: 800,
			height: 800,
			cropping: true,
			freeStyleCropEnabled: true,
			cropperCircleOverlay: isRound,
		} as const;
		const { path } =
			source === 'camera'
				? await ImagePicker.openCamera(crop)
				: await ImagePicker.openPicker(crop);
		return [path];
	} catch (error) {
		if ((error as { code?: string }).code === 'E_PICKER_CANCELLED') {
			return [];
		}
		throw error;
	}
}
