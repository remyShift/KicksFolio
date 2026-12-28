import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { Collectors } from '../domain/collectors';
import { SocialProvider } from './SocialProvider';

export const ACCOUNT_ID = 'me';

/** For tests: the given adapter and a fresh cache, as the `wrapper` of `render` or `renderHook`. */
export function socialWrapper(
	collectors: Collectors,
	onFollowChanged: (
		collectorId: string,
		isFollowed: boolean
	) => void = () => {}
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
				<SocialProvider
					accountId={ACCOUNT_ID}
					collectors={collectors}
					onFollowChanged={onFollowChanged}
				>
					{children}
				</SocialProvider>
			</QueryClientProvider>
		);
	};
}
