import { type ComponentRef, useRef } from 'react';

import { useTranslation } from 'react-i18next';
import { Pressable, Text, type TextInput } from 'react-native';

import { MainButton } from '@/ui/buttons/MainButton';
import { PasswordField } from '@/ui/form/PasswordField';
import { TextField } from '@/ui/form/TextField';
import { useTextForm } from '@/ui/form/useTextForm';

import { AccountError } from '../../domain/accounts';
import { identitySchema } from '../../shared/account-schemas';
import { AccountPage } from '../../shared/AccountPage';
import { useAccounts } from '../../shared/AccountProvider';
import { refusalMessage } from '../../shared/refusal-message';
import { useSignUp } from './SignUpProvider';

type IdentityStepProps = {
	onNext: () => void;
	onSignIn: () => void;
	onBack: () => void;
};

export function IdentityStep({ onNext, onSignIn, onBack }: IdentityStepProps) {
	const { t } = useTranslation();
	const accounts = useAccounts();
	const { setIdentity } = useSignUp();
	const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
	const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
	const confirmRef = useRef<ComponentRef<typeof TextInput>>(null);
	const { field, error, isSubmitting, submitWith } = useTextForm(
		identitySchema,
		{ username: '', email: '', password: '', confirmPassword: '' }
	);

	const submit = submitWith(async (identity) => {
		if (await accounts.isUsernameTaken(identity.username)) {
			throw new AccountError('usernameTaken');
		}
		setIdentity(identity);
		onNext();
	}, refusalMessage('auth.error.signUp'));

	return (
		<AccountPage
			title={t('auth.titles.signup')}
			onBack={onBack}
			error={error}
			hasLegalLinks
		>
			<TextField
				{...field('username')}
				label={t('auth.form.username.label')}
				placeholder={t('auth.form.username.placeholder')}
				nextInputRef={emailRef}
				autoComplete="username"
				maxLength={12}
				testID="username"
			/>
			<TextField
				{...field('email')}
				ref={emailRef}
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
				description={t('auth.form.password.description')}
				placeholder={t('auth.form.password.placeholder')}
				nextInputRef={confirmRef}
			/>
			<PasswordField
				{...field('confirmPassword')}
				ref={confirmRef}
				label={t('auth.form.confirmPassword.label')}
				placeholder={t('auth.form.password.placeholder')}
				onSubmitEditing={submit}
			/>
			<MainButton
				content={t('auth.buttons.nextStep')}
				onPress={submit}
				isDisabled={isSubmitting}
			/>
			<Pressable onPress={onSignIn}>
				<Text className="text-ink font-open-sans text-center">
					{t('auth.links.alreadyHaveAccount')}{' '}
					<Text className="text-primary font-open-sans-bold">
						{t('auth.buttons.login')}
					</Text>
				</Text>
			</Pressable>
		</AccountPage>
	);
}
