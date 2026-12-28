import { createContext, type ReactNode, useContext } from 'react';

import type { Notifications } from '../domain/notifications';

type NotificationsDependencies = {
	/** Null when nobody is signed in. */
	accountId: string | null;
	notifications: Notifications;
};

const NotificationsContext = createContext<NotificationsDependencies | null>(
	null
);

/** Gives the context the account it works for and its adapter. */
export function NotificationsProvider({
	children,
	accountId,
	notifications,
}: NotificationsDependencies & { children: ReactNode }) {
	return (
		<NotificationsContext value={{ accountId, notifications }}>
			{children}
		</NotificationsContext>
	);
}

export function useNotificationsDependencies(): NotificationsDependencies {
	const dependencies = useContext(NotificationsContext);
	if (!dependencies) throw new Error('NotificationsProvider is missing');
	return dependencies;
}
