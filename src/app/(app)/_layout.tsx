import { Stack } from 'expo-router';

import SneakersModalWrapper from '@/components/screens/app/SneakersModalWrapper';
import { ChangelogOnUpdate } from '@/support/changelog/ChangelogOnUpdate';

export const unstable_settings = {
	anchor: '(tabs)',
};

export default function AppLayout() {
	return (
		<>
			<Stack
				screenOptions={{
					headerShown: false,
				}}
			>
				<Stack.Screen name="(tabs)" />
				<Stack.Screen
					name="settings"
					options={{
						animationTypeForReplace: 'push',
					}}
				/>
				<Stack.Screen
					name="edit-profile"
					options={{
						animationTypeForReplace: 'push',
					}}
				/>
				<Stack.Screen
					name="social-media"
					options={{
						animationTypeForReplace: 'push',
					}}
				/>
			</Stack>
			<SneakersModalWrapper />
			<ChangelogOnUpdate />
		</>
	);
}
