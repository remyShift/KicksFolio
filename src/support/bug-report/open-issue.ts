import { createContext, useContext } from 'react';

import type { BugReport } from './bug-report';

/** Opens an issue that everyone can read. */
export type OpenIssue = (
	report: BugReport & { device: string }
) => Promise<void>;

const OpenIssueContext = createContext<OpenIssue | null>(null);

export const OpenIssueProvider = OpenIssueContext.Provider;

export function useOpenIssue(): OpenIssue {
	const openIssue = useContext(OpenIssueContext);
	if (!openIssue) throw new Error('OpenIssueProvider is missing');
	return openIssue;
}
