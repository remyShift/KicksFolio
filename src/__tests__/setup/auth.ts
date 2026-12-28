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
