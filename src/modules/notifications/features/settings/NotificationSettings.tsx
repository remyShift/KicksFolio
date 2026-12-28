import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';

import {
	skipToken,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';

import useToast from '@/hooks/ui/useToast';
import { useMayPush } from '@/platform/push';
import SettingsCategory from '@/ui/settings/SettingsCategory';
import SettingsMenuItem from '@/ui/settings/SettingsMenuItem';
import Spacer from '@/ui/settings/Spacer';
import Toggle from '@/ui/Toggle';

import type { NotificationSettings as Settings } from '../../domain/notifications';
import { useNotificationsDependencies } from '../../shared/NotificationsProvider';

const ITEMS = [
	{
		setting: 'newItems',
		icon: 'heart-outline',
		text: 'following',
		label: 'settings.notifications.followingAdditions',
		testID: 'following-additions',
	},
	{
		setting: 'newFollowers',
		icon: 'people-outline',
		text: 'newFollowers',
		label: 'settings.notifications.newFollowers',
		testID: 'new-followers',
	},
] as const;

/** What someone wants to be told, if their phone allows it. */
export function NotificationSettings() {
	const { t } = useTranslation();
	const { showSuccessToast, showErrorToast } = useToast();
	const mayPush = useMayPush();
	const { settings, change } = useSettings({
		onChanged: (text, isOn) =>
			showSuccessToast(
				t(`settings.notifications.${text}Title`),
				t(
					`settings.notifications.${text}${isOn ? 'Enabled' : 'Disabled'}`
				)
			),
		onError: () =>
			showErrorToast(
				t('settings.notifications.error'),
				t('settings.notifications.errorDescription')
			),
	});

	const askPermission = () =>
		showErrorToast(
			t('settings.notifications.permissionRequired'),
			t('settings.notifications.permissionDescription')
		);

	return (
		<SettingsCategory title={t('settings.titles.notifications')}>
			<SettingsMenuItem
				icon="notifications-outline"
				label={`${t('settings.notifications.pushNotifications')} (${t(
					`settings.notifications.system${mayPush ? 'Enabled' : 'Disabled'}`
				)})`}
				onPress={() => void Linking.openSettings()}
				testID="push-notifications"
			/>

			<Spacer />

			{ITEMS.map(({ setting, icon, text, label, testID }) => (
				<SettingsMenuItem
					key={setting}
					icon={icon}
					label={t(label)}
					rightElement={
						<Toggle
							leftValue="OFF"
							rightValue="ON"
							currentValue={settings[setting] ? 'ON' : 'OFF'}
							onToggle={(value) =>
								mayPush
									? change({
											setting,
											text,
											isOn: value === 'ON',
										})
									: askPermission()
							}
							testID={testID}
							px={3}
						/>
					}
					testID={testID}
				/>
			))}
		</SettingsCategory>
	);
}

type Change = {
	setting: keyof Settings;
	text: (typeof ITEMS)[number]['text'];
	isOn: boolean;
};

const ALL_ON: Settings = { newItems: true, newFollowers: true };

/** A change shows at once, and goes back if it is refused. */
function useSettings({
	onChanged,
	onError,
}: {
	onChanged: (text: Change['text'], isOn: boolean) => void;
	onError: () => void;
}) {
	const { accountId, notifications } = useNotificationsDependencies();
	const queryClient = useQueryClient();
	const queryKey = ['notification-settings', accountId];

	const { data = ALL_ON } = useQuery({
		queryKey,
		queryFn: accountId
			? () => notifications.settings(accountId)
			: skipToken,
	});

	const { mutate, variables, isPending } = useMutation({
		mutationFn: async ({ setting, isOn }: Change) => {
			if (!accountId) throw new Error('No account to notify');
			await notifications.changeSettings(accountId, { [setting]: isOn });
		},
		onSuccess: (_, { setting, isOn, text }) => {
			queryClient.setQueryData<Settings>(queryKey, (known = data) => ({
				...known,
				[setting]: isOn,
			}));
			onChanged(text, isOn);
		},
		onError,
	});

	const settings =
		isPending && variables
			? { ...data, [variables.setting]: variables.isOn }
			: data;
	return { settings, change: mutate };
}
