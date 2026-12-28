import { act, renderHook } from '@testing-library/react-native';

import { useAuthValidation } from '@/hooks/auth/useAuthValidation';
import { UserData } from '@/types/auth';

jest.unmock('@/hooks/auth/useAuthValidation');

jest.mock('@/tech/proxy/AuthValidatorProxy', () => ({
	authValidatorProxy: {
		checkUsernameExists: jest.fn(),
		checkEmailExists: jest.fn(),
	},
}));

jest.mock('react-i18next', () => ({
	useTranslation: () => ({
		t: (key: string) => {
			const translations: Record<string, string> = {
				'auth.form.username.error.exists': 'Username already exists',
				'auth.form.email.error.exists': 'Email already exists',
				'auth.form.email.error.notExists': 'Email not found',
			};
			return translations[key] || key;
		},
	}),
}));

describe('useAuthValidation', () => {
	let authValidatorProxy: any;

	beforeEach(async () => {
		jest.clearAllMocks();
		authValidatorProxy = jest.requireMock(
			'@/tech/proxy/AuthValidatorProxy'
		).authValidatorProxy;
	});

	describe('checkUsernameExists', () => {
		it('should return null for usernames shorter than 4 characters', async () => {
			const { result } = await renderHook(() => useAuthValidation());

			const validationResult = await act(async () => {
				return await result.current.checkUsernameExists('abc');
			});

			expect(validationResult).toBeNull();
			expect(
				authValidatorProxy.checkUsernameExists
			).not.toHaveBeenCalled();
		});

		it('should return username exists error when username exists', async () => {
			authValidatorProxy.checkUsernameExists.mockResolvedValue(true);

			const { result } = await renderHook(() => useAuthValidation());

			const validationResult = await act(async () => {
				return await result.current.checkUsernameExists('testuser');
			});

			expect(validationResult).toBe('Username already exists');
			expect(authValidatorProxy.checkUsernameExists).toHaveBeenCalledWith(
				'testuser'
			);
		});

		it('should return null when username is available', async () => {
			authValidatorProxy.checkUsernameExists.mockResolvedValue(false);

			const { result } = await renderHook(() => useAuthValidation());

			const validationResult = await act(async () => {
				return await result.current.checkUsernameExists('testuser');
			});

			expect(validationResult).toBeNull();
		});

		it('should handle errors gracefully', async () => {
			authValidatorProxy.checkUsernameExists.mockRejectedValue(
				new Error('Network error')
			);
			const consoleSpy = jest
				.spyOn(console, 'error')
				.mockImplementation(() => {});

			const { result } = await renderHook(() => useAuthValidation());

			const validationResult = await act(async () => {
				return await result.current.checkUsernameExists('testuser');
			});

			expect(validationResult).toBeNull();
			expect(consoleSpy).toHaveBeenCalledWith(
				'❌ AuthValidatorProxy.checkUsernameExists: Error occurred:',
				new Error('Network error')
			);

			consoleSpy.mockRestore();
		});
	});

	describe('checkEmailExists', () => {
		it('should return null for invalid email format', async () => {
			const { result } = await renderHook(() => useAuthValidation());

			const validationResult = await act(async () => {
				return await result.current.checkEmailExists('invalid-email');
			});

			expect(validationResult).toBeNull();
			expect(authValidatorProxy.checkEmailExists).not.toHaveBeenCalled();
		});

		it('should return email exists error when email exists', async () => {
			authValidatorProxy.checkEmailExists.mockResolvedValue(true);

			const { result } = await renderHook(() => useAuthValidation());

			const validationResult = await act(async () => {
				return await result.current.checkEmailExists(
					'test@example.com'
				);
			});

			expect(validationResult).toBe('Email already exists');
			expect(authValidatorProxy.checkEmailExists).toHaveBeenCalledWith(
				'test@example.com'
			);
		});

		it('should return null when email is available', async () => {
			authValidatorProxy.checkEmailExists.mockResolvedValue(false);

			const { result } = await renderHook(() => useAuthValidation());

			const validationResult = await act(async () => {
				return await result.current.checkEmailExists(
					'test@example.com'
				);
			});

			expect(validationResult).toBeNull();
		});
	});

	describe('checkEmailExistsForReset', () => {
		it('should return email not found error when email does not exist', async () => {
			authValidatorProxy.checkEmailExists.mockResolvedValue(false);

			const { result } = await renderHook(() => useAuthValidation());

			const validationResult = await act(async () => {
				return await result.current.checkEmailExistsForReset(
					'test@example.com'
				);
			});

			expect(validationResult).toBe('Email not found');
		});

		it('should return null when email exists', async () => {
			authValidatorProxy.checkEmailExists.mockResolvedValue(true);

			const { result } = await renderHook(() => useAuthValidation());

			const validationResult = await act(async () => {
				return await result.current.checkEmailExistsForReset(
					'test@example.com'
				);
			});

			expect(validationResult).toBeNull();
		});
	});

	describe('validateSignUpStep1Async', () => {
		it('should return valid result when username and email are available', async () => {
			authValidatorProxy.checkUsernameExists.mockResolvedValue(false);
			authValidatorProxy.checkEmailExists.mockResolvedValue(false);

			const { result } = await renderHook(() => useAuthValidation());

			const userData: UserData = {
				username: 'testuser',
				email: 'test@example.com',
				password: 'password123',
				sneaker_size: 42,
				confirmPassword: 'password123',
			};

			const validationResult = await act(async () => {
				return await result.current.validateSignUpStep1Async(userData);
			});

			expect(validationResult).toEqual({
				isValid: true,
				errorMsg: '',
			});
			expect(result.current.errorMsg).toBe('');
		});

		it('should return error when username exists', async () => {
			authValidatorProxy.checkUsernameExists.mockResolvedValue(true);

			const { result } = await renderHook(() => useAuthValidation());

			const userData: UserData = {
				username: 'testuser',
				email: 'test@example.com',
				password: 'password123',
				sneaker_size: 42,
				confirmPassword: 'password123',
			};

			const validationResult = await act(async () => {
				return await result.current.validateSignUpStep1Async(userData);
			});

			expect(validationResult).toEqual({
				isValid: false,
				errorMsg: 'Username already exists',
			});
			expect(result.current.errorMsg).toBe('Username already exists');
		});

		it('should return error when email exists', async () => {
			authValidatorProxy.checkUsernameExists.mockResolvedValue(false);
			authValidatorProxy.checkEmailExists.mockResolvedValue(true);

			const { result } = await renderHook(() => useAuthValidation());

			const userData: UserData = {
				username: 'testuser',
				email: 'test@example.com',
				password: 'password123',
				sneaker_size: 42,
				confirmPassword: 'password123',
			};

			const validationResult = await act(async () => {
				return await result.current.validateSignUpStep1Async(userData);
			});

			expect(validationResult).toEqual({
				isValid: false,
				errorMsg: 'Email already exists',
			});
			expect(result.current.errorMsg).toBe('Email already exists');
		});

		it('should handle validation errors gracefully', async () => {
			const consoleSpy = jest
				.spyOn(console, 'error')
				.mockImplementation(() => {});

			authValidatorProxy.checkUsernameExists.mockRejectedValue(
				new Error('Network error')
			);
			authValidatorProxy.checkEmailExists.mockRejectedValue(
				new Error('Network error')
			);

			const { result } = await renderHook(() => useAuthValidation());

			const userData: UserData = {
				username: 'testuser',
				email: 'test@example.com',
				password: 'password123',
				sneaker_size: 42,
				confirmPassword: 'password123',
			};

			const validationResult = await act(async () => {
				return await result.current.validateSignUpStep1Async(userData);
			});

			expect(validationResult).toEqual({
				isValid: true,
				errorMsg: '',
			});
			expect(result.current.errorMsg).toBe('');

			consoleSpy.mockRestore();
		});
	});

	describe('errorMsg state management', () => {
		it('should allow setting error message', async () => {
			const { result } = await renderHook(() => useAuthValidation());

			await act(() => {
				result.current.setErrorMsg('Test error');
			});

			expect(result.current.errorMsg).toBe('Test error');
		});
	});
});
