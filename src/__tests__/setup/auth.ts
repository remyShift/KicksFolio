export const mockUser = {
	id: '1',
	username: 'testuser',
	sneaker_size: '10',
	email: 'test@example.com',
	profile_picture_url: '',
};

export const mockUseAuth = {
	errorMsg: '',
	clearError: jest.fn(),
	updateUser: jest.fn(),
	deleteAccount: jest.fn().mockResolvedValue(true),
};

export const mockUseSizeConversion = {
	currentUnit: 'US',
	convertToCurrentUnit: jest.fn().mockReturnValue(10),
	getOriginalUnit: jest.fn().mockReturnValue('US'),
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

jest.mock('@/hooks/useSizeConversion', () => ({
	useSizeConversion: () => mockUseSizeConversion,
}));
