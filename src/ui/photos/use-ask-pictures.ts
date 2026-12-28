import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { pickPictures, type PictureSource } from '@/platform/pick-pictures';

type Question = NonNullable<Parameters<typeof pickPictures>[1]> & {
	title: string;
	description: string;
	onPicked: (uris: string[]) => void;
};

/** Asks where the pictures come from, then for the pictures. */
export function useAskPictures() {
	const { t } = useTranslation();

	return ({ title, description, onPicked, ...options }: Question) => {
		const pick = async (source: PictureSource) => {
			try {
				const uris = await pickPictures(source, options);
				if (uris.length > 0) onPicked(uris);
			} catch {
				Alert.alert(
					t('collection.photos.noPicture'),
					t('collection.photos.checkAccess')
				);
			}
		};

		Alert.alert(title, description, [
			{
				text: t('collection.photos.gallery'),
				onPress: () => pick('gallery'),
			},
			{
				text: t('collection.photos.camera'),
				onPress: () => pick('camera'),
			},
			{ text: t('alert.choices.cancel'), style: 'cancel' },
		]);
	};
}
