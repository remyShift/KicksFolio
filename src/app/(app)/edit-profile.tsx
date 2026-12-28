import { router } from 'expo-router';

import { EditProfileForm } from '@/modules/account';
import { goBackOr } from '@/platform/go-back-or';

export default function EditProfile() {
	return (
		<EditProfileForm
			onSaved={() => router.replace('/(app)/(tabs)/profile')}
			onBack={() => goBackOr('/(app)/settings')}
		/>
	);
}
