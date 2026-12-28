import type { ReactNode } from 'react';

import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import BackButton from '@/components/ui/buttons/BackButton';
import ErrorMsg from '@/components/ui/text/ErrorMsg';
import PageTitle from '@/components/ui/text/PageTitle';

/** From the cursor to under the field, so that the keyboard hides none of it. */
const FIELD_MARGIN = 37;
/** The gap and the button that follow the last field, so that it can be pressed. */
const BUTTON_MARGIN = 84;

type AccountPageProps = {
	title: string;
	onBack: () => void;
	error: string | null;
	children: ReactNode;
};

/** The frame of the screens shown before anyone is signed in. */
export function AccountPage({
	title,
	onBack,
	error,
	children,
}: AccountPageProps) {
	return (
		<KeyboardAwareScrollView
			className="flex-1 bg-background"
			keyboardShouldPersistTaps="handled"
			contentContainerStyle={{ flexGrow: 1, padding: 8 }}
			bottomOffset={FIELD_MARGIN + BUTTON_MARGIN}
		>
			<View className="flex-1 p-4 gap-8 mt-12">
				<View className="gap-2">
					<View className="self-start">
						<BackButton
							onPressAction={onBack}
							backgroundColor="bg-transparent"
							border={false}
						/>
					</View>
					<PageTitle content={title} />
				</View>
				<View className="flex-1 justify-center items-center gap-8 w-full px-12">
					<ErrorMsg content={error} display />
					{children}
				</View>
			</View>
		</KeyboardAwareScrollView>
	);
}
