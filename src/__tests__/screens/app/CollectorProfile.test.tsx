import { screen } from '@testing-library/react-native';

import { CollectorProfile } from '@/composition/CollectorProfile';
import { useSession } from '@/contexts/authContext';
import { ACCOUNT_ID } from '@/modules/collection/shared/render-in-collection';
import { ALICE, BOB, DUNK } from '@/modules/social/domain/collector.fixtures';
import { createMemoryCollectors } from '@/modules/social/infra/memory-collectors';

import { renderInApp } from '../../support/render-in-app';

describe('CollectorProfile', () => {
	it('shows the counts, the items and the follow button', async () => {
		(useSession as jest.Mock).mockReturnValue({ user: { id: ACCOUNT_ID } });
		const collectors = createMemoryCollectors([ALICE, BOB]);
		await collectors.follow(BOB.id, ALICE.id);

		await renderInApp(
			<CollectorProfile
				collector={ALICE}
				items={[DUNK]}
				hasFailed={false}
				refreshing={false}
				onRefresh={async () => {}}
			/>,
			{ collectors }
		);

		expect(await screen.findByText('Follow')).toBeOnTheScreen();
		expect(screen.getByText('@alice')).toBeOnTheScreen();
		expect(screen.getByText('Dunk Low')).toBeOnTheScreen();
		expect(screen.getByText('Collection')).toBeOnTheScreen();
		expect(screen.getByText('Followers')).toBeOnTheScreen();
		expect(screen.queryByTestId('share-button')).toBeNull();
	});
});
