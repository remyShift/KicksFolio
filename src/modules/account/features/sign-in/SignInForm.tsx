import { type ComponentRef, useRef } from 'react';

import { useTranslation } from 'react-i18next';
import { Pressable, Text, type TextInput, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { MainButton } from '@/ui/buttons/MainButton';
import { PasswordField } from '@/ui/form/PasswordField';
import { TextField } from '@/ui/form/TextField';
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
			hasLegalLinks
		>
			<TextField
				{...field('email')}
				label={t('auth.form.email.label')}
				placeholder={t('auth.form.email.placeholder')}
				nextInputRef={passwordRef}
				keyboardType="email-address"
				autoComplete="email"
				testID="email"
			/>
			<PasswordField
				{...field('password')}
				ref={passwordRef}
				label={t('auth.form.password.label')}
				placeholder={t('auth.form.password.placeholder')}
				onSubmitEditing={submit}
			/>
			<MainButton
				content={t('auth.buttons.login')}
				onPress={submit}
				isDisabled={isSubmitting}
			/>
			<View className="gap-3 items-center">
				<Pressable onPress={onSignUp}>
					<Text className="text-ink font-open-sans text-center">
						{t('auth.links.dontHaveAccount')}{' '}
						<Text className="text-primary font-open-sans-bold">
							{t('auth.buttons.signUp')}
						</Text>
					</Text>
				</Pressable>
				<Pressable onPress={onForgotten}>
					<AppText variant="label-small" tone="primary">
						{t('auth.links.forgotPassword')}
					</AppText>
				</Pressable>
			</View>
		</AccountPage>
	);
}
