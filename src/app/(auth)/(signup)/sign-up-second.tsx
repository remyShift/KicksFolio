import LegalData from '@/components/ui/text/LegalData';
import { announceArrival } from '@/composition/arrival';
import { useSession } from '@/contexts/authContext';
import { ProfileStep } from '@/modules/account';
import { goBackOr } from '@/platform/go-back-or';

export default function SignUpSecond() {
	const { refreshUserData } = useSession();

	return (
		<>
			<ProfileStep
				onSignedUp={async ({ isPictureSaved }) => {
					// The session may have been read before the picture was saved.
					await refreshUserData();
					announceArrival(
						isPictureSaved ? 'signedUp' : 'signedUpWithoutPicture'
					);
				}}
				onBack={() => goBackOr('/sign-up')}
			/>
			<LegalData />
		</>
	);
}
