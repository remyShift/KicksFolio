import { useEffect } from 'react';

import { useTranslation } from 'react-i18next';

import MainButton from '@/components/ui/buttons/MainButton';
import FormImageInput from '@/components/ui/inputs/FormImageInput';
import FormTextInput from '@/components/ui/inputs/FormTextInput';
import { usePreferences } from '@/platform/preferences/preferences';
import { useTextForm } from '@/ui/form/useTextForm';

import { profileSchema } from '../../shared/account-schemas';
import { AccountPage } from '../../shared/AccountPage';
import { useAccounts } from '../../shared/AccountProvider';
import { refusalMessage } from '../../shared/refusal-message';
import { useSignUp } from './SignUpProvider';

type ProfileStepProps = {
	onSignedUp: (result: { isPictureSaved: boolean }) => Promise<void> | void;
	onBack: () => void;
};

export function ProfileStep({ onSignedUp, onBack }: ProfileStepProps) {
	const { t } = useTranslation();
	const accounts = useAccounts();
	const { identity, profileDraft, setProfileDraft } = useSignUp();
	const sizeUnit = usePreferences((preferences) => preferences.sizeUnit);
	const { control, getValues, field, error, isSubmitting, submitWith } =
		useTextForm(profileSchema(sizeUnit), profileDraft);

	// However the screen is left: its arrow, a swipe or the back button.
	useEffect(
		() => () => setProfileDraft(getValues()),
		[getValues, setProfileDraft]
	);

	const submit = submitWith(async ({ size, pictureUri }) => {
		if (!identity) return onBack();
		const { username, email, password } = identity;
		const result = await accounts.signUp({
			username,
			email,
			password,
			size,
			sizeUnit,
			pictureUri: pictureUri || null,
		});
		await onSignedUp(result);
	}, refusalMessage('auth.error.signUp'));

	return (
		<AccountPage
			title={t('auth.titles.signup')}
			onBack={onBack}
			error={error}
		>
			<FormImageInput
				name="pictureUri"
				control={control}
				label={t('auth.form.profilePicture.label')}
			/>
			<FormTextInput
				{...field('size')}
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
