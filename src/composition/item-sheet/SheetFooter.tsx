import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';

import { IconButton } from '@/ui/buttons/IconButton';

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
					<Ionicons name="arrow-back" size={24} color="black" />
				</IconButton>
				{onEdit && (
					<IconButton
						label={t('ui.buttons.edit')}
						onPress={onEdit}
						testID="edit-button"
					>
						<Feather name="edit" size={20} color="black" />
					</IconButton>
				)}
			</View>

			<IconButton
				label={t('ui.buttons.next')}
				onPress={onNext}
				hasBorder
				testID="next-sneaker-button"
			>
				<Ionicons name="arrow-forward" size={24} color="black" />
			</IconButton>
		</View>
	);
}
