import type { ReactNode } from 'react';

import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { LegalLinks } from '@/support/LegalLinks';
import { BackButton } from '@/ui/buttons/BackButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { FIELD_MARGIN } from '@/ui/form/field-margin';
import { PageTitle } from '@/ui/PageTitle';

/** The gap and the button that follow the last field, so that it can be pressed. */
const BUTTON_MARGIN = 84;

type AccountPageProps = {
	title: string;
	onBack: () => void;
	error: string | null;
	/** For who is about to have an account. */
	hasLegalLinks?: boolean;
	children: ReactNode;
};

/** The frame of every form about the account. */
export function AccountPage({
	title,
	onBack,
	error,
	hasLegalLinks = false,
	children,
}: AccountPageProps) {
	return (
		<KeyboardAwareScrollView
			className="flex-1 bg-background"
			keyboardShouldPersistTaps="handled"
			contentContainerStyle={{ flexGrow: 1, padding: 8 }}
			testID="account-page"
			bottomOffset={FIELD_MARGIN + BUTTON_MARGIN}
		>
			<View className="grow p-4 gap-8 mt-12">
				<View className="gap-2">
					<View className="self-start">
						<BackButton
							onPress={onBack}
							isTransparent
							hasBorder={false}
						/>
					</View>
					<PageTitle content={title} />
				</View>
				<View className="grow justify-center items-center gap-8 w-full px-12">
					<ErrorMessage content={error} />
					{children}
				</View>
			</View>
			{hasLegalLinks && <LegalLinks />}
		</KeyboardAwareScrollView>
	);
}
