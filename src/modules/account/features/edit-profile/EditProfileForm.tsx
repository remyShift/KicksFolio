import { type ComponentRef, useRef } from 'react';

import { useTranslation } from 'react-i18next';
import type { TextInput } from 'react-native';

import MainButton from '@/components/ui/buttons/MainButton';
import FormImageInput from '@/components/ui/inputs/FormImageInput';
import FormTextInput from '@/components/ui/inputs/FormTextInput';
import useToast from '@/hooks/ui/useToast';
import { convertAnySize } from '@/kernel/shoe-size';
import { usePreferences } from '@/platform/preferences/preferences';
import { useTextForm } from '@/ui/form/useTextForm';

import { AccountError } from '../../domain/accounts';
import type { Profile } from '../../domain/profiles';
import { profileChangesSchema } from '../../shared/account-schemas';
import { AccountPage } from '../../shared/AccountPage';
import { useAccounts } from '../../shared/AccountProvider';
import { useChangeProfile, useMyAccount } from '../../shared/my-account';
import { refusalMessage } from '../../shared/refusal-message';

type EditProfileFormProps = { onSaved: () => void; onBack: () => void };

export function EditProfileForm(props: EditProfileFormProps) {
	const account = useMyAccount();

	return account.status === 'signedIn' ? (
		<EditForm profile={account.profile} {...props} />
	) : null;
}

function EditForm({
	profile,
	onSaved,
	onBack,
}: EditProfileFormProps & { profile: Profile }) {
	const { t } = useTranslation();
	const accounts = useAccounts();
	const changeProfile = useChangeProfile();
	const { showSuccessToast } = useToast();
	const sizeRef = useRef<ComponentRef<typeof TextInput>>(null);
	const sizeUnit = usePreferences((preferences) => preferences.sizeUnit);
	// Empty when the size has no equivalent in the unit on display.
	const shownSize = convertAnySize(profile.size, profile.sizeUnit, sizeUnit);
	const { control, field, error, isSubmitting, submitWith } = useTextForm(
		profileChangesSchema(sizeUnit),
		{
			username: profile.username,
			size: `${shownSize ?? ''}`,
			pictureUri: profile.pictureUrl ?? '',
		}
	);

	const submit = submitWith(async ({ username, size, pictureUri }) => {
		const isRenamed =
			username.toLowerCase() !== profile.username.toLowerCase();
		if (isRenamed && (await accounts.isUsernameTaken(username))) {
			throw new AccountError('usernameTaken');
		}
		await changeProfile({
			username,
			// A size that was only shown in the other unit stays as it is.
			...(size !== shownSize && { size, sizeUnit }),
			...(pictureUri !== (profile.pictureUrl ?? '') && { pictureUri }),
		});
		showSuccessToast(
			t('settings.editProfile.profileUpdated'),
			t('settings.editProfile.profileUpdatedDescription')
		);
		onSaved();
	}, refusalMessage('settings.editProfile.profileUpdateFailedDescription'));

	return (
		<AccountPage
			title={t('settings.titles.editProfile')}
			onBack={onBack}
			error={error}
		>
			<FormImageInput name="pictureUri" control={control} />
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
				content={t('settings.buttons.save')}
				onPressAction={submit}
				isDisabled={isSubmitting}
				backgroundColor="bg-primary"
			/>
		</AccountPage>
	);
}
