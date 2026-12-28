import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { Notifications } from '../domain/notifications';
import { NotificationsProvider } from './NotificationsProvider';

export const ACCOUNT_ID = 'me';

/** For tests: the given adapter and a fresh cache, as the `wrapper` of `render` or `renderHook`. */
export function notificationsWrapper(
	notifications: Notifications,
	useAccountId: () => string | null = () => ACCOUNT_ID
) {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Infinity },
			mutations: { gcTime: Infinity },
		},
	});

	return function Wrapper({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={queryClient}>
				<NotificationsProvider
					accountId={useAccountId()}
					notifications={notifications}
				>
					{children}
				</NotificationsProvider>
			</QueryClientProvider>
		);
	};
}
