import { memo } from 'react';

import { Image } from 'expo-image';

import { NoPicture } from './NoPicture';

type ListPictureProps = {
	url?: string | null;
	width: number;
	height: number;
};

/** The picture of a row, which a list reuses for another one. */
export const ListPicture = memo(function ListPicture({
	url,
	width,
	height,
}: ListPictureProps) {
	if (!url) return <NoPicture size={{ width, height }} />;

	return (
		<Image
			source={{ uri: url }}
			style={{ width, height, borderRadius: 8 }}
			contentFit="contain"
			cachePolicy="memory-disk"
			priority="low"
			placeholder={require('@/assets/images/placeholder-sneaker.png')}
			placeholderContentFit="cover"
			transition={100}
			recyclingKey={url}
			enableLiveTextInteraction={false}
		/>
	);
});
