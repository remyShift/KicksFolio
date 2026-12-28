import { screen } from '@testing-library/react-native';

import { SharedCollectionProfile } from '@/composition/SharedCollectionProfile';
import { useSession } from '@/contexts/authContext';
import type { SharedCollection } from '@/modules/sharing';
import {
	DUNK,
	OWNER,
} from '@/modules/sharing/domain/shared-collection.fixtures';
import {
	useViewDisplayStateStore,
	ViewDisplayState,
} from '@/store/useViewDisplayStateStore';

import { renderInApp } from '../../support/render-in-app';

// The setup file replaces it.
jest.unmock('@/store/useViewDisplayStateStore');

const COLLECTION: SharedCollection = { owner: OWNER, items: [DUNK] };

const show = ({ isVisitor }: { isVisitor: boolean }) =>
	renderInApp(
		<SharedCollectionProfile
			collection={COLLECTION}
			isVisitor={isVisitor}
			refreshing={false}
			onRefresh={async () => {}}
		/>
	);

describe('SharedCollectionProfile', () => {
	beforeEach(() => {
		(useSession as jest.Mock).mockReturnValue({ user: null });
		useViewDisplayStateStore.setState({
			viewDisplayState: ViewDisplayState.List,
		});
	});

	it('shows the owner and the items to a visitor, read-only', async () => {
		await show({ isVisitor: true });

		expect(screen.getByText('@collector')).toBeOnTheScreen();
		expect(screen.getByText('Dunk Low')).toBeOnTheScreen();
		expect(screen.getByText('Collection')).toBeOnTheScreen();
		expect(screen.getByText('Connect now')).toBeOnTheScreen();
		expect(screen.queryByText('Delete')).toBeNull();
		expect(screen.queryByTestId('share-button')).toBeNull();
		expect(screen.queryByTestId('follow-button')).toBeNull();
	});

	it('shows no follower count, since the link does not say', async () => {
		await show({ isVisitor: true });

		expect(screen.queryByText('Followers')).toBeNull();
	});

	it('keeps my counts when I open my own link', async () => {
		(useSession as jest.Mock).mockReturnValue({
			user: { id: OWNER.id, followers_count: 12, following_count: 34 },
		});

		await show({ isVisitor: false });

		expect(screen.getByText('12')).toBeOnTheScreen();
		expect(screen.getByText('34')).toBeOnTheScreen();
	});
});
