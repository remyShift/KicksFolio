import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Tabs } from 'expo-router';

import { useSheet } from '@/composition/item-sheet/sheet';
import { TabAddButton } from '@/ui/buttons/TabAddButton';
import { Icon } from '@/ui/Icon';
import { useColors } from '@/ui/theme/use-colors';

export const unstable_settings = {
	anchor: '(home)',
};

const TAB_BAR_HEIGHT = 85;
const TAB_BAR_PADDING_TOP = 5;
/** What an icon and its name take. The buttons of Android leave less in the bar. */
const TAB_HEIGHT = 46;

export default function TabLayout() {
	const { t } = useTranslation();
	const openSheet = useSheet(({ open }) => open);
	const colors = useColors();
	const insets = useSafeAreaInsets();
	const paddingBottom = insets.bottom || 10;

	const handleAddPress = () => openSheet({ name: 'barcode' });

	return (
		<Tabs
			screenOptions={{
				headerShown: false,
				tabBarActiveTintColor: colors.primary,
				tabBarShowLabel: true,
				tabBarStyle: {
					height: Math.max(
						TAB_BAR_HEIGHT,
						TAB_BAR_PADDING_TOP + TAB_HEIGHT + paddingBottom
					),
					paddingTop: TAB_BAR_PADDING_TOP,
					paddingBottom,
					paddingHorizontal: 15,
				},
			}}
		>
			<Tabs.Screen
				name="(home)"
				options={{
					title: t('navigation.navbar.home'),
					tabBarIcon: ({ color }) => (
						<Icon name="home" size={25} color={color as string} />
					),
				}}
			/>
			<Tabs.Screen
				name="search"
				options={{
					title: t('navigation.navbar.search'),
					tabBarIcon: ({ color }) => (
						<Icon
							name="find-collectors"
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
					tabPress: (event) => {
						event.preventDefault();
						handleAddPress();
					},
				}}
			/>
			<Tabs.Screen
				name="wishlist"
				options={{
					title: t('navigation.navbar.wishlist'),
					tabBarIcon: ({ color }) => (
						<Icon name="wish" size={25} color={color as string} />
					),
				}}
			/>
			<Tabs.Screen
				name="profile"
				options={{
					title: t('navigation.navbar.profile'),
					tabBarIcon: ({ color }) => (
						<Icon
							name="collector"
							size={25}
							color={color as string}
						/>
					),
				}}
			/>
		</Tabs>
	);
}
