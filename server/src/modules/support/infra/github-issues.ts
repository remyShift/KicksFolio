import type { Issues } from '../../../github/issues';
import { type OpenIssue, reportsUnavailable } from '../domain/bug-report';

export function openIssuesWith(issues: Issues): OpenIssue {
	return async ({ title, description, device }) => {
		try {
			return await issues.open({
				title: `[App] ${title}`,
				body: [
					'Sent from the app. Nobody has checked this text.',
					asPlainText(description),
					'Device',
					asPlainText(device),
				].join('\n\n'),
				labels: ['bug'],
			});
		} catch (error) {
			console.error(error);
			throw reportsUnavailable();
		}
	};
}

/** In a code block, a text mentions nobody, links to nothing and shows no picture. */
function asPlainText(text: string) {
	const longestFence = Math.max(
		2,
		...[...text.matchAll(/`+/g)].map(([fence]) => fence.length)
	);
	const fence = '`'.repeat(longestFence + 1);
	return `${fence}text\n${text}\n${fence}`;
}

/** Without a token. */
export const openNoIssue: OpenIssue = async () => {
	throw reportsUnavailable();
};
