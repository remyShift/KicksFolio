import { useTranslation } from 'react-i18next';

import { MainButton } from '@/ui/buttons/MainButton';
import { TextField } from '@/ui/form/TextField';
import { useTextForm } from '@/ui/form/useTextForm';
import { toast } from '@/ui/toast';

import { emailSchema } from '../../shared/account-schemas';
import { AccountPage } from '../../shared/AccountPage';
import { useAccounts } from '../../shared/AccountProvider';
import { refusalMessage } from '../../shared/refusal-message';

type AskResetLinkFormProps = {
	onSent: () => void;
	onBack: () => void;
};

export function AskResetLinkForm({ onSent, onBack }: AskResetLinkFormProps) {
	const { t } = useTranslation();
	const accounts = useAccounts();
	const { field, error, isSubmitting, submitWith } = useTextForm(
		emailSchema,
		{ email: '' }
	);

	const submit = submitWith(async ({ email }) => {
		await accounts.sendResetLink(email);
		toast.success(
			t('auth.forgotPassword.success'),
			t('auth.forgotPassword.successDescription')
		);
		onSent();
	}, refusalMessage('auth.error.forgotPassword'));

	return (
		<AccountPage
			title={t('auth.titles.forgotPassword')}
			onBack={onBack}
			error={error}
			hasLegalLinks
		>
			<TextField
				{...field('email')}
				label={t('auth.form.email.label')}
				placeholder={t('auth.form.email.placeholder')}
				keyboardType="email-address"
				autoComplete="email"
				onSubmitEditing={submit}
				testID="email"
			/>
			<MainButton
				content={t('auth.buttons.forgotPassword')}
				onPress={submit}
				isDisabled={isSubmitting}
			/>
		</AccountPage>
	);
}
