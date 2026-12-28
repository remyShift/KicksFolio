import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { AddPhotoSlide } from './AddPhotoSlide';
import { PageDot } from './PageDot';
import { PhotoSlide } from './PhotoSlide';
import { useAskPictures } from './use-ask-pictures';
import { usePages } from './use-pages';

/** `alt` says what it shows. */
type Photo = { uri: string; alt?: string };

type PhotoCarouselProps = {
	photos: Photo[];
	height: number;
	/** Without it, the photos are only shown. */
	edition?: { max: number; onChange: (photos: Photo[]) => void };
};

export function PhotoCarousel({ photos, height, edition }: PhotoCarouselProps) {
	const { t } = useTranslation();
	const askPictures = useAskPictures();
	const { width, setWidth, page, goTo, scrollX, scrollRef, onScroll } =
		usePages();

	const missing = edition ? edition.max - photos.length : 0;
	const pageCount = photos.length + (missing > 0 ? 1 : 0);

	const add = () =>
		askPictures({
			title: t('collection.photos.add'),
			description: t('collection.photos.advice'),
			max: missing,
			onPicked: (uris) =>
				edition?.onChange([...photos, ...uris.map((uri) => ({ uri }))]),
		});

	const replace = (replaced: number) =>
		askPictures({
			title: t('collection.photos.replace'),
			description: t('collection.photos.advice'),
			onPicked: ([uri]) =>
				edition?.onChange(
					photos.map((photo, index) =>
						index === replaced ? { uri } : photo
					)
				),
		});

	const remove = (removed: number) => {
		edition?.onChange(photos.filter((_, index) => index !== removed));
		if (removed > 0) goTo(removed - 1);
	};

	if (pageCount === 0) {
		return (
			<View
				style={{ height }}
				className="bg-gray-200 rounded-md flex items-center justify-center"
			>
				<MaterialIcons name="image" size={48} color="gray" />
				<Text className="text-gray-500 mt-2">
					{t('ui.labels.noPicture')}
				</Text>
			</View>
		);
	}

	return (
		<View
			style={{ height }}
			className="relative w-full"
			onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
		>
			<Animated.ScrollView
				ref={scrollRef}
				horizontal
				pagingEnabled
				showsHorizontalScrollIndicator={false}
				onScroll={onScroll}
				scrollEventThrottle={16}
			>
				{photos.map(({ uri, alt }, index) => (
					<PhotoSlide
						key={`${uri}-${index}`}
						uri={uri}
						label={[
							alt,
							t('collection.photos.position', {
								position: index + 1,
								total: photos.length,
							}),
						]
							.filter(Boolean)
							.join(', ')}
						width={width}
						edition={
							edition && {
								onReplace: () => replace(index),
								onRemove: () => remove(index),
							}
						}
					/>
				))}
				{missing > 0 && <AddPhotoSlide width={width} onPress={add} />}
			</Animated.ScrollView>

			{pageCount > 1 && (
				<View className="absolute bottom-2 left-0 right-0 flex-row justify-center gap-1">
					{Array.from({ length: pageCount }, (_, index) => (
						<PageDot
							key={index}
							index={index}
							scrollX={scrollX}
							pageWidth={width}
						/>
					))}
				</View>
			)}

			{edition && photos.length > 0 && (
				<View className="absolute top-2 right-2 bg-black/50 rounded-full px-2 py-1">
					<Text className="text-white text-xs font-open-sans">
						{Math.min(page + 1, photos.length)}/{edition.max}
					</Text>
				</View>
			)}
		</View>
	);
}
