import LegalData from '@/components/ui/text/LegalData';
import { announceArrival } from '@/composition/arrival';
import { useSignOut } from '@/composition/use-sign-out';
import { FinishSignUpForm } from '@/modules/account';

export default function FinishSignUp() {
	const signOut = useSignOut();

	return (
		<>
			<FinishSignUpForm
				onFinished={() => announceArrival('signedUp')}
				onBack={signOut}
			/>
			<LegalData />
		</>
	);
}
