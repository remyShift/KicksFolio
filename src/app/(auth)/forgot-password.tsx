import { router } from 'expo-router';

import { AskResetLinkForm } from '@/modules/account';
import { goBackOr } from '@/platform/go-back-or';
import { LegalLinks } from '@/support/LegalLinks';

export default function ForgotPassword() {
	return (
		<>
			<AskResetLinkForm
				onSent={() => router.replace('/login')}
				onBack={() => goBackOr('/login')}
			/>
			<LegalLinks />
		</>
	);
}
