import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { Alert, Linking } from 'react-native';

import {
	type Preferences,
	setPreference,
	usePreferences,
} from '@/platform/preferences/preferences';
import SettingsCategory from '@/ui/settings/SettingsCategory';
import SettingsMenuItem from '@/ui/settings/SettingsMenuItem';
import Spacer from '@/ui/settings/Spacer';
import { toast } from '@/ui/toast';
import Toggle from '@/ui/Toggle';

import { BugReportForm } from '../bug-report/BugReportForm';
import { SUPPORT_EMAIL, writeToSupport } from '../support-email';

const PRIVACY_POLICY = 'https://remyshift.github.io/KicksFolio/';
const TERMS_OF_USE = 'https://remyshift.github.io/KicksFolio/terms-of-use';

type AppSettingsProps = {
	/** Nobody for a visitor. */
	username?: string;
};

export default function AppSettings({ username }: AppSettingsProps) {
	const { t, i18n } = useTranslation();
	const { language, sizeUnit, currency, theme } = usePreferences();
	const [isReportingBug, setIsReportingBug] = useState(false);

	const change =
		<N extends keyof Preferences>(name: N) =>
		async (value: Preferences[N]) => {
			await setPreference(name, value);
			const texts: string = `settings.${name}`;
			// Not `t`, which still speaks the language of before the change.
			toast.success(
				i18n.t(`${texts}.title`),
				i18n.t(`${texts}.description`, { unit: value })
			);
		};

	const contactSupport = () =>
		writeToSupport(
			username ? `${username} - contact` : 'Contact',
			t('settings.contactGreeting')
		).catch(() =>
			Alert.alert(
				t('settings.titles.contactSupport'),
				t('settings.mailError', { email: SUPPORT_EMAIL })
			)
		);

	return (
		<SettingsCategory title={t('settings.titles.app')}>
			<SettingsMenuItem
				icon="mail"
				label={t('settings.titles.contactSupport')}
				onPress={contactSupport}
				testID="contact-support"
			/>
			<Spacer />
			<SettingsMenuItem
				icon="bug"
				label={t('settings.titles.reportBug')}
				onPress={() => setIsReportingBug(true)}
				testID="report-bug"
			/>
			<Spacer />
			<SettingsMenuItem
				icon="language"
				label={t('settings.titles.language')}
				rightElement={
					<Toggle
						label={t('settings.titles.language')}
						leftValue="en"
						rightValue="fr"
						currentValue={language}
						onToggle={change('language')}
						testID="language-toggle"
					/>
				}
				testID="language"
			/>
			<Spacer />
			<SettingsMenuItem
				icon="theme"
				label={t('settings.titles.theme')}
				rightElement={
					<Toggle
						label={t('settings.titles.theme')}
						leftValue="light"
						rightValue="dark"
						choices={{
							light: {
								icon: 'light-theme',
								name: t('settings.theme.light'),
							},
							dark: {
								icon: 'dark-theme',
								name: t('settings.theme.dark'),
							},
						}}
						currentValue={theme}
						onToggle={change('theme')}
						testID="theme-toggle"
					/>
				}
				testID="theme"
			/>
			<Spacer />
			<SettingsMenuItem
				icon="size"
				label={t('settings.titles.sizeUnit')}
				rightElement={
					<Toggle
						label={t('settings.titles.sizeUnit')}
						leftValue="US"
						rightValue="EU"
						currentValue={sizeUnit}
						onToggle={change('sizeUnit')}
						testID="size-unit-toggle"
					/>
				}
				testID="size-unit"
			/>
			<Spacer />
			<SettingsMenuItem
				icon="currency"
				label={t('settings.titles.currency')}
				rightElement={
					<Toggle
						label={t('settings.titles.currency')}
						leftValue="USD"
						rightValue="EUR"
						currentValue={currency}
						onToggle={change('currency')}
						testID="currency-toggle"
						px={3}
					/>
				}
				testID="currency"
			/>
			<Spacer />
			<SettingsMenuItem
				icon="document"
				label={t('auth.data-privacy.privacyPolicy')}
				onPress={() => Linking.openURL(PRIVACY_POLICY)}
				testID="privacy-policy"
			/>
			<Spacer />
			<SettingsMenuItem
				icon="document"
				label={t('auth.data-privacy.termsOfUse')}
				onPress={() => Linking.openURL(TERMS_OF_USE)}
				testID="terms-of-use"
			/>

			{isReportingBug && (
				<BugReportForm onClose={() => setIsReportingBug(false)} />
			)}
		</SettingsCategory>
	);
}
