import { router } from 'expo-router';

import LegalData from '@/components/ui/text/LegalData';
import { AskResetLinkForm } from '@/modules/account';
import { goBackOr } from '@/platform/go-back-or';

export default function ForgotPassword() {
	return (
		<>
			<AskResetLinkForm
				onSent={() => router.replace('/login')}
				onBack={() => goBackOr('/login')}
			/>
			<LegalData />
		</>
	);
}
