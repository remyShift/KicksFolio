import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AppText } from '@/ui/AppText';

const MAX_CONDITION = 10;

type ConditionBarProps = {
	/** From 1 to 10. */
	condition: number;
	isDeadstock: boolean;
};

export function ConditionBar({ condition, isDeadstock }: ConditionBarProps) {
	const { t } = useTranslation();

	return (
		<View className="flex-row w-full gap-4" testID="condition-bar">
			<View className="bg-surface flex-row justify-between p-1 px-2 rounded-l-md flex-1">
				<View className="flex-row w-full justify-between">
					<View className="flex-row w-full">
						{condition > 0 && (
							<View className="bg-primary w-3 h-full" />
						)}

						{Array.from({ length: condition }, (_, index) => (
							<View
								key={index}
								className="bg-primary w-[8.7%] h-full"
								style={{
									transform: [{ skewX: '-30deg' }],
									marginLeft: index === 0 ? -5 : undefined,
									marginRight:
										index === MAX_CONDITION - 1 ? 0 : 3,
								}}
							/>
						))}

						{condition === MAX_CONDITION && (
							<View
								className="bg-primary w-3 h-full"
								style={{ marginLeft: -5 }}
							/>
						)}
					</View>

					{condition < MAX_CONDITION - 1 && (
						<Text className="font-open-sans-bold text-sm text-ink-muted absolute right-1.5">
							{t('collection.details.wear')}
						</Text>
					)}
				</View>
			</View>

			<View className="bg-surface flex-row items-center justify-center p-1 px-3 rounded-r-md min-w-14">
				<AppText variant="label-small" className="text-center">
					{isDeadstock ? 'DS' : `${condition}/${MAX_CONDITION}`}
				</AppText>
			</View>
		</View>
	);
}
