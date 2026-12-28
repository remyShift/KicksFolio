import { Alert } from 'react-native';

import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { createMemoryAccounts } from '../../infra/memory-accounts';
import { createMemoryProfiles } from '../../infra/memory-profiles';
import { createMemorySessions } from '../../infra/memory-sessions';
import { renderWithAccounts } from '../../shared/render-with-accounts';
import { DeleteAccountItem } from './DeleteAccountItem';

async function setup() {
	const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
	const profiles = createMemoryProfiles();
	const remove = jest.spyOn(profiles, 'remove');
	await renderWithAccounts(<DeleteAccountItem />, createMemoryAccounts(), {
		profiles,
		sessions: createMemorySessions({ accountId: 'grace' }),
	});
	await fireEvent.press(
		await screen.findByTestId('drawer-button-delete-account')
	);
	const [, , choices] = alert.mock.lastCall!;
	const choose = (style: string) =>
		act(async () =>
			choices?.find((choice) => choice.style === style)?.onPress?.()
		);
	return { remove, choose };
}

describe('deleting my account', () => {
	it('deletes it once confirmed', async () => {
		const { remove, choose } = await setup();
		expect(remove).not.toHaveBeenCalled();

		await choose('destructive');

		await waitFor(() => expect(remove).toHaveBeenCalledWith('grace'));
	});

	it('does nothing when cancelled', async () => {
		const { remove, choose } = await setup();

		await choose('cancel');

		expect(remove).not.toHaveBeenCalled();
	});
});
