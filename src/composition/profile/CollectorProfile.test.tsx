import { screen } from '@testing-library/react-native';

import { renderInApp } from '@/__tests__/support/render-in-app';
import { ALICE, BOB, DUNK } from '@/modules/social/domain/collector.fixtures';
import { createMemoryCollectors } from '@/modules/social/infra/memory-collectors';

import { CollectorProfile } from './CollectorProfile';

describe('CollectorProfile', () => {
	it('shows the counts, the items and the follow button', async () => {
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
		expect(screen.getByText('Sneaker')).toBeOnTheScreen();
		expect(screen.getByText('Dunk Low')).toBeOnTheScreen();
		expect(screen.getByText('Collection')).toBeOnTheScreen();
		expect(screen.getByText('Follower')).toBeOnTheScreen();
		expect(screen.queryByTestId('share-button')).toBeNull();
	});
});
