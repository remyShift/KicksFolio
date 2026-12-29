import { useTranslation } from 'react-i18next';
import { Text, TouchableOpacity, View } from 'react-native';

import { formatSize } from '@/kernel/shoe-size';
import { usePreferences } from '@/platform/preferences/preferences';
import { useFormatPrice } from '@/platform/preferences/price';
import { Icon } from '@/ui/Icon';
import { ListPicture } from '@/ui/photos/ListPicture';

import { type Item, pictureUrls } from '../../domain/item';
import { SwipeableRow } from '../../shared/SwipeableRow';

type ItemRowProps = {
	item: Item;
	onOpen: () => void;
	/** Without it, the row has no delete button. */
	onRemove?: () => void;
};

export function ItemRow({ item, onOpen, onRemove }: ItemRowProps) {
	const { t } = useTranslation();
	const currentUnit = usePreferences(({ sizeUnit }) => sizeUnit);
	const formatPrice = useFormatPrice();
	const { reference, size } = item.details;

	const facts = [
		reference.brand?.name ?? t('ui.labels.unknownBrand'),
		formatSize(size[currentUnit], currentUnit),
		item.estimatedValue && formatPrice(item.estimatedValue),
	].filter(Boolean);

	return (
		<SwipeableRow
			actionCount={onRemove ? 2 : 1}
			onPress={onOpen}
			renderActions={(closeRow) => (
				<View className="flex-row absolute top-0 left-0 right-0 bottom-0 justify-end items-center bg-surface-muted gap-1">
					{onRemove && (
						<TouchableOpacity
							className="w-[80px] h-full items-center justify-center bg-danger"
							onPress={() => {
								closeRow();
								onRemove();
							}}
							activeOpacity={0.7}
						>
							<Icon name="remove" tone="on-primary" />
							<Text className="text-on-primary text-xs font-medium">
								{t('collection.actions.delete')}
							</Text>
						</TouchableOpacity>
					)}

					<TouchableOpacity
						className="w-[80px] h-full items-center justify-center bg-info"
						onPress={() => {
							closeRow();
							onOpen();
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
						url={pictureUrls(item)[0]}
						width={80}
						height={80}
					/>

					<View className="flex-1">
						<Text
							className="text-lg font-semibold text-ink"
							numberOfLines={1}
							ellipsizeMode="tail"
						>
							{reference.model}
						</Text>
						<Text className="text-sm text-ink-soft mt-1">
							{facts.join(' - ')}
						</Text>
						<Text className="text-sm text-ink-muted">
							{t('collection.fields.condition')} :{' '}
							{item.condition ? `${item.condition}/10` : 'N/A'}
						</Text>
					</View>
				</View>
			</View>
		</SwipeableRow>
	);
}
