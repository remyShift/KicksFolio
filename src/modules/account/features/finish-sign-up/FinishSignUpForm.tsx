import { type ComponentRef, useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';
import type { TextInput } from 'react-native';

import MainButton from '@/components/ui/buttons/MainButton';
import FormTextInput from '@/components/ui/inputs/FormTextInput';
import { usePreferences } from '@/platform/preferences/preferences';
import { useTextForm } from '@/ui/form/useTextForm';

import { AccountError } from '../../domain/accounts';
import { newProfileSchema } from '../../shared/account-schemas';
import { AccountPage } from '../../shared/AccountPage';
import { useAccountDependencies } from '../../shared/AccountProvider';
import { useRefreshMyAccount } from '../../shared/my-account';
import { refusalMessage } from '../../shared/refusal-message';

type FinishSignUpFormProps = {
	onFinished: () => void;
	/** Leaves the account as it is, to finish later. */
	onBack: () => void;
};

/** What Google and Apple do not say about someone. */
export function FinishSignUpForm({
	onFinished,
	onBack,
}: FinishSignUpFormProps) {
	const { t } = useTranslation();
	const { accountId, accounts, profiles } = useAccountDependencies();
	const refresh = useRefreshMyAccount();
	const [isCreated, setIsCreated] = useState(false);
	const sizeRef = useRef<ComponentRef<typeof TextInput>>(null);
	const sizeUnit = usePreferences((preferences) => preferences.sizeUnit);
	const { field, error, isSubmitting, submitWith } = useTextForm(
		newProfileSchema(sizeUnit),
		{ username: '', size: '' }
	);

	const submit = submitWith(async ({ username, size }) => {
		if (!accountId) return onBack();
		if (!isCreated) {
			if (await accounts.isUsernameTaken(username)) {
				throw new AccountError('usernameTaken');
			}
			await profiles.create(accountId, { username, size, sizeUnit });
			setIsCreated(true);
			onFinished();
		}
		// It opens the app. When it fails, sending the form again only does this.
		await refresh({ throwOnError: true });
	}, refusalMessage('auth.oauth.completion.errorDescription'));

	return (
		<AccountPage
			title={t('auth.oauth.completion.title')}
			onBack={onBack}
			error={error}
		>
			<FormTextInput
				{...field('username')}
				label={t('auth.form.username.label')}
				placeholder={t('auth.form.username.placeholder')}
				nextInputRef={sizeRef}
				autoComplete="username"
				maxLength={12}
				testID="username"
			/>
			<FormTextInput
				{...field('size')}
				ref={sizeRef}
				label={`${t('auth.form.sneakerSize.label')} (${sizeUnit})`}
				placeholder={sizeUnit === 'EU' ? '42' : '9.5'}
				keyboardType="numeric"
				onSubmitEditing={submit}
				testID="size"
			/>
			<MainButton
				content={t('auth.buttons.signUp')}
				onPressAction={submit}
				isDisabled={isSubmitting}
				backgroundColor="bg-primary"
			/>
		</AccountPage>
	);
}
