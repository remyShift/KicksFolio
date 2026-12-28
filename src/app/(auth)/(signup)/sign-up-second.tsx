import LegalData from '@/components/ui/text/LegalData';
import { announceArrival } from '@/composition/arrival';
import { ProfileStep, useRefreshMyAccount } from '@/modules/account';
import { goBackOr } from '@/platform/go-back-or';

export default function SignUpSecond() {
	const refreshMyAccount = useRefreshMyAccount();

	return (
		<>
			<ProfileStep
				onSignedUp={async ({ isPictureSaved }) => {
					// The session may have been read before the picture was saved.
					await refreshMyAccount();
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
