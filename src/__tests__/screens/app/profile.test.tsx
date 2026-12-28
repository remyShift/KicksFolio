import { act, screen } from '@testing-library/react-native';

import Profile from '@/app/(app)/(tabs)/profile';
import { useSession } from '@/contexts/authContext';
import { ACCOUNT_ID } from '@/modules/collection/shared/render-in-collection';
import type { Collector } from '@/modules/social';
import { createMemoryCollectors } from '@/modules/social/infra/memory-collectors';

import { renderInApp } from '../../support/render-in-app';

const ME = { id: ACCOUNT_ID, username: 'me' };

describe('my profile', () => {
	it('shows a new follower once pulled down', async () => {
		(useSession as jest.Mock).mockReturnValue({
			user: ME,
			refreshUserData: jest.fn(),
		});
		const collectors = createMemoryCollectors([
			{ ...ME, pictureUrl: null, instagram: null } as Collector,
		]);
		await renderInApp(<Profile />, { collectors });
		expect(await screen.findAllByText('0')).not.toHaveLength(0);
		expect(screen.queryByText('1')).not.toBeOnTheScreen();

		await collectors.follow('alice', ACCOUNT_ID);
		const { refreshControl } = screen.getByTestId('items-view').props;
		await act(async () => refreshControl.props.onRefresh());

		expect(await screen.findByText('1')).toBeOnTheScreen();
	});
});
