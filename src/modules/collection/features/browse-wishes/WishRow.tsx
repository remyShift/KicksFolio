import { useTranslation } from 'react-i18next';
import { Alert, Text, TouchableOpacity, View } from 'react-native';

import { Icon } from '@/ui/Icon';
import { ListPicture } from '@/ui/photos/ListPicture';

import type { Wish } from '../../domain/wish';
import { SwipeableRow } from '../../shared/SwipeableRow';
import { useSetWished } from '../../shared/use-wishes';

type WishRowProps = {
	wish: Wish;
	onView: () => void;
};

export function WishRow({ wish: { reference }, onView }: WishRowProps) {
	const { t } = useTranslation();
	const { mutate } = useSetWished(reference.id);

	const confirmRemoval = () => {
		Alert.alert(
			t('alert.titles.deleteWishlist'),
			t('alert.descriptions.deleteWishlist'),
			[
				{ text: t('alert.choices.cancel'), style: 'cancel' },
				{
					text: t('alert.choices.delete'),
					style: 'destructive',
					onPress: () => mutate(false),
				},
			]
		);
	};

	return (
		<SwipeableRow
			actionCount={2}
			onPress={onView}
			renderActions={(closeRow) => (
				<View className="flex-row absolute top-0 left-0 right-0 bottom-0 justify-end items-center bg-surface-muted gap-1">
					<TouchableOpacity
						className="w-[80px] h-full items-center justify-center bg-danger"
						onPress={() => {
							closeRow();
							confirmRemoval();
						}}
						activeOpacity={0.7}
					>
						<Icon name="remove" tone="on-primary" />
						<Text className="text-on-primary text-xs font-medium">
							{t('collection.actions.delete')}
						</Text>
					</TouchableOpacity>

					<TouchableOpacity
						className="w-[80px] h-full items-center justify-center bg-info"
						onPress={() => {
							closeRow();
							onView();
						}}
						activeOpacity={0.7}
					>
						<Icon name="view" tone="on-primary" />
						<Text className="text-on-primary text-xs font-medium">
							{t('collection.actions.view')}
						</Text>
					</TouchableOpacity>
				</View>
			)}
		>
			<View className="bg-surface py-2 px-4 border border-line">
				<View
					className="flex-row justify-between items-center gap-3"
					pointerEvents="none"
				>
					<ListPicture
						url={reference.imageUrl}
						width={80}
						height={80}
					/>

					<View className="flex-1 mr-4">
						<Text className="text-base font-semibold text-ink mb-1">
							{reference.brand?.name ??
								t('ui.labels.unknownBrand')}{' '}
							- {reference.model}
						</Text>

						<Text className="text-xs text-ink-muted">
							{reference.gender &&
								t(`collection.gender.${reference.gender}`)}
						</Text>

						{reference.sku && (
							<Text className="text-xs text-ink-muted">
								SKU: {reference.sku}
							</Text>
						)}
					</View>
				</View>
			</View>
		</SwipeableRow>
	);
}
