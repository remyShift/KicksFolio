import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { createMemoryAccounts } from '../../infra/memory-accounts';
import { createMemoryProfiles } from '../../infra/memory-profiles';
import { createMemorySessions } from '../../infra/memory-sessions';
import { renderWithAccounts, send } from '../../shared/render-with-accounts';
import { SocialMediaForm } from './SocialMediaForm';

const onSaved = jest.fn();

async function setup() {
	const profiles = createMemoryProfiles([
		{
			id: 'grace',
			email: 'grace@example.com',
			username: 'Grace_06',
			size: 42.5,
			sizeUnit: 'EU',
			pictureUrl: null,
			instagram: 'grace.kicks',
			isInstagramVisible: true,
		},
	]);
	await renderWithAccounts(
		<SocialMediaForm onSaved={onSaved} onBack={jest.fn()} />,
		createMemoryAccounts(),
		{ profiles, sessions: createMemorySessions({ accountId: 'grace' }) }
	);
	return { profiles, input: await screen.findByTestId(INPUT) };
}

const INPUT = 'instagram-username-input';

describe('editing my social media', () => {
	beforeEach(() => onSaved.mockClear());

	it('changes the account of Instagram and who sees it', async () => {
		const { profiles, input } = await setup();
		expect(input.props.value).toBe('grace.kicks');

		await fireEvent.changeText(input, 'hopper_06');
		await fireEvent(
			screen.getByTestId('social-media-visibility'),
			'valueChange',
			false
		);
		await send('Save');

		await waitFor(() => expect(onSaved).toHaveBeenCalled());
		expect(await profiles.mine('grace')).toMatchObject({
			instagram: 'hopper_06',
			isInstagramVisible: false,
		});
	});

	it('removes it when the field is emptied', async () => {
		const { profiles, input } = await setup();

		await fireEvent.changeText(input, '');
		await send('Save');

		await waitFor(() => expect(onSaved).toHaveBeenCalled());
		expect((await profiles.mine('grace'))?.instagram).toBeNull();
	});

	it('refuses what is not a name of Instagram', async () => {
		const { profiles, input } = await setup();

		await fireEvent.changeText(input, 'grace kicks!');
		await send('Save');

		await waitFor(() =>
			expect(screen.getByTestId('error-message')).toBeOnTheScreen()
		);
		expect(onSaved).not.toHaveBeenCalled();
		expect((await profiles.mine('grace'))?.instagram).toBe('grace.kicks');
	});
});
