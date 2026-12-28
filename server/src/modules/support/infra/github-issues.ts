import { z } from 'zod';

import { type OpenIssue, reportsUnavailable } from '../domain/bug-report';

const ISSUES = 'https://api.github.com/repos/remyShift/KicksFolio/issues';

const createdIssue = z.object({ number: z.int() });

/** In a code block, a text mentions nobody, links to nothing and shows no picture. */
function asPlainText(text: string) {
	const longestFence = Math.max(
		2,
		...[...text.matchAll(/`+/g)].map(([fence]) => fence.length)
	);
	const fence = '`'.repeat(longestFence + 1);
	return `${fence}text\n${text}\n${fence}`;
}

/** The token can only write the issues of the repository. */
export function openIssuesWith(token: string, url = ISSUES): OpenIssue {
	return async ({ title, description, device }) => {
		try {
			const response = await fetch(url, {
				method: 'POST',
				headers: {
					accept: 'application/vnd.github+json',
					authorization: `Bearer ${token}`,
					'content-type': 'application/json',
					'user-agent': 'kicksfolio-server',
					'x-github-api-version': '2022-11-28',
				},
				body: JSON.stringify({
					title: `[App] ${title}`,
					body: [
						'Sent from the app. Nobody has checked this text.',
						asPlainText(description),
						'Device',
						asPlainText(device),
					].join('\n\n'),
					labels: ['bug'],
				}),
				signal: AbortSignal.timeout(10_000),
			});
			if (!response.ok) {
				throw new Error(`GitHub answered ${response.status}`);
			}
			return createdIssue.parse(await response.json()).number;
		} catch (error) {
			console.error(error);
			throw reportsUnavailable();
		}
	};
}

/** Without a token. */
export const openNoIssue: OpenIssue = async () => {
	throw reportsUnavailable();
};
