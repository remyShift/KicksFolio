import { router } from 'expo-router';

import { ResetPasswordForm } from '@/modules/account';

export default function ResetPassword() {
	return (
		<ResetPasswordForm
			onChanged={() => router.replace('/login')}
			onAskLink={() => router.replace('/forgot-password')}
			onBack={() => router.replace('/login')}
		/>
	);
}
