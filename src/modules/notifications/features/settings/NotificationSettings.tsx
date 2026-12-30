import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';

import {
	skipToken,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';

import { useMayPush } from '@/platform/push';
import { failureMessage } from '@/platform/unreachable';
import SettingsCategory from '@/ui/settings/SettingsCategory';
import SettingsMenuItem from '@/ui/settings/SettingsMenuItem';
import Spacer from '@/ui/settings/Spacer';
import { toast } from '@/ui/toast';
import Toggle from '@/ui/Toggle';

import type { NotificationSettings as Settings } from '../../domain/notifications';
import { useNotificationsDependencies } from '../../shared/NotificationsProvider';

const ITEMS = [
	{
		setting: 'newItems',
		icon: 'heart',
		text: 'following',
		label: 'settings.notifications.followingAdditions',
		testID: 'following-additions',
	},
	{
		setting: 'newFollowers',
		icon: 'people',
		text: 'newFollowers',
		label: 'settings.notifications.newFollowers',
		testID: 'new-followers',
	},
] as const;

/** What someone wants to be told, if their phone allows it. */
export function NotificationSettings() {
	const { t } = useTranslation();
	const isRefused = useMayPush() === false;
	const { settings, change } = useSettings({
		onChanged: ({ text, isOn }) =>
			toast.success(
				t(`settings.notifications.${text}Title`),
				t(
					`settings.notifications.${text}${isOn ? 'Enabled' : 'Disabled'}`
				)
			),
		onError: (error) =>
			toast.error(
				t('settings.notifications.error'),
				t(
					failureMessage(
						error,
						'settings.notifications.errorDescription'
					)
				)
			),
	});

	const askPermission = () =>
		toast.error(
			t('settings.notifications.permissionRequired'),
			t('settings.notifications.permissionDescription')
		);

	return (
		<SettingsCategory title={t('settings.titles.notifications')}>
			<SettingsMenuItem
				icon="notifications"
				label={`${t('settings.notifications.pushNotifications')} (${t(
					`settings.notifications.system${isRefused ? 'Disabled' : 'Enabled'}`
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
							label={t(label)}
							leftValue="OFF"
							rightValue="ON"
							currentValue={
								!isRefused && settings[setting] ? 'ON' : 'OFF'
							}
							onToggle={(value) =>
								isRefused
									? askPermission()
									: change({
											setting,
											text,
											isOn: value === 'ON',
										})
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
	onChanged: (change: Change) => void;
	onError: (error: Error) => void;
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
		onSuccess: (_, change) => {
			queryClient.setQueryData<Settings>(queryKey, (known = data) => ({
				...known,
				[change.setting]: change.isOn,
			}));
			onChanged(change);
		},
		onError,
	});

	const settings =
		isPending && variables
			? { ...data, [variables.setting]: variables.isOn }
			: data;
	return { settings, change: mutate };
}
