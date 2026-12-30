import { screen } from '@testing-library/react-native';

import { ME, renderInApp } from '@/__tests__/support/render-in-app';
import { createMemoryProfiles } from '@/modules/account/infra/memory-profiles';
import { createMemorySessions } from '@/modules/account/infra/memory-sessions';
import type { SharedCollection } from '@/modules/sharing';
import {
	DUNK,
	OWNER,
} from '@/modules/sharing/domain/shared-collection.fixtures';
import { ALICE } from '@/modules/social/domain/collector.fixtures';
import { createMemoryCollectors } from '@/modules/social/infra/memory-collectors';
import { usePreferences } from '@/platform/preferences/preferences';

import { SharedCollectionProfile } from './SharedCollectionProfile';

const COLLECTION: SharedCollection = {
	owner: OWNER,
	items: [DUNK],
	clothes: [],
};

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
		{
			collectors,
			// My own link, when I am signed in.
			profiles: createMemoryProfiles([{ ...ME, id: OWNER.id }]),
			sessions: createMemorySessions(
				isVisitor ? 'nobody' : { accountId: OWNER.id }
			),
		}
	);

describe('SharedCollectionProfile', () => {
	beforeEach(() => {
		usePreferences.setState({ displayMode: 'list' });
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
