import { router } from 'expo-router';

import LegalData from '@/components/ui/text/LegalData';
import { IdentityStep } from '@/modules/account';
import { goBackOr } from '@/platform/go-back-or';

export default function SignUp() {
	return (
		<>
			<IdentityStep
				onNext={() => router.push('/sign-up-second')}
				onSignIn={() => router.push('/login')}
				onBack={() => goBackOr('/welcome')}
			/>
			<LegalData />
		</>
	);
}
