import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { router } from 'expo-router';

import { ProviderButtons } from '@/modules/account';
import { BottomSheet } from '@/ui/BottomSheet';

import { announceArrival } from '../arrival';

const FORMS = { login: '/login', signup: '/sign-up' } as const;

export type AuthPurpose = keyof typeof FORMS;

type AuthSheetProps = {
	/** Kept once closed: the sheet shows it until it is gone. */
	purpose: AuthPurpose;
	isOpen: boolean;
	onClose: () => void;
};

/** Asks how to sign in or sign up: with Google, Apple or an email. */
export function AuthSheet({ purpose, isOpen, onClose }: AuthSheetProps) {
	const { t } = useTranslation();

	const continueWithEmail = () => {
		onClose();
		router.push(FORMS[purpose]);
	};

	return (
		<BottomSheet isOpen={isOpen} onClose={onClose} coverage={0.4}>
			<View className="px-2 py-5 flex-1">
				<Text className="text-2xl font-bold text-gray-900 mb-8 text-center">
					{t(`auth.titles.${purpose}`)}
				</Text>

				<View className="mb-6">
					<ProviderButtons
						onChosen={onClose}
						onSignedIn={() => announceArrival('signedIn')}
					/>
				</View>

				<View className="flex-row items-center gap-4 mb-6">
					<View className="flex-1 h-px bg-gray-300" />
					<Text className="text-gray-500 text-sm">
						{t('auth.oauth.orContinueWith')}
					</Text>
					<View className="flex-1 h-px bg-gray-300" />
				</View>

				<Pressable onPress={continueWithEmail}>
					<Text className="text-primary text-center font-open-sans-bold">
						{t('auth.buttons.continueWithEmail')}
					</Text>
				</Pressable>
			</View>
		</BottomSheet>
	);
}
