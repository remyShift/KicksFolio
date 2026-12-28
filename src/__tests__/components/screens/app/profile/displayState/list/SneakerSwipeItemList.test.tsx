import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { render } from '@testing-library/react-native';

import SwipeableWrapper from '@/components/screens/app/profile/displayState/list/SwipeableWrapper';
import { BrandId, Sneaker, SneakerStatus } from '@/types/sneaker';

jest.mock(
	'@/components/screens/app/profile/hooks/useSwipeOptimization',
	() => ({
		useSwipeOptimization: () => ({
			isRowOpen: jest.fn(() => false),
			setOpenRow: jest.fn(),
			closeRow: jest.fn(),
		}),
	})
);

jest.mock('@/contexts/authContext', () => ({
	useSession: () => ({
		user: { id: 'current-user-id' },
	}),
}));

jest.mock(
	'@/components/screens/app/profile/displayState/list/SwipeActions',
	() => {
		const { Button, View } = require('react-native');
		return function MockSwipeActions({
			sneaker,
			closeRow,
			userSneakers,
			isOwner,
		}: {
			sneaker: any;
			closeRow: () => void;
			userSneakers?: any[];
			isOwner?: boolean;
		}) {
			return (
				<View testID="swipe-actions">
					{isOwner && (
						<Button title="Delete" testID="delete-button" />
					)}
					<Button title="View" testID="view-button" />
				</View>
			);
		};
	}
);

const mockSneaker: Sneaker = {
	id: '1',
	user_id: 'current-user-id',
	model: 'Air Jordan 1',
	brand_id: BrandId.Nike,
	brand: { id: BrandId.Nike, name: 'Nike' },
	size_eu: 42,
	size_us: 9,
	condition: 8,
	status_id: SneakerStatus.STOCKING,
	description: 'Test sneaker',
	images: [],
	estimated_value: 150,
};

const mockOtherUserSneaker: Sneaker = {
	...mockSneaker,
	id: '2',
	user_id: 'other-user-id',
};

const renderWithGestureHandler = async (component: React.ReactElement) => {
	return await render(
		<GestureHandlerRootView style={{ flex: 1 }}>
			{component}
		</GestureHandlerRootView>
	);
};

describe('SwipeableWrapper', () => {
	it('renders correctly with sneaker data', async () => {
		const { getByText } = await renderWithGestureHandler(
			<SwipeableWrapper item={mockSneaker} showOwnerInfo={false} />
		);

		expect(getByText('Air Jordan 1')).toBeTruthy();
		expect(getByText(/Nike/)).toBeTruthy();
	});

	it('shows owner info when showOwnerInfo is true', async () => {
		const { getByText } = await renderWithGestureHandler(
			<SwipeableWrapper item={mockSneaker} showOwnerInfo={true} />
		);

		expect(getByText('Air Jordan 1')).toBeTruthy();
	});

	it('renders SwipeActions component', async () => {
		const { getByTestId } = await renderWithGestureHandler(
			<SwipeableWrapper item={mockSneaker} showOwnerInfo={false} />
		);

		expect(getByTestId('swipe-actions')).toBeTruthy();
	});

	it('shows delete button when user is owner', async () => {
		const { getByTestId } = await renderWithGestureHandler(
			<SwipeableWrapper item={mockSneaker} showOwnerInfo={false} />
		);

		expect(getByTestId('delete-button')).toBeTruthy();
		expect(getByTestId('view-button')).toBeTruthy();
	});

	it('hides delete button when user is not owner', async () => {
		const { queryByTestId, getByTestId } = await renderWithGestureHandler(
			<SwipeableWrapper
				item={mockOtherUserSneaker}
				showOwnerInfo={false}
			/>
		);

		expect(queryByTestId('delete-button')).toBeNull();
		expect(getByTestId('view-button')).toBeTruthy();
	});
});
