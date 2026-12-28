import { screen, waitFor } from '@testing-library/react-native';

import { usePreferences } from '@/platform/preferences/preferences';

import type { Profile } from '../../domain/profiles';
import { ADA as BOB } from '../../infra/accounts.contract';
import { createMemoryAccounts } from '../../infra/memory-accounts';
import { createMemoryProfiles } from '../../infra/memory-profiles';
import { createMemorySessions } from '../../infra/memory-sessions';
import {
	fill,
	renderWithAccounts,
	send,
} from '../../shared/render-with-accounts';
import { EditProfileForm } from './EditProfileForm';

const GRACE: Profile = {
	id: 'grace',
	email: 'grace@example.com',
	username: 'Grace_06',
	size: 42.5,
	sizeUnit: 'EU',
	pictureUrl: 'https://pictures.test/grace.jpg',
	instagram: null,
	isInstagramVisible: true,
};
const onSaved = jest.fn();

async function setup(sizeUnit: 'EU' | 'US' = 'EU') {
	usePreferences.setState({ sizeUnit });
	const profiles = createMemoryProfiles([GRACE]);
	const change = jest.spyOn(profiles, 'change');
	await renderWithAccounts(
		<EditProfileForm onSaved={onSaved} onBack={jest.fn()} />,
		createMemoryAccounts([BOB]),
		{ profiles, sessions: createMemorySessions({ accountId: 'grace' }) }
	);
	await screen.findByLabelText('Username*');
	return { profiles, change };
}

describe('editing my profile', () => {
	beforeEach(() => onSaved.mockClear());

	it('changes the username and the size', async () => {
		const { profiles } = await setup();

		await fill({ 'Username*': 'Hopper_06', 'Sneaker Size* (EU)': '38,5' });
		await send('Save');

		await waitFor(() => expect(onSaved).toHaveBeenCalled());
		expect(await profiles.mine('grace')).toEqual({
			...GRACE,
			username: 'Hopper_06',
			size: 38.5,
		});
	});

	it('leaves alone a size that is only shown in the other unit', async () => {
		const { change } = await setup('US');
		expect(
			screen.getByLabelText('Sneaker Size* (US)').props.value
		).not.toBe('42.5');

		await fill({ 'Username*': 'Hopper_06' });
		await send('Save');

		await waitFor(() =>
			expect(change).toHaveBeenCalledWith('grace', {
				username: 'Hopper_06',
			})
		);
	});

	it('refuses a username that is taken', async () => {
		const { change } = await setup();

		await fill({ 'Username*': BOB.username });
		await send('Save');

		expect(
			await screen.findByText('This username is already taken.')
		).toBeOnTheScreen();
		expect(change).not.toHaveBeenCalled();
	});

	it('says that it failed, and stays', async () => {
		const { profiles } = await setup();
		profiles.change = () => Promise.reject(new Error('Network'));

		await send('Save');

		expect(
			await screen.findByText(
				'An error occurred while updating your profile.'
			)
		).toBeOnTheScreen();
		expect(onSaved).not.toHaveBeenCalled();
	});
});
