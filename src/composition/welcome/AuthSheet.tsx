import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { router } from 'expo-router';

import { ProviderButtons } from '@/modules/account';
import { BottomSheet } from '@/ui/BottomSheet';

import { announceArrival } from '../arrival';

const MARGIN_BELOW = 20;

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
	const { bottom } = useSafeAreaInsets();

	const continueWithEmail = () => {
		onClose();
		router.push(FORMS[purpose]);
	};

	return (
		<BottomSheet isOpen={isOpen} onClose={onClose}>
			<View
				className="px-2 pt-5"
				style={{ paddingBottom: bottom + MARGIN_BELOW }}
			>
				<Text className="text-2xl font-bold text-ink mb-8 text-center">
					{t(`auth.titles.${purpose}`)}
				</Text>

				<View className="mb-6">
					<ProviderButtons
						onChosen={onClose}
						onSignedIn={() => announceArrival('signedIn')}
					/>
				</View>

				<View className="flex-row items-center gap-4 mb-6">
					<View className="flex-1 h-px bg-fill-strong" />
					<Text className="text-ink-muted text-sm">
						{t('auth.oauth.orContinueWith')}
					</Text>
					<View className="flex-1 h-px bg-fill-strong" />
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
