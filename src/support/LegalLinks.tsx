import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { Link } from 'expo-router';

const PAGES = 'https://remyshift.github.io/KicksFolio';

/** What someone accepts by having an account. */
export function LegalLinks() {
	const { t } = useTranslation();

	return (
		<View className="pb-16 bg-background">
			<View className="flex-row gap-1 justify-center items-center text-center flex-wrap w-3/4 mx-auto">
				<Text className="font-open-sans-bold text-xs text-gray-900">
					{t('auth.data-privacy.title')}
				</Text>
				<Link href={`${PAGES}/terms-of-use`}>
					<Text className="text-primary font-open-sans-bold text-xs">
						{t('auth.data-privacy.termsOfUse')}
					</Text>
				</Link>
				<Text className="text-gray-900 font-open-sans-bold text-xs">
					{t('auth.data-privacy.and')}
				</Text>
				<Link href={`${PAGES}/privacy-policy`}>
					<Text className="text-primary font-open-sans-bold text-xs">
						{t('auth.data-privacy.privacyPolicy')}
					</Text>
				</Link>
			</View>
		</View>
	);
}
