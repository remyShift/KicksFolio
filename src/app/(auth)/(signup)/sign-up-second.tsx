import { announceArrival } from '@/composition/arrival';
import { ProfileStep } from '@/modules/account';
import { goBackOr } from '@/platform/go-back-or';

export default function SignUpSecond() {
	return (
		<ProfileStep
			onSignedUp={({ isPictureSaved }) =>
				announceArrival(
					isPictureSaved ? 'signedUp' : 'signedUpWithoutPicture'
				)
			}
			onBack={() => goBackOr('/sign-up')}
		/>
	);
}
