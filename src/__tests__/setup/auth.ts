export const mockUser = {
	id: '1',
	username: 'testuser',
	sneaker_size: '10',
	email: 'test@example.com',
	profile_picture_url: '',
};

jest.mock('@/hooks/ui/useToast', () => ({
	__esModule: true,
	default: jest.fn(() => ({
		showSuccessToast: jest.fn(),
		showErrorToast: jest.fn(),
		showInfoToast: jest.fn(),
	})),
	useToast: () => ({
		showSuccessToast: jest.fn(),
		showErrorToast: jest.fn(),
		showInfoToast: jest.fn(),
	}),
}));

jest.mock('@/contexts/authContext', () => ({
	useSession: jest.fn().mockReturnValue({
		user: mockUser,
		isLoading: false,
		refreshUserData: jest.fn(),
	}),
}));
