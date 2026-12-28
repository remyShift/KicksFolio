import { View } from 'react-native';

import { AppText } from '../AppText';

interface SettingsCategoryProps {
	children: React.ReactNode;
	title: string;
}

export default function SettingsCategory({
	children,
	title,
}: SettingsCategoryProps) {
	return (
		<View className="gap-1">
			<AppText variant="label">{title}</AppText>
			<View className="justify-center items-center rounded-xl bg-background/100">
				{children}
			</View>
		</View>
	);
}
