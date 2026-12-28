import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { Image } from 'expo-image';

import OrangeShadow from '@/components/ui/cards/OrangeShadow';
import EmptySneakerImage from '@/components/ui/placeholders/EmptySneakerImage';

const ROWS = [
	[0, 1],
	[2, 3],
];

type CollectionCardProps = {
	/** The first four are shown. Null for an item without a picture. */
	pictureUrls: (string | null)[];
	total: number;
	onPress: () => void;
};

/** A glimpse of a collection. */
export function CollectionCard({
	pictureUrls,
	total,
	onPress,
}: CollectionCardProps) {
	const { t } = useTranslation();

	return (
		<View className="relative">
			<OrangeShadow />
			<Pressable
				className="flex-1 bg-white rounded-md gap-4 p-4 h-full"
				onPress={onPress}
				testID="collection-card"
			>
				{ROWS.map((row) => (
					<View
						key={row[0]}
						className="flex flex-row items-center gap-1 w-full"
					>
						{row.map((index) => {
							const url = pictureUrls[index];
							return url ? (
								<Image
									key={index}
									source={{ uri: url }}
									style={{
										width: '50%',
										height: 100,
										borderRadius: 3,
									}}
									contentFit="cover"
									contentPosition="center"
									cachePolicy="memory-disk"
									testID="sneaker-image"
								/>
							) : (
								<EmptySneakerImage key={index} />
							);
						})}
					</View>
				))}

				<Text className="text-primary font-open-sans-bold text-lg">
					{t('collection.stats.total', { total })}
				</Text>
			</Pressable>
		</View>
	);
}
