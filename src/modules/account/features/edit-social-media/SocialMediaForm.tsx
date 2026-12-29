import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Switch, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { MainButton } from '@/ui/buttons/MainButton';
import { TextField } from '@/ui/form/TextField';
import { useTextForm } from '@/ui/form/useTextForm';
import { useColors } from '@/ui/theme/use-colors';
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
	const colors = useColors();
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
					<AppText variant="body">
						{t('settings.socialMedia.visibility')}
					</AppText>
					<Controller
						name="isInstagramVisible"
						control={control}
						render={({ field: { value, onChange } }) => (
							<Switch
								value={value}
								onValueChange={onChange}
								trackColor={{
									false: colors['ink-muted'],
									true: colors.primary,
								}}
								thumbColor={colors['on-primary']}
								testID="social-media-visibility"
							/>
						)}
					/>
				</View>
				<AppText variant="caption">
					{t('settings.socialMedia.visibilityDescription')}
				</AppText>
			</View>
			<MainButton
				content={t('settings.buttons.save')}
				onPress={submit}
				isDisabled={isSubmitting}
			/>
		</AccountPage>
	);
}
