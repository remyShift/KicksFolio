import type { ImageSourcePropType } from 'react-native';

import Constants from 'expo-constants';

export type Slide = {
	titleKey: string;
	descriptionKey: string;
	image?: ImageSourcePropType;
};

export type Changelog = { version: string; slides: Slide[] };

export const CHANGELOGS: Changelog[] = [
	{
		version: '1.0.5',
		slides: [
			{
				titleKey: 'changelog.105.feature1.title',
				descriptionKey: 'changelog.105.feature1.description',
				image: require('@/assets/images/changelogs/1.gif'),
			},
			{
				titleKey: 'changelog.105.feature2.title',
				descriptionKey: 'changelog.105.feature2.description',
				image: require('@/assets/images/changelogs/2.gif'),
			},
			{
				titleKey: 'changelog.105.feature3.title',
				descriptionKey: 'changelog.105.feature3.description',
				image: require('@/assets/images/changelogs/3.gif'),
			},
			{
				titleKey: 'changelog.105.feature4.title',
				descriptionKey: 'changelog.105.feature4.description',
				image: require('@/assets/images/changelogs/4.gif'),
			},
			{
				titleKey: 'changelog.105.feature5.title',
				descriptionKey: 'changelog.105.feature5.description',
				image: require('@/assets/images/changelogs/5.gif'),
			},
			{
				titleKey: 'changelog.105.feature6.title',
				descriptionKey: 'changelog.105.feature6.description',
			},
		],
	},
];

/** Of the installed version. */
export const currentChangelog = () =>
	CHANGELOGS.find(({ version }) => version === Constants.expoConfig?.version);
