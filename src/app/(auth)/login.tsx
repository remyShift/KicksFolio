import { useState } from 'react';

import { router } from 'expo-router';

import LegalData from '@/components/ui/text/LegalData';
import { announceArrival } from '@/composition/arrival';
import { AuthSheet } from '@/composition/welcome/AuthSheet';
import { SignInForm } from '@/modules/account';
import { goBackOr } from '@/platform/go-back-or';

export default function Login() {
	const [isChoosing, setIsChoosing] = useState(false);

	return (
		<>
			<SignInForm
				onSignedIn={() => announceArrival('signedIn')}
				onSignUp={() => setIsChoosing(true)}
				onForgotten={() => router.push('/forgot-password')}
				onBack={() => goBackOr('/welcome')}
			/>
			<LegalData />
			<AuthSheet
				purpose={isChoosing ? 'signup' : null}
				onClose={() => setIsChoosing(false)}
			/>
		</>
	);
}
