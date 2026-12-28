import { createContext, useContext } from 'react';

import type { BugReport } from './bug-report';

/** Opens an issue that everyone can read. */
export type OpenIssue = (
	report: BugReport & { device: string }
) => Promise<void>;

const OpenIssueContext = createContext<OpenIssue | null>(null);

export const OpenIssueProvider = OpenIssueContext.Provider;

/** Null when nothing can open one: a report is then only an email. */
export const useOpenIssue = () => useContext(OpenIssueContext);
