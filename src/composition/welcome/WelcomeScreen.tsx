import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { MainButton } from '@/ui/buttons/MainButton';
import { PageTitle } from '@/ui/PageTitle';

import { type AuthPurpose, AuthSheet } from './AuthSheet';
import { SlideIn } from './SlideIn';
import WelcomeImageCarousel from './WelcomeImageCarousel';

export default function WelcomeScreen() {
	const { t } = useTranslation();
	const [purpose, setPurpose] = useState<AuthPurpose>('signup');
	const [isChoosing, setIsChoosing] = useState(false);

	const choose = (chosen: AuthPurpose) => {
		setPurpose(chosen);
		setIsChoosing(true);
	};

	return (
		<View className="flex-1 bg-background">
			<ScrollView
				contentContainerClassName="grow gap-12"
				alwaysBounceVertical={false}
				testID="welcome-scroll"
			>
				<SlideIn>
					<View className="items-center gap-8 mt-20">
						<PageTitle content={t('auth.titles.welcome')} />
						<AppText variant="title" className="text-center px-12">
							{t('auth.welcome.subtitle')}
						</AppText>
					</View>
				</SlideIn>

				<WelcomeImageCarousel />

				<View className="items-center pb-10 w-full px-8">
					<SlideIn delay={600}>
						<View className="gap-4 w-full">
							<MainButton
								content={t('auth.buttons.signUp')}
								onPress={() => choose('signup')}
								isWide
							/>

							<MainButton
								content={t('auth.buttons.login')}
								isOutlined
								onPress={() => choose('login')}
								isWide
							/>
						</View>
					</SlideIn>
				</View>
			</ScrollView>

			<AuthSheet
				purpose={purpose}
				isOpen={isChoosing}
				onClose={() => setIsChoosing(false)}
			/>
		</View>
	);
}
