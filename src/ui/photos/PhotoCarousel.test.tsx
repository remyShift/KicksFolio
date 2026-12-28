import { useState } from 'react';

import { Alert } from 'react-native';
import ImagePicker from 'react-native-image-crop-picker';

import * as Permissions from 'expo-image-picker';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import i18n from '@/locales/i18n';

import { ListPicture } from './ListPicture';
import { PhotoCarousel } from './PhotoCarousel';

jest.mock('expo-image-picker', () => ({
	requestMediaLibraryPermissionsAsync: jest.fn(),
}));

const SIDE = { uri: 'file:///side.jpg', alt: 'Air Max 90' };
const SOLE = { uri: 'file:///sole.jpg', alt: 'Air Max 90' };

function Editor({ first }: { first: { uri: string; alt?: string }[] }) {
	const [photos, setPhotos] = useState(first);
	return (
		<PhotoCarousel
			photos={photos}
			height={200}
			edition={{ max: 3, onChange: setPhotos }}
		/>
	);
}

describe('PhotoCarousel', () => {
	let alert: jest.SpyInstance;

	/** Presses a button of the last alert. */
	const answer = (text: string) => {
		const [, , buttons] = alert.mock.lastCall;
		return act(async () =>
			buttons
				.find((button: { text: string }) => button.text === text)
				.onPress()
		);
	};
	const allow = (granted: boolean) =>
		jest
			.mocked(Permissions.requestMediaLibraryPermissionsAsync)
			.mockResolvedValue({
				granted,
			} as Permissions.MediaLibraryPermissionResponse);

	beforeEach(() => {
		alert = jest.spyOn(Alert, 'alert').mockImplementation();
		allow(true);
	});
	afterEach(() => i18n.changeLanguage('en'));

	it('speaks the language of the app to add a photo', async () => {
		await i18n.changeLanguage('fr');
		await render(<Editor first={[]} />);

		await fireEvent.press(screen.getByText('Ajouter une photo'));

		const [title, , buttons] = alert.mock.calls[0];
		expect(title).toBe('Ajouter une photo');
		expect(buttons.map(({ text }: { text: string }) => text)).toEqual([
			'Choisir dans la galerie',
			'Prendre une photo',
			'Annuler',
		]);
	});

	it('adds photos until there are enough', async () => {
		jest.mocked(ImagePicker.openPicker).mockResolvedValueOnce([
			{ path: 'file:///1.jpg' },
			{ path: 'file:///2.jpg' },
		] as never);
		await render(<Editor first={[SIDE]} />);

		await fireEvent.press(screen.getByText('Add a photo'));
		await answer('Choose from the gallery');

		expect(screen.getByLabelText('Photo 3 of 3')).toBeOnTheScreen();
		expect(screen.queryByText('Add a photo')).not.toBeOnTheScreen();
	});

	it('replaces a photo', async () => {
		jest.mocked(ImagePicker.openPicker).mockResolvedValueOnce({
			path: 'file:///other.jpg',
		} as never);
		await render(<Editor first={[SIDE, SOLE]} />);

		await fireEvent.press(
			screen.getByLabelText('Air Max 90, Photo 1 of 2')
		);
		await answer('Choose from the gallery');

		expect(screen.getByLabelText('Photo 1 of 2')).toBeOnTheScreen();
		expect(
			screen.getByLabelText('Air Max 90, Photo 2 of 2')
		).toBeOnTheScreen();
	});

	it('removes a photo once confirmed', async () => {
		await render(<Editor first={[SIDE, SOLE]} />);

		await fireEvent.press(screen.getAllByLabelText('Delete the photo')[1]);
		expect(screen.getByText('1/3')).toBeOnTheScreen();
		await answer('Delete');

		expect(
			screen.getByLabelText('Air Max 90, Photo 1 of 1')
		).toBeOnTheScreen();
	});

	it('says why there is no photo, not when giving up', async () => {
		await render(<Editor first={[]} />);
		await fireEvent.press(screen.getByText('Add a photo'));
		jest.mocked(ImagePicker.openPicker).mockRejectedValueOnce({
			code: 'E_PICKER_CANCELLED',
		});
		await answer('Choose from the gallery');
		expect(alert).toHaveBeenCalledTimes(1);

		allow(false);
		await answer('Choose from the gallery');

		expect(alert).toHaveBeenLastCalledWith(
			'No picture',
			'Check that KicksFolio can use your camera and your photos.'
		);
	});

	it('only shows the photos without edition', async () => {
		await render(<PhotoCarousel photos={[SIDE, SOLE]} height={200} />);
		await fireEvent.press(
			screen.getByLabelText('Air Max 90, Photo 1 of 2')
		);

		expect(alert).not.toHaveBeenCalled();
		expect(screen.queryByLabelText('Delete the photo')).toBeNull();
	});

	it('says when there is nothing to show', async () => {
		await render(<PhotoCarousel photos={[]} height={200} />);

		expect(screen.getByText('No picture')).toBeOnTheScreen();
	});
});

describe('ListPicture', () => {
	it('gives a missing picture the size of a picture', async () => {
		await render(<ListPicture width={80} height={60} />);

		expect(screen.getByTestId('empty-slot')).toHaveStyle({
			width: 80,
			height: 60,
		});
	});
});
