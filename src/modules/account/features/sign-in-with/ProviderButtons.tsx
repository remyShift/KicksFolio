import { useTranslation } from 'react-i18next';
import { Platform, Pressable, Text, View } from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { useMutation } from '@tanstack/react-query';

import useToast from '@/hooks/ui/useToast';

import type { Provider } from '../../domain/accounts';
import { useAccounts } from '../../shared/AccountProvider';
import { refusalMessage } from '../../shared/refusal-message';

const BUTTONS = {
	apple: {
		icon: 'logo-apple',
		iconColor: '#fff',
		className: 'bg-black border-black',
		textClassName: 'text-white',
	},
	google: {
		icon: 'logo-google',
		iconColor: '#4285F4',
		className: 'bg-white border-blue-500',
		textClassName: 'text-gray-900',
	},
} as const;

const PROVIDERS: Provider[] =
	Platform.OS === 'ios' ? ['apple', 'google'] : ['google'];

type ProviderButtonsProps = {
	/** Before the page of the provider opens over this one. */
	onChosen: () => void;
	onSignedIn: () => void;
};

export function ProviderButtons({
	onChosen,
	onSignedIn,
}: ProviderButtonsProps) {
	const { t } = useTranslation();
	const accounts = useAccounts();
	const { showErrorToast } = useToast();
	const { mutate, isPending } = useMutation({
		mutationFn: (provider: Provider) => accounts.signInWith(provider),
		onSuccess: (result) => {
			if (result === 'signedIn') onSignedIn();
		},
		onError: (error, provider) =>
			showErrorToast(
				t(`auth.oauth.${provider}.error`),
				t(
					refusalMessage(`auth.oauth.${provider}.errorDescription`)(
						error
					)
				)
			),
	});

	return (
		<View className="gap-4">
			{PROVIDERS.map((provider) => {
				const { icon, iconColor, className, textClassName } =
					BUTTONS[provider];
				return (
					<Pressable
						key={provider}
						accessibilityRole="button"
						disabled={isPending}
						onPress={() => {
							onChosen();
							mutate(provider);
						}}
						className={`w-full px-4 py-3 rounded-lg border flex-row items-center justify-center gap-3 active:opacity-80 ${className} ${isPending ? 'opacity-50' : ''}`}
					>
						<Ionicons name={icon} size={20} color={iconColor} />
						<Text
							className={`text-base font-open-sans-bold ${textClassName}`}
						>
							{t(`auth.oauth.${provider}.signIn`)}
						</Text>
					</Pressable>
				);
			})}
		</View>
	);
}
