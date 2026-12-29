import { Text } from 'react-native';

import { render, screen } from '@testing-library/react-native';

import { AccountPage } from './AccountPage';

const show = (hasLegalLinks: boolean) =>
	render(
		<AccountPage
			title="Sign up"
			onBack={jest.fn()}
			error={null}
			hasLegalLinks={hasLegalLinks}
		>
			<Text>The form</Text>
		</AccountPage>
	);

describe('AccountPage', () => {
	it('scrolls the legal links with the form, so that they never cover it', async () => {
		await show(true);

		const page = screen.getByTestId('account-page');
		expect(page).toContainElement(screen.getByText('The form'));
		expect(page).toContainElement(screen.getByText('Terms of Use'));
	});

	it('leaves them out for who already has an account', async () => {
		await show(false);

		expect(screen.queryByText('Terms of Use')).toBeNull();
	});
});
