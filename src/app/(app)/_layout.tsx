import { Stack } from 'expo-router';

import SneakersModalWrapper from '@/components/screens/app/SneakersModalWrapper';
import { BugReportModal } from '@/components/ui/modals/BugReportModal';
import { ChangelogModal } from '@/components/ui/modals/ChangelogModal';
import { useChangelog } from '@/hooks/useChangelog';

export const unstable_settings = {
	anchor: '(tabs)',
};

export default function AppLayout() {
	const { currentChangelog, isAutoVisible, hideAutoChangelog, appVersion } =
		useChangelog();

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
			<BugReportModal />
			{currentChangelog && (
				<ChangelogModal
					visible={isAutoVisible}
					slides={currentChangelog.slides}
					onClose={hideAutoChangelog}
					version={appVersion}
				/>
			)}
		</>
	);
}
