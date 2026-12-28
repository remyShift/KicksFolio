import { screen } from '@testing-library/react-native';

import { SharedCollectionProfile } from '@/composition/SharedCollectionProfile';
import { useSession } from '@/contexts/authContext';
import type { SharedCollection } from '@/modules/sharing';
import {
	DUNK,
	OWNER,
} from '@/modules/sharing/domain/shared-collection.fixtures';
import { ALICE } from '@/modules/social/domain/collector.fixtures';
import { createMemoryCollectors } from '@/modules/social/infra/memory-collectors';
import {
	useViewDisplayStateStore,
	ViewDisplayState,
} from '@/store/useViewDisplayStateStore';

import { renderInApp } from '../../support/render-in-app';

// The setup file replaces it.
jest.unmock('@/store/useViewDisplayStateStore');

const COLLECTION: SharedCollection = { owner: OWNER, items: [DUNK] };

const show = ({
	isVisitor,
	collectors,
}: {
	isVisitor: boolean;
	collectors?: ReturnType<typeof createMemoryCollectors>;
}) =>
	renderInApp(
		<SharedCollectionProfile
			collection={COLLECTION}
			isVisitor={isVisitor}
			refreshing={false}
			onRefresh={async () => {}}
		/>,
		{ collectors }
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
			user: { id: OWNER.id },
		});
		const collectors = createMemoryCollectors([{ ...ALICE, id: OWNER.id }]);
		await collectors.follow('bob', OWNER.id);
		await collectors.follow('carol', OWNER.id);
		await collectors.follow(OWNER.id, 'bob');

		await show({ isVisitor: false, collectors });

		expect(await screen.findByText('2')).toBeOnTheScreen();
		// The name comes with the link, not with the counts.
		expect(screen.getByText('@collector')).toBeOnTheScreen();
	});
});
