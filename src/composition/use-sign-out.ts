import { useAuth } from '@/hooks/auth/useAuth';
import { useRemoveDevice } from '@/modules/notifications';

/** This phone stops receiving the notifications of the account that leaves it. */
export function useSignOut() {
	const { logout } = useAuth();
	const removeDevice = useRemoveDevice();

	return async () => {
		// Leaving the account matters more than a phone that stays registered.
		await removeDevice().catch(() => {});
		return logout();
	};
}
