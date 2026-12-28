import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

type ConditionBarProps = {
	/** From 1 to 10. */
	condition: number;
	isDeadstock: boolean;
};

export function ConditionBar({ condition, isDeadstock }: ConditionBarProps) {
	const { t } = useTranslation();

	return (
		<View className="flex-row w-screen gap-4">
			<View className="bg-white flex-row justify-between p-1 px-2 rounded-l-md w-3/4">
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
									marginRight: index === 9 ? 0 : 3,
								}}
							/>
						))}

						{condition === 10 && (
							<View
								className="bg-primary w-3 h-full"
								style={{ marginLeft: -5 }}
							/>
						)}
					</View>

					{condition < 9 && (
						<Text className="font-open-sans-bold text-sm text-gray-300 relative right-11">
							{t('collection.details.wear')}
						</Text>
					)}
				</View>
			</View>

			<View className="bg-white flex-row items-center justify-center p-1 px-3 rounded-r-md min-w-14">
				<Text className="font-open-sans-bold text-sm text-center text-gray-900">
					{isDeadstock ? 'DS' : `${condition}/10`}
				</Text>
			</View>
		</View>
	);
}
