import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Image } from 'expo-image';

import { countForm } from '@/locales/count-form';

import { AppText } from './AppText';
import { Card } from './Card';
import { NoPicture } from './photos/NoPicture';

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
	const { t, i18n } = useTranslation();

	return (
		<Card
			className="flex-1 gap-4 p-4 h-full"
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
							<NoPicture key={index} />
						);
					})}
				</View>
			))}

			<AppText variant="title" tone="primary">
				{t(
					`collection.stats.total.${countForm(total, i18n.language)}`,
					{ total }
				)}
			</AppText>
		</Card>
	);
}
