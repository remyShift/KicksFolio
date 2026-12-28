import { usePreferences } from '@/platform/preferences/preferences';

const PREFERENCES = usePreferences.getState();

afterEach(() => usePreferences.setState(PREFERENCES));

jest.mock('@/store/useModalStore', () => {
	const mockState = {
		modalStep: 'index',
		isVisible: false,
		currentSneaker: null,
		foundReference: null,
		setModalStep: jest.fn(),
		setIsVisible: jest.fn(),
		setCurrentSneaker: jest.fn(),
		contextSneakers: null,
		setContextSneakers: jest.fn(),
		setFoundReference: jest.fn(),
		resetModalData: jest.fn(),
	};

	return {
		useModalStore: (selector?: (state: typeof mockState) => unknown) =>
			selector ? selector(mockState) : mockState,
	};
});

jest.mock('@/store/useViewDisplayStateStore', () => ({
	useViewDisplayStateStore: () => ({
		viewDisplayState: 'card' as const,
		setViewDisplayState: jest.fn(),
	}),
	ViewDisplayState: {
		Card: 'card',
		List: 'list',
	},
}));
