import { Text } from 'react-native';
import Toast from 'react-native-toast-message';

import {
	fireEvent,
	render,
	screen,
	waitFor,
} from '@testing-library/react-native';

import { ALICE } from '../../domain/collector.fixtures';
import { createMemoryCollectors } from '../../infra/memory-collectors';
import { useCollector } from '../../shared/follow-queries';
import { ACCOUNT_ID, socialWrapper } from '../../shared/social-wrapper';
import { FollowButton } from './FollowButton';

// The setup file replaces it everywhere.
jest.unmock('@/hooks/ui/useToast');

function Followers() {
	const { data } = useCollector(ALICE.id);
	return <Text>{data?.followers} followers</Text>;
}

async function setup(collectors = createMemoryCollectors([ALICE])) {
	const onFollowChanged = jest.fn();
	await render(
		<>
			<Followers />
			<FollowButton collectorId={ALICE.id} />
		</>,
		{ wrapper: socialWrapper(collectors, onFollowChanged) }
	);
	return { onFollowChanged };
}

describe('FollowButton', () => {
	let showToast: jest.SpyInstance;

	beforeEach(() => {
		showToast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
	});

	it('follows, then stops', async () => {
		const { onFollowChanged } = await setup();

		await fireEvent.press(await screen.findByText('Follow'));
		expect(await screen.findByText('Unfollow')).toBeOnTheScreen();
		expect(screen.getByText('1 followers')).toBeOnTheScreen();
		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({ text2: 'You are now following @alice.' })
		);
		expect(onFollowChanged).toHaveBeenLastCalledWith(ALICE.id, true);

		await waitFor(() => expect(screen.getByRole('button')).toBeEnabled());
		await fireEvent.press(screen.getByText('Unfollow'));
		expect(await screen.findByText('Follow')).toBeOnTheScreen();
		expect(screen.getByText('0 followers')).toBeOnTheScreen();
		expect(onFollowChanged).toHaveBeenLastCalledWith(ALICE.id, false);
	});

	it('says so when it fails, and changes nothing', async () => {
		const { onFollowChanged } = await setup({
			...createMemoryCollectors([ALICE]),
			follow: () => Promise.reject(new Error('offline')),
		});

		await fireEvent.press(await screen.findByText('Follow'));

		await waitFor(() =>
			expect(showToast).toHaveBeenLastCalledWith(
				expect.objectContaining({
					type: 'error',
					text1: 'Follow Error',
				})
			)
		);
		expect(screen.getByText('Follow')).toBeOnTheScreen();
		expect(onFollowChanged).not.toHaveBeenCalled();
	});

	it('waits for the profile', async () => {
		const collectors = createMemoryCollectors([ALICE]);
		const find = jest.spyOn(collectors, 'find');
		find.mockReturnValue(new Promise(() => {}));
		await setup(collectors);

		expect(find).toHaveBeenCalledWith(ACCOUNT_ID, ALICE.id);
		expect(screen.queryByRole('button')).toBeNull();
	});
});
