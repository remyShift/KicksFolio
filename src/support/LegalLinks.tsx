import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Link } from 'expo-router';

import { AppText } from '@/ui/AppText';

const PAGES = 'https://remyshift.github.io/KicksFolio';

/** What someone accepts by having an account. */
export function LegalLinks() {
	const { t } = useTranslation();

	return (
		<View className="pb-16 bg-background">
			<View className="flex-row gap-1 justify-center items-center text-center flex-wrap w-3/4 mx-auto">
				<AppText variant="label-tiny">
					{t('auth.data-privacy.title')}
				</AppText>
				<Link href={`${PAGES}/terms-of-use`}>
					<AppText variant="label-tiny" tone="primary">
						{t('auth.data-privacy.termsOfUse')}
					</AppText>
				</Link>
				<AppText variant="label-tiny">
					{t('auth.data-privacy.and')}
				</AppText>
				<Link href={`${PAGES}/privacy-policy`}>
					<AppText variant="label-tiny" tone="primary">
						{t('auth.data-privacy.privacyPolicy')}
					</AppText>
				</Link>
			</View>
		</View>
	);
}
