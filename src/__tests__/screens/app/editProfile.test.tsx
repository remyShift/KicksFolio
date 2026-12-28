import { fireEvent, render, screen } from '@testing-library/react-native';

import { fillAndBlurInput } from '@/__tests__/setup';
import EditProfileForm from '@/components/screens/app/settings/accountSettings/EditProfileForm';

import {
	mockUseAuth,
	mockUser,
	mockUseValidation,
	resetMocks,
} from '../../setup/auth';

jest.mock('@/hooks/auth/useAuth', () => ({
	useAuth: () => mockUseAuth,
}));

describe('Edit Profile Form', () => {
	beforeEach(async () => {
		jest.clearAllMocks();
		resetMocks();

		mockUseAuth.updateUser.mockResolvedValue({
			user: mockUser,
		});
		mockUseValidation.checkUsernameExists.mockResolvedValue(null);

		await render(<EditProfileForm />);
	});

	it('should render the edit profile form with user data', () => {
		const userNameInput = screen.getByLabelText('Username*');
		const sizeInput = screen.getByLabelText('Sneaker Size*');
		const pageTitle = screen.getByTestId('page-title');
		const mainButton = screen.getByTestId('main-button');

		expect(userNameInput.props.value).toBe(mockUser.username);
		expect(sizeInput.props.value).toBe('10');
		expect(pageTitle.props.children).toBe('Edit profile');
		expect(mainButton.props.accessibilityState.disabled).toBe(true);
	});

	describe('form validation', () => {
		describe('field validation', () => {
			const validationTests = [
				{
					field: 'username',
					input: 'r',
					error: 'Username must be between 4 and 16 characters.',
					getInput: () => screen.getByLabelText('Username*'),
				},
				{
					field: 'sneaker size',
					input: '0',
					error: 'Sneaker size must be between 3 and 17 (US).',
					getInput: () => screen.getByLabelText('Sneaker Size*'),
				},
			];

			validationTests.forEach(({ field, input, error, getInput }) => {
				it(`should display an error message and red border for invalid ${field}`, async () => {
					await fillAndBlurInput(getInput(), input);

					const errorMessage = screen.queryByTestId('error-message');
					expect(errorMessage?.props.children).toBe(error);
					expect(getInput().props.className).toContain(
						'border-red-500'
					);
				});
			});

			it('should display a global error message if multiple fields are invalid', async () => {
				const userNameInput = screen.getByLabelText('Username*');
				const sizeInput = screen.getByLabelText('Sneaker Size*');

				await fillAndBlurInput(userNameInput, 'r');
				await fillAndBlurInput(sizeInput, '0');

				const errorMessage = screen.queryByTestId('error-message');
				expect(errorMessage?.props.children).toBe(
					'Please correct the errors in the form.'
				);
			});
		});

		describe('form focus', () => {
			const focusTests = [
				{
					name: 'username',
					label: 'Username*',
				},
				{
					name: 'sneaker size',
					label: 'Sneaker Size*',
				},
			];

			focusTests.forEach(({ name, label }) => {
				it(`should set an orange border to the ${name} input on focus`, async () => {
					const input = screen.getByLabelText(label);
					await fireEvent(input, 'focus');
					expect(input.props.className).toContain(
						'border-orange-500'
					);
				});
			});
		});

		describe('main button state', () => {
			const buttonTests = [
				{
					name: 'username',
					label: 'Username*',
					newValue: 'remysnkr',
					originalValue: mockUser.username,
				},
				{
					name: 'sneaker size',
					label: 'Sneaker Size*',
					newValue: '9',
					originalValue: '10',
				},
			];

			buttonTests.forEach(({ name, label, newValue, originalValue }) => {
				it(`should enable button when ${name} is changed to valid value`, async () => {
					const input = screen.getByLabelText(label);
					await fillAndBlurInput(input, newValue);
					const mainButton = screen.getByTestId('main-button');
					expect(mainButton.props.accessibilityState.disabled).toBe(
						false
					);
				});

				it(`should disable button when ${name} is changed back to original value`, async () => {
					const input = screen.getByLabelText(label);
					await fillAndBlurInput(input, originalValue);
					const mainButton = screen.getByTestId('main-button');
					expect(mainButton.props.accessibilityState.disabled).toBe(
						true
					);
				});
			});
		});
	});

	describe('form submission', () => {
		it('should submit the form with updated values', async () => {
			const newUsername = 'remysnkr';
			const usernameInput = screen.getByLabelText('Username*');

			await fillAndBlurInput(usernameInput, newUsername);

			const mainButton = screen.getByTestId('main-button');

			expect(mainButton.props.accessibilityState.disabled).toBe(false);

			const sizeInput = screen.getByLabelText('Sneaker Size*');

			await fireEvent(sizeInput, 'submitEditing');

			expect(mockUseAuth.updateUser).toHaveBeenCalledWith(mockUser.id, {
				username: newUsername,
				sneaker_size: parseInt(mockUser.sneaker_size),
				profile_picture: mockUser.profile_picture_url,
			});
		});

		it('should keep the half of a size', async () => {
			const sizeInput = screen.getByLabelText('Sneaker Size*');

			await fillAndBlurInput(sizeInput, '9,5');
			await fireEvent(sizeInput, 'submitEditing');

			expect(mockUseAuth.updateUser).toHaveBeenCalledWith(
				mockUser.id,
				expect.objectContaining({ sneaker_size: 9.5 })
			);
		});

		it('should handle API errors during submission', async () => {
			mockUseAuth.updateUser.mockRejectedValueOnce(
				new Error('API Error')
			);

			const usernameInput = screen.getByLabelText('Username*');
			await fillAndBlurInput(usernameInput, 'newUsername');

			const sizeInput = screen.getByLabelText('Sneaker Size*');

			await fireEvent(sizeInput, 'submitEditing');

			expect(mockUseAuth.updateUser).toHaveBeenCalled();
		});

		it('should handle username already taken error', async () => {
			const usernameInput = screen.getByLabelText('Username*');
			await fillAndBlurInput(usernameInput, 'existingUser');

			const sizeInput = screen.getByLabelText('Sneaker Size*');

			await fireEvent(sizeInput, 'submitEditing');

			expect(mockUseAuth.updateUser).toHaveBeenCalled();
		});
	});
});
