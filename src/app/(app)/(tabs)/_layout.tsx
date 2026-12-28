import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Tabs } from 'expo-router';

import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';

import { useSheet } from '@/composition/item-sheet/sheet';
import { TabAddButton } from '@/ui/buttons/TabAddButton';

export const unstable_settings = {
	anchor: '(home)',
};

export default function TabLayout() {
	const { t } = useTranslation();
	const openSheet = useSheet(({ open }) => open);
	const insets = useSafeAreaInsets();

	const handleAddPress = () => openSheet({ name: 'barcode' });

	return (
		<Tabs
			screenOptions={{
				headerShown: false,
				tabBarActiveTintColor: '#F27329',
				tabBarShowLabel: true,
				tabBarStyle: {
					height: 85,
					paddingTop: 5,
					paddingBottom: insets.bottom || 10,
					paddingHorizontal: 15,
				},
				sceneStyle: {
					backgroundColor: '#F8FAFC',
				},
			}}
		>
			<Tabs.Screen
				name="(home)"
				options={{
					title: t('navigation.navbar.home'),
					tabBarIcon: ({ color }) => (
						<Ionicons
							name="home-outline"
							size={25}
							color={color as string}
						/>
					),
				}}
			/>
			<Tabs.Screen
				name="search"
				options={{
					title: t('navigation.navbar.search'),
					tabBarIcon: ({ color }) => (
						<Feather
							name="search"
							size={25}
							color={color as string}
						/>
					),
				}}
			/>
			<Tabs.Screen
				name="add"
				options={{
					title: '',
					tabBarAccessibilityLabel: t('ui.buttons.add'),
					tabBarIcon: () => <TabAddButton onPress={handleAddPress} />,
				}}
				listeners={{
					tabPress: (e) => {
						e.preventDefault();
						handleAddPress();
					},
				}}
			/>
			<Tabs.Screen
				name="wishlist"
				options={{
					title: t('navigation.navbar.wishlist'),
					tabBarIcon: ({ color }) => (
						<Feather
							name="heart"
							size={25}
							color={color as string}
						/>
					),
				}}
			/>
			<Tabs.Screen
				name="profile"
				options={{
					title: t('navigation.navbar.profile'),
					tabBarIcon: ({ color }) => (
						<Feather
							name="user"
							size={25}
							color={color as string}
						/>
					),
				}}
			/>
		</Tabs>
	);
}
