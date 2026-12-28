import { useSession } from '@/contexts/authContext';
import { useNotifications } from '@/hooks/notifications/useNotifications';

/** Tells someone that I follow them, and reads my own counts again. */
export function useAnnounceFollow() {
	const { user, refreshUserData } = useSession();
	const { sendFollowNotification } = useNotifications();

	return (collectorId: string, isFollowed: boolean) => {
		refreshUserData();
		if (!isFollowed || !user) return;
		// The follow is done, and the failure is already logged.
		sendFollowNotification(user.id, collectorId).catch(() => {});
	};
}
