import { t } from 'i18next';
import { z } from 'zod';

export const createSocialMediaSchema = () => {
	return z.object({
		instagram_username: z
			.string()
			.max(30, t('settings.socialMedia.instagram.error.max'))
			.regex(
				/^[a-zA-Z0-9_.]+$/,
				t('settings.socialMedia.instagram.error.format')
			)
			.optional()
			.or(z.literal('')),
		social_media_visibility: z.boolean(),
	});
};

export type SocialMediaFormData = z.infer<
	ReturnType<typeof createSocialMediaSchema>
>;
