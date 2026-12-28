import { router } from 'expo-router';

import { IdentityStep } from '@/modules/account';
import { goBackOr } from '@/platform/go-back-or';
import { LegalLinks } from '@/support/LegalLinks';

export default function SignUp() {
	return (
		<>
			<IdentityStep
				onNext={() => router.push('/sign-up-second')}
				onSignIn={() => router.push('/login')}
				onBack={() => goBackOr('/welcome')}
			/>
			<LegalLinks />
		</>
	);
}
