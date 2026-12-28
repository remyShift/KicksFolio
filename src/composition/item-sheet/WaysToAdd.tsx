import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import MainButton from '@/components/ui/buttons/MainButton';

type WaysToAddProps = {
	onSku: () => void;
	onBarcode: () => void;
	onManually: () => void;
};

export function WaysToAdd({ onSku, onBarcode, onManually }: WaysToAddProps) {
	const { t } = useTranslation();
	const ways = [
		{ name: 'bySearch', onChoose: onSku },
		{ name: 'byBarcode', onChoose: onBarcode },
		{ name: 'manually', onChoose: onManually },
	] as const;

	return (
		<View className="flex-1 justify-center items-center gap-8">
			<Text className="font-actonia text-primary text-4xl text-center">
				{t('collection.modal.titles.add')}
			</Text>
			<Text className="font-open-sans-bold text-xl text-center text-gray-900">
				{t('collection.modal.descriptions.howProceed')}
			</Text>
			<View className="flex justify-center items-center gap-8">
				{ways.map(({ name, onChoose }) => (
					<View
						key={name}
						className="flex-col justify-center items-center gap-2 px-6"
					>
						<MainButton
							backgroundColor="bg-primary"
							onPressAction={onChoose}
							content={t(`collection.modal.buttons.${name}`)}
						/>
						<Text className="font-open-sans-bold text-sm text-center text-gray-900">
							{t(`collection.modal.descriptions.${name}`)}
						</Text>
					</View>
				))}
			</View>
		</View>
	);
}
