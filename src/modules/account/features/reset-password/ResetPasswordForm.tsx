import { type ComponentRef, useRef } from 'react';

import { useTranslation } from 'react-i18next';
import type { TextInput } from 'react-native';

import { useLinkingURL } from 'expo-linking';

import MainButton from '@/components/ui/buttons/MainButton';
import FormPasswordInput from '@/components/ui/inputs/FormPasswordInput';
import useToast from '@/hooks/ui/useToast';
import { useTextForm } from '@/ui/form/useTextForm';

import { newPasswordSchema } from '../../shared/account-schemas';
import { AccountPage } from '../../shared/AccountPage';
import { useAccounts } from '../../shared/AccountProvider';
import { refusalMessage } from '../../shared/refusal-message';

const PROBLEMS = {
	expired: 'auth.error.resetLinkExpiredDescription',
	invalid: 'auth.error.resetLinkInvalidDescription',
} as const;

type ResetPasswordFormProps = {
	onChanged: () => void;
	onAskLink: () => void;
	onBack: () => void;
};

/** Opened by the link of the email. */
export function ResetPasswordForm({
	onChanged,
	onAskLink,
	onBack,
}: ResetPasswordFormProps) {
	const { t } = useTranslation();
	const accounts = useAccounts();
	const link = accounts.readResetLink(useLinkingURL() ?? '');
	const { showSuccessToast } = useToast();
	const confirmRef = useRef<ComponentRef<typeof TextInput>>(null);
	const { field, error, isSubmitting, submitWith } = useTextForm(
		newPasswordSchema,
		{ password: '', confirmPassword: '' }
	);

	if ('problem' in link) {
		return (
			<AccountPage
				title={t('auth.titles.resetPassword')}
				onBack={onBack}
				error={t(PROBLEMS[link.problem])}
			>
				<MainButton
					content={t('auth.buttons.askLink')}
					onPressAction={onAskLink}
					backgroundColor="bg-primary"
				/>
			</AccountPage>
		);
	}

	const submit = submitWith(async ({ password }) => {
		await accounts.resetPassword(link.key, password);
		showSuccessToast(
			t('auth.resetPassword.success'),
			t('auth.resetPassword.loginWithNewPassword')
		);
		onChanged();
	}, refusalMessage('auth.error.resetPassword'));

	return (
		<AccountPage
			title={t('auth.titles.resetPassword')}
			onBack={onBack}
			error={error}
		>
			<FormPasswordInput
				{...field('password')}
				label={t('auth.form.password.label')}
				description={t('auth.form.password.description')}
				placeholder={t('auth.form.password.placeholder')}
				nextInputRef={confirmRef}
			/>
			<FormPasswordInput
				{...field('confirmPassword')}
				ref={confirmRef}
				label={t('auth.form.confirmPassword.label')}
				placeholder={t('auth.form.password.placeholder')}
				onSubmitEditing={submit}
			/>
			<MainButton
				content={t('auth.buttons.resetPassword')}
				onPressAction={submit}
				isDisabled={isSubmitting}
				backgroundColor="bg-primary"
			/>
		</AccountPage>
	);
}
