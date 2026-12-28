import { type ComponentRef, useRef } from 'react';

import { useTranslation } from 'react-i18next';
import { Pressable, Text, TextInput, View } from 'react-native';

import MainButton from '@/components/ui/buttons/MainButton';
import FormPasswordInput from '@/components/ui/inputs/FormPasswordInput';
import FormTextInput from '@/components/ui/inputs/FormTextInput';
import { useTextForm } from '@/ui/form/useTextForm';

import { signInSchema } from '../../shared/account-schemas';
import { AccountPage } from '../../shared/AccountPage';
import { useAccounts } from '../../shared/AccountProvider';
import { refusalMessage } from '../../shared/refusal-message';

type SignInFormProps = {
	onSignedIn: () => void;
	onSignUp: () => void;
	onForgotten: () => void;
	onBack: () => void;
};

export function SignInForm({
	onSignedIn,
	onSignUp,
	onForgotten,
	onBack,
}: SignInFormProps) {
	const { t } = useTranslation();
	const accounts = useAccounts();
	const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
	const { field, error, isSubmitting, submitWith } = useTextForm(
		signInSchema,
		{ email: '', password: '' }
	);

	const submit = submitWith(async ({ email, password }) => {
		await accounts.signIn(email, password);
		onSignedIn();
	}, refusalMessage('auth.error.login'));

	return (
		<AccountPage
			title={t('auth.titles.login')}
			onBack={onBack}
			error={error}
		>
			<FormTextInput
				{...field('email')}
				label={t('auth.form.email.label')}
				placeholder={t('auth.form.email.placeholder')}
				nextInputRef={passwordRef}
				keyboardType="email-address"
				autoComplete="email"
				testID="email"
			/>
			<FormPasswordInput
				{...field('password')}
				ref={passwordRef}
				label={t('auth.form.password.label')}
				placeholder={t('auth.form.password.placeholder')}
				onSubmitEditing={submit}
			/>
			<MainButton
				content={t('auth.buttons.login')}
				onPressAction={submit}
				isDisabled={isSubmitting}
				backgroundColor="bg-primary"
			/>
			<View className="gap-3 items-center">
				<Pressable onPress={onSignUp}>
					<Text className="text-gray-900 font-open-sans text-center">
						{t('auth.links.dontHaveAccount')}{' '}
						<Text className="text-primary font-open-sans-bold">
							{t('auth.buttons.signUp')}
						</Text>
					</Text>
				</Pressable>
				<Pressable onPress={onForgotten}>
					<Text className="text-primary font-open-sans-bold text-sm">
						{t('auth.links.forgotPassword')}
					</Text>
				</Pressable>
			</View>
		</AccountPage>
	);
}
