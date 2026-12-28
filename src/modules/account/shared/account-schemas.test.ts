import type { SizeUnit } from '@/kernel/shoe-size';

import { emailSchema, identitySchema, profileSchema } from './account-schemas';

const IDENTITY = {
	username: 'Ada_90',
	email: 'ada@example.com',
	password: 'Correct-horse-1',
	confirmPassword: 'Correct-horse-1',
};

const errorsOf = (changes: Partial<typeof IDENTITY>) =>
	identitySchema
		.safeParse({ ...IDENTITY, ...changes })
		.error?.issues.map(({ message }) => message.replace('auth.form.', ''));

describe('identitySchema', () => {
	it('drops the spaces that a keyboard adds', () => {
		expect(
			identitySchema.parse({
				...IDENTITY,
				username: 'Ada_90 ',
				email: ' ada@example.com ',
			})
		).toEqual(IDENTITY);
	});

	it('accepts a username of 3 to 12 letters, figures or underscores', () => {
		expect(errorsOf({ username: 'Ada' })).toBeUndefined();
		expect(errorsOf({ username: 'Ada_90_kicks' })).toBeUndefined();
		expect(errorsOf({ username: 'Ad' })).toEqual(['username.error.size']);
		expect(errorsOf({ username: 'Ada_90_kicks_' })).toEqual([
			'username.error.size',
		]);
		expect(errorsOf({ username: 'ada@' })).toEqual([
			'username.error.format',
		]);
	});

	it.each([
		['email.error.invalid', { email: 'ada@example' }],
		['confirmPassword.error.match', { confirmPassword: 'Other-horse-1' }],
	])('says %s', (message, changes) => {
		expect(errorsOf(changes)).toEqual([message]);
	});

	it.each([
		['size', 'Short-1'],
		['format', 'no-capital-1'],
		['format', 'No-figure'],
	])('says the %s of the password %s is wrong', (reason, password) => {
		expect(errorsOf({ password, confirmPassword: password })).toEqual([
			`password.error.${reason}`,
		]);
	});

	it('compares the passwords before the rest is filled', () => {
		expect(
			errorsOf({ username: '', email: '', confirmPassword: 'Other-1' })
		).toContain('confirmPassword.error.match');
	});
});

describe('profileSchema', () => {
	const check = (size: string, unit: SizeUnit = 'EU') => {
		const { data, error } = profileSchema(unit).safeParse({
			size,
			pictureUri: '',
		});
		return data?.size ?? error?.issues[0].message;
	};

	it('reads a size of the unit in use', () => {
		expect(check('42,5')).toBe(42.5);
		expect(check('9.5', 'US')).toBe(9.5);
	});

	it.each([
		['required', '', 'EU'],
		['eu', '9.5', 'EU'],
		['eu', 'abc', 'EU'],
		['us', '42', 'US'],
		['multiple', '42.3', 'EU'],
	] as const)('says %s for "%s" in %s', (reason, size, unit) => {
		expect(check(size, unit)).toBe(`auth.form.sneakerSize.error.${reason}`);
	});
});

it('refuses an email that is not one', () => {
	expect(emailSchema.safeParse({ email: 'ada' }).success).toBe(false);
});
