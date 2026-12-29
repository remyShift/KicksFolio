import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { MainButton } from '@/ui/buttons/MainButton';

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
		<ScrollView
			contentContainerClassName="grow justify-center items-center gap-8"
			alwaysBounceVertical={false}
			testID="ways-scroll"
		>
			<Text className="font-actonia text-primary text-4xl text-center">
				{t('collection.modal.titles.add')}
			</Text>
			<AppText variant="heading" className="text-center">
				{t('collection.modal.descriptions.howProceed')}
			</AppText>
			<View className="flex justify-center items-center gap-8">
				{ways.map(({ name, onChoose }) => (
					<View
						key={name}
						className="flex-col justify-center items-center gap-2 px-6"
					>
						<MainButton
							onPress={onChoose}
							content={t(`collection.modal.buttons.${name}`)}
						/>
						<AppText variant="label-small" className="text-center">
							{t(`collection.modal.descriptions.${name}`)}
						</AppText>
					</View>
				))}
			</View>
		</ScrollView>
	);
}
