import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Switch, Text, View } from 'react-native';

import { MainButton } from '@/ui/buttons/MainButton';
import { TextField } from '@/ui/form/TextField';
import { useTextForm } from '@/ui/form/useTextForm';
import { toast } from '@/ui/toast';

import type { Profile } from '../../domain/profiles';
import { socialMediaSchema } from '../../shared/account-schemas';
import { AccountPage } from '../../shared/AccountPage';
import { useChangeProfile, useMyAccount } from '../../shared/my-account';
import { refusalMessage } from '../../shared/refusal-message';

type SocialMediaFormProps = { onSaved: () => void; onBack: () => void };

export function SocialMediaForm(props: SocialMediaFormProps) {
	const account = useMyAccount();

	return account.status === 'signedIn' ? (
		<EditForm profile={account.profile} {...props} />
	) : null;
}

function EditForm({
	profile,
	onSaved,
	onBack,
}: SocialMediaFormProps & { profile: Profile }) {
	const { t } = useTranslation();
	const changeProfile = useChangeProfile();
	const { control, field, error, isSubmitting, submitWith } = useTextForm(
		socialMediaSchema,
		{
			instagram: profile.instagram ?? '',
			isInstagramVisible: profile.isInstagramVisible,
		}
	);

	const submit = submitWith(async ({ instagram, isInstagramVisible }) => {
		await changeProfile({
			instagram: instagram || null,
			isInstagramVisible,
		});
		toast.success(
			t('settings.socialMedia.updated'),
			t('settings.socialMedia.updatedDescription')
		);
		onSaved();
	}, refusalMessage('settings.socialMedia.updateFailedDescription'));

	return (
		<AccountPage
			title={t('settings.titles.socialMedia')}
			onBack={onBack}
			error={error}
		>
			<TextField
				{...field('instagram')}
				label={t('settings.socialMedia.instagram.label')}
				placeholder={t('settings.socialMedia.instagramPlaceholder')}
				maxLength={30}
				onSubmitEditing={submit}
				testID="instagram-username"
			/>
			<View className="gap-4">
				<View className="flex-row items-center justify-between gap-4">
					<Text className="font-open-sans text-base text-gray-900">
						{t('settings.socialMedia.visibility')}
					</Text>
					<Controller
						name="isInstagramVisible"
						control={control}
						render={({ field: { value, onChange } }) => (
							<Switch
								value={value}
								onValueChange={onChange}
								trackColor={{
									false: '#767577',
									true: '#F27329',
								}}
								thumbColor={value ? '#ffffff' : '#f4f3f4'}
								testID="social-media-visibility"
							/>
						)}
					/>
				</View>
				<Text className="font-open-sans text-xs text-gray-900">
					{t('settings.socialMedia.visibilityDescription')}
				</Text>
			</View>
			<MainButton
				content={t('settings.buttons.save')}
				onPress={submit}
				isDisabled={isSubmitting}
			/>
		</AccountPage>
	);
}
