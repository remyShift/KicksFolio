import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AnimatedEntry } from '@/components/ui/animations/AnimatedEntry';
import MainButton from '@/components/ui/buttons/MainButton';
import PageTitle from '@/components/ui/text/PageTitle';

import { type AuthPurpose, AuthSheet } from './AuthSheet';
import WelcomeImageCarousel from './WelcomeImageCarousel';

export default function WelcomeScreen() {
	const { t } = useTranslation();
	const [purpose, setPurpose] = useState<AuthPurpose | null>(null);

	return (
		<View className="flex-1 bg-background gap-12">
			<AnimatedEntry delay={0}>
				<View className="items-center gap-8 mt-20">
					<PageTitle content={t('auth.titles.welcome')} />
					<Text className="text-gray-900 font-open-sans-bold text-lg text-center px-12">
						{t('auth.welcome.subtitle')}
					</Text>
				</View>
			</AnimatedEntry>

			<AnimatedEntry delay={300}>
				<WelcomeImageCarousel />
			</AnimatedEntry>

			<View className="flex-1 justify-end items-center pb-10 w-full px-8">
				<AnimatedEntry delay={600}>
					<View className="gap-4 w-full">
						<MainButton
							content={t('auth.buttons.signUp')}
							backgroundColor="bg-primary"
							onPressAction={() => setPurpose('signup')}
							width="full"
						/>

						<MainButton
							content={t('auth.buttons.login')}
							backgroundColor="bg-transparent"
							borderColor="primary"
							textColor="primary"
							onPressAction={() => setPurpose('login')}
							width="full"
						/>
					</View>
				</AnimatedEntry>
			</View>

			<AuthSheet purpose={purpose} onClose={() => setPurpose(null)} />
		</View>
	);
}
