import { Text } from 'react-native';
import Toast from 'react-native-toast-message';

import {
	fireEvent,
	render,
	screen,
	waitFor,
} from '@testing-library/react-native';

import { UnreachableError } from '@/platform/unreachable';

import { ALICE } from '../../domain/collector.fixtures';
import { createMemoryCollectors } from '../../infra/memory-collectors';
import { useCollector } from '../../shared/follow-queries';
import { ACCOUNT_ID, socialWrapper } from '../../shared/social-wrapper';
import { FollowButton } from './FollowButton';

function Followers() {
	const { data } = useCollector(ALICE.id);
	return <Text>{data?.followers} followers</Text>;
}

async function setup(collectors = createMemoryCollectors([ALICE])) {
	await render(
		<>
			<Followers />
			<FollowButton collectorId={ALICE.id} />
		</>,
		{ wrapper: socialWrapper(collectors) }
	);
}

describe('FollowButton', () => {
	let showToast: jest.SpyInstance;

	beforeEach(() => {
		showToast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
	});

	it('follows, then stops', async () => {
		await setup();

		await fireEvent.press(await screen.findByText('Follow'));
		expect(await screen.findByText('Unfollow')).toBeOnTheScreen();
		expect(screen.getByText('1 followers')).toBeOnTheScreen();
		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({ text2: 'You are now following @alice.' })
		);

		await waitFor(() => expect(screen.getByRole('button')).toBeEnabled());
		await fireEvent.press(screen.getByText('Unfollow'));
		expect(await screen.findByText('Follow')).toBeOnTheScreen();
		expect(screen.getByText('0 followers')).toBeOnTheScreen();
	});

	it('can be read once I follow', async () => {
		const collectors = createMemoryCollectors([ALICE]);
		await collectors.follow(ACCOUNT_ID, ALICE.id);
		await setup(collectors);

		// White on gray looked switched off.
		expect((await screen.findByText('Unfollow')).props.className).toContain(
			'text-primary'
		);
	});

	it('says so when it fails, and changes nothing', async () => {
		await setup({
			...createMemoryCollectors([ALICE]),
			follow: () => Promise.reject(new UnreachableError()),
		});

		await fireEvent.press(await screen.findByText('Follow'));

		await waitFor(() =>
			expect(showToast).toHaveBeenLastCalledWith(
				expect.objectContaining({
					type: 'error',
					text1: 'Follow Error',
					text2: 'The server does not answer. Check your connection, then try again.',
				})
			)
		);
		expect(screen.getByText('Follow')).toBeOnTheScreen();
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
