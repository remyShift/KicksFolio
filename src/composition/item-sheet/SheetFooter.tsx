import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '@/ui/buttons/IconButton';
import { Icon } from '@/ui/Icon';

type SheetFooterProps = {
	onPrevious: () => void;
	onNext: () => void;
	/** Only for what is mine. */
	onEdit?: () => void;
};

export function SheetFooter({ onPrevious, onNext, onEdit }: SheetFooterProps) {
	const { t } = useTranslation();

	return (
		<View className="flex-row justify-between w-full pb-6">
			<View className="flex flex-row gap-3">
				<IconButton
					label={t('ui.buttons.previous')}
					onPress={onPrevious}
					hasBorder
					testID="back-button"
				>
					<Icon name="back" />
				</IconButton>
				{onEdit && (
					<IconButton
						label={t('ui.buttons.edit')}
						onPress={onEdit}
						testID="edit-button"
					>
						<Icon name="edit-item" size={20} />
					</IconButton>
				)}
			</View>

			<IconButton
				label={t('ui.buttons.next')}
				onPress={onNext}
				hasBorder
				testID="next-sneaker-button"
			>
				<Icon name="next" />
			</IconButton>
		</View>
	);
}
