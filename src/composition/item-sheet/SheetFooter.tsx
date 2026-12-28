import { View } from 'react-native';

import BackButton from '@/components/ui/buttons/BackButton';
import EditButton from '@/components/ui/buttons/EditButton';
import NextSneakerButton from '@/components/ui/buttons/NextSneakerButton';

type SheetFooterProps = {
	onPrevious: () => void;
	onNext: () => void;
	/** Only for what is mine. */
	onEdit?: () => void;
};

export function SheetFooter({ onPrevious, onNext, onEdit }: SheetFooterProps) {
	return (
		<View className="flex-row justify-between w-full pb-6">
			<View className="flex flex-row gap-3">
				<BackButton onPressAction={onPrevious} />
				{onEdit && (
					<EditButton onPressAction={onEdit} testID="edit-button" />
				)}
			</View>

			<NextSneakerButton onPressAction={onNext} />
		</View>
	);
}
