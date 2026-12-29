import { useTranslation } from 'react-i18next';
import { Platform, Pressable, Text, View } from 'react-native';

import { useMutation } from '@tanstack/react-query';

import { Icon } from '@/ui/Icon';
import { toast } from '@/ui/toast';

import type { Provider } from '../../domain/accounts';
import { useAccounts } from '../../shared/AccountProvider';
import { refusalMessage } from '../../shared/refusal-message';

const BUTTONS = {
	apple: {
		iconTone: 'on-primary',
		className: 'bg-overlay border-overlay',
		textClassName: 'text-on-primary',
	},
	google: {
		iconTone: 'google',
		className: 'bg-surface border-info',
		textClassName: 'text-ink',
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
	const { mutate, isPending } = useMutation({
		mutationFn: (provider: Provider) => accounts.signInWith(provider),
		onSuccess: (result) => {
			if (result === 'signedIn') onSignedIn();
		},
		onError: (error, provider) =>
			toast.error(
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
				const { iconTone, className, textClassName } =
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
						<Icon name={provider} size={20} tone={iconTone} />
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
