import { BusinessError } from '../../../kernel/business-error';

export type BugReport = {
	title: string;
	description: string;
	/** The phone and the version of the app, as the app writes them. */
	device: string;
};

/** Gives the number of the issue. */
export type OpenIssue = (report: BugReport) => Promise<number>;

export function reportsUnavailable() {
	return new BusinessError(
		'reports_unavailable',
		'The report was not sent. Try again later.'
	);
}
