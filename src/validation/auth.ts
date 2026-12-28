import { t } from 'i18next';
import { z } from 'zod';

import { usePreferences } from '@/platform/preferences/preferences';

import { validateSneakerSize } from './utils';

export const createEditProfileSchema = () => {
	const currentUnit = usePreferences.getState().sizeUnit;

	return z.object({
		username: z
			.string()
			.min(3, t('auth.form.username.error.size'))
			.max(12, t('auth.form.username.error.size'))
			.regex(/^\w+$/, t('auth.form.username.error.format')),
		sneaker_size: z
			.string()
			.min(1, t('auth.form.sneakerSize.error.required'))
			.transform((val) => val.replace(',', '.'))
			.refine(
				validateSneakerSize,
				currentUnit === 'EU'
					? t('auth.form.sneakerSize.error.eu')
					: t('auth.form.sneakerSize.error.us')
			)
			.refine((val) => {
				const num = Number(val);
				return (num * 2) % 1 === 0;
			}, t('auth.form.sneakerSize.error.multiple')),
		profile_picture: z.string().optional(),
	});
};

export const createOAuthCompletionSchema = () => {
	const currentUnit = usePreferences.getState().sizeUnit;

	return z.object({
		username: z
			.string()
			.min(3, t('auth.form.username.error.size'))
			.max(12, t('auth.form.username.error.size'))
			.regex(/^\w+$/, t('auth.form.username.error.format')),
		sneaker_size: z
			.string()
			.min(1, t('auth.form.sneakerSize.error.required'))
			.transform((val) => val.replace(',', '.'))
			.refine(
				validateSneakerSize,
				currentUnit === 'EU'
					? t('auth.form.sneakerSize.error.eu')
					: t('auth.form.sneakerSize.error.us')
			)
			.refine((val) => {
				const num = Number(val);
				return (num * 2) % 1 === 0;
			}, t('auth.form.sneakerSize.error.multiple')),
		profile_picture: z.string().optional(),
	});
};

export type EditProfileFormData = z.infer<
	ReturnType<typeof createEditProfileSchema>
>;

export type OAuthCompletionFormData = z.infer<
	ReturnType<typeof createOAuthCompletionSchema>
>;
