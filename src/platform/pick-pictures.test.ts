import ImagePicker from 'react-native-image-crop-picker';

import * as Permissions from 'expo-image-picker';

import { pickPictures } from './pick-pictures';

jest.mock('expo-image-picker', () => ({
	requestCameraPermissionsAsync: jest.fn(),
	requestMediaLibraryPermissionsAsync: jest.fn(),
}));

const allow = (granted: boolean) => {
	const answer = { granted } as Permissions.PermissionResponse;
	jest.mocked(Permissions.requestCameraPermissionsAsync).mockResolvedValue(
		answer
	);
	jest.mocked(
		Permissions.requestMediaLibraryPermissionsAsync
	).mockResolvedValue(answer as Permissions.MediaLibraryPermissionResponse);
};

const { openCamera, openPicker } = jest.mocked(ImagePicker);
const fromLibrary = (...paths: string[]) =>
	openPicker.mockResolvedValueOnce(
		(paths.length > 1
			? paths.map((path) => ({ path }))
			: { path: paths[0] }) as never
	);

describe('pickPictures', () => {
	beforeEach(() => allow(true));

	it('takes a picture', async () => {
		openCamera.mockResolvedValueOnce({
			path: 'file:///taken.jpg',
		} as never);

		expect(await pickPictures('camera')).toEqual(['file:///taken.jpg']);
	});

	it('crops a picture of the gallery, with a circle for a round one', async () => {
		fromLibrary('file:///me.jpg');

		expect(await pickPictures('gallery', { isRound: true })).toEqual([
			'file:///me.jpg',
		]);
		expect(openPicker).toHaveBeenCalledWith(
			expect.objectContaining({
				cropping: true,
				cropperCircleOverlay: true,
			})
		);
	});

	it('picks several pictures at once, up to the maximum', async () => {
		fromLibrary('file:///1.jpg', 'file:///2.jpg');

		expect(await pickPictures('gallery', { max: 2 })).toEqual([
			'file:///1.jpg',
			'file:///2.jpg',
		]);
		expect(openPicker).toHaveBeenCalledWith(
			expect.objectContaining({ multiple: true, maxFiles: 2 })
		);
	});

	it('gives nothing when the user gives up', async () => {
		openPicker.mockRejectedValueOnce({ code: 'E_PICKER_CANCELLED' });

		expect(await pickPictures('gallery')).toEqual([]);
	});

	it.each(['camera', 'gallery'] as const)(
		'throws without access to the %s',
		async (source) => {
			allow(false);

			await expect(pickPictures(source)).rejects.toThrow();
			expect(openCamera).not.toHaveBeenCalled();
			expect(openPicker).not.toHaveBeenCalled();
		}
	);

	it('throws when the picture cannot be read', async () => {
		openPicker.mockRejectedValueOnce({ code: 'E_NO_IMAGE_DATA_FOUND' });

		await expect(pickPictures('gallery')).rejects.toEqual({
			code: 'E_NO_IMAGE_DATA_FOUND',
		});
	});
});
