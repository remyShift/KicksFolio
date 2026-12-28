import { type ReactNode, useEffect, useEffectEvent, useState } from 'react';

import { Image } from 'expo-image';

import { deviceLanguage } from '@/locales/i18n';
import { useMyAccount, useMyProfile } from '@/modules/account';
import { pictureUrls, useItems } from '@/modules/collection';
import { useFollowed } from '@/modules/social';
import { loadPreferences } from '@/platform/preferences/preferences';

import { SplashScreen } from './SplashScreen';

/** Shows the app once it knows who is signed in and how to show things. */
export function Startup({ children }: { children: ReactNode }) {
	const { status } = useMyAccount();
	const [hasPreferences, setHasPreferences] = useState(false);
	const [isOver, setIsOver] = useState(false);

	useEffect(() => {
		void loadPreferences(deviceLanguage).finally(() =>
			setHasPreferences(true)
		);
	}, []);
	usePrefetchPictures(isOver);

	if (isOver) return children;

	return (
		<SplashScreen
			isReady={hasPreferences && status !== 'loading'}
			onOver={() => setIsOver(true)}
		/>
	);
}

/** Gets the pictures of the first screens ahead, without waiting for them. */
function usePrefetchPictures(isOver: boolean) {
	const myPicture = useMyProfile()?.pictureUrl;
	const { data: items = [] } = useItems();
	const { data: followed = [] } = useFollowed();

	const prefetch = useEffectEvent(() => {
		const urls = [
			...items.map((item) => pictureUrls(item)[0]),
			myPicture,
			...followed.flatMap(({ pictureUrl, latestPictureUrls }) => [
				pictureUrl,
				...latestPictureUrls,
			]),
		].filter((url) => url != null);
		if (urls.length > 0) void Image.prefetch(urls);
	});

	useEffect(() => {
		if (isOver) prefetch();
	}, [isOver]);
}
