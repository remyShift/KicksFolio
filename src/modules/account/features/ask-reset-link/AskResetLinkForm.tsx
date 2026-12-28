import { useTranslation } from 'react-i18next';

import MainButton from '@/components/ui/buttons/MainButton';
import FormTextInput from '@/components/ui/inputs/FormTextInput';
import useToast from '@/hooks/ui/useToast';
import { useTextForm } from '@/ui/form/useTextForm';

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
	const { showSuccessToast } = useToast();
	const { field, error, isSubmitting, submitWith } = useTextForm(
		emailSchema,
		{ email: '' }
	);

	const submit = submitWith(async ({ email }) => {
		await accounts.sendResetLink(email);
		showSuccessToast(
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
		>
			<FormTextInput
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
				onPressAction={submit}
				isDisabled={isSubmitting}
				backgroundColor="bg-primary"
			/>
		</AccountPage>
	);
}
