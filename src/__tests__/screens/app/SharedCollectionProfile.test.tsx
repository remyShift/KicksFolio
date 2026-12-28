import { screen } from '@testing-library/react-native';

import { SharedCollectionProfile } from '@/composition/SharedCollectionProfile';
import { useSession } from '@/contexts/authContext';
import { renderInCollection } from '@/modules/collection/shared/render-in-collection';
import { type SharedCollection, SharingProvider } from '@/modules/sharing';
import {
	DUNK,
	OWNER,
} from '@/modules/sharing/domain/shared-collection.fixtures';
import { createMemorySharedCollections } from '@/modules/sharing/infra/memory-shared-collections';
import {
	useViewDisplayStateStore,
	ViewDisplayState,
} from '@/store/useViewDisplayStateStore';

// The setup file replaces it.
jest.unmock('@/store/useViewDisplayStateStore');

const COLLECTION: SharedCollection = { owner: OWNER, items: [DUNK] };

const show = () =>
	renderInCollection(
		<SharingProvider
			accountId={null}
			sharedCollections={createMemorySharedCollections()}
		>
			<SharedCollectionProfile
				collection={COLLECTION}
				isVisitor={true}
				refreshing={false}
				onRefresh={async () => {}}
			/>
		</SharingProvider>
	);

describe('SharedCollectionProfile', () => {
	beforeEach(() => {
		(useSession as jest.Mock).mockReturnValue({ user: null });
		useViewDisplayStateStore.setState({
			viewDisplayState: ViewDisplayState.List,
		});
	});

	it('shows the owner and the items to a visitor, read-only', async () => {
		await show();

		expect(screen.getByText('@collector')).toBeOnTheScreen();
		expect(screen.getByText('Dunk Low')).toBeOnTheScreen();
		expect(screen.getByText('Connect now')).toBeOnTheScreen();
		expect(screen.queryByText('Delete')).toBeNull();
		expect(screen.queryByTestId('share-button')).toBeNull();
		expect(screen.queryByTestId('follow-button')).toBeNull();
	});

	it('shows no follower count, since the link does not say', async () => {
		await show();

		expect(screen.queryByText('Followers')).toBeNull();
	});
});
