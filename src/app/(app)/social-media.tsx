import { router } from 'expo-router';

import { SocialMediaForm } from '@/modules/account';
import { goBackOr } from '@/platform/go-back-or';

export default function SocialMedia() {
	return (
		<SocialMediaForm
			onSaved={() => router.replace('/(app)/(tabs)/profile')}
			onBack={() => goBackOr('/(app)/settings')}
		/>
	);
}
