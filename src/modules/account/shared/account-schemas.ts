import { z } from 'zod';

import { isInSizeRange, type SizeUnit } from '@/kernel/shoe-size';

const error = (field: string, reason: string) =>
	`auth.form.${field}.error.${reason}`;

const email = z
	.string()
	.trim()
	.pipe(z.email(error('email', 'invalid')));

const username = z
	.string()
	.trim()
	.min(3, error('username', 'size'))
	.max(12, error('username', 'size'))
	.regex(/^\w+$/, error('username', 'format'));

const newPassword = {
	password: z
		.string()
		.min(8, error('password', 'size'))
		.regex(/^(?=.*[A-Z])(?=.*\d)/, error('password', 'format')),
	confirmPassword: z.string(),
};

const isConfirmed = (values: { password: string; confirmPassword: string }) =>
	values.password === values.confirmPassword;

const NOT_CONFIRMED = {
	path: ['confirmPassword'],
	error: error('confirmPassword', 'match'),
};

export const signInSchema = z.object({
	email,
	password: z.string().min(1, error('password', 'required')),
});

export const emailSchema = z.object({ email });

export const newPasswordSchema = z
	.object(newPassword)
	.refine(isConfirmed, NOT_CONFIRMED);

export const identitySchema = z
	.object({ username, email, ...newPassword })
	.refine(isConfirmed, NOT_CONFIRMED);

export type Identity = z.output<typeof identitySchema>;

const size = (unit: SizeUnit) =>
	z
		.string()
		.min(1, error('sneakerSize', 'required'))
		.transform((text) => Number(text.replace(',', '.')))
		.refine(
			(size) => isInSizeRange(size, unit),
			error('sneakerSize', unit === 'EU' ? 'eu' : 'us')
		)
		.refine(
			(size) => (size * 2) % 1 === 0,
			error('sneakerSize', 'multiple')
		);

export const newProfileSchema = (unit: SizeUnit) =>
	z.object({ username, size: size(unit) });

export const profileChangesSchema = (unit: SizeUnit) =>
	z.object({ username, size: size(unit), pictureUri: z.string() });

export const socialMediaSchema = z.object({
	instagram: z
		.string()
		.trim()
		.max(30, 'settings.socialMedia.instagram.error.max')
		.regex(/^[\w.]*$/, 'settings.socialMedia.instagram.error.format'),
	isInstagramVisible: z.boolean(),
});

export const profileSchema = (unit: SizeUnit) =>
	z.object({
		size: size(unit),
		/** Empty without a picture. */
		pictureUri: z.string(),
	});
