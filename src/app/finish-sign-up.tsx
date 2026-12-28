import { announceArrival } from '@/composition/arrival';
import { useSignOut } from '@/composition/use-sign-out';
import { FinishSignUpForm } from '@/modules/account';
import { LegalLinks } from '@/support/LegalLinks';

export default function FinishSignUp() {
	const signOut = useSignOut();

	return (
		<>
			<FinishSignUpForm
				onFinished={() => announceArrival('signedUp')}
				onBack={signOut}
			/>
			<LegalLinks />
		</>
	);
}
