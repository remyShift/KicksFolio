import { act, screen } from '@testing-library/react-native';

import Profile from '@/app/(app)/(tabs)/profile';
import { createMemoryCollectors } from '@/modules/social/infra/memory-collectors';

import { ME, renderInApp } from '../../support/render-in-app';

describe('my profile', () => {
	it('shows a new follower once pulled down', async () => {
		const collectors = createMemoryCollectors([
			{ ...ME, followers: 0, following: 0, isFollowed: false },
		]);
		await renderInApp(<Profile />, { collectors });
		expect(await screen.findAllByText('0')).not.toHaveLength(0);
		expect(screen.queryByText('1')).not.toBeOnTheScreen();

		await collectors.follow('alice', ME.id);
		const { refreshControl } = screen.getByTestId('items-view').props;
		await act(async () => refreshControl.props.onRefresh());

		expect(await screen.findByText('1')).toBeOnTheScreen();
	});
});
