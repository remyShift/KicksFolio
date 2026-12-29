import { z } from 'zod';

export type Issue = { title: string; body: string; labels: string[] };

/** The issues of the repository, which everyone can read. */
export type Issues = {
	/** Gives its number. */
	open(issue: Issue): Promise<number>;
	/** The titles of the open issues with this label. */
	openTitles(label: string): Promise<string[]>;
};

const ISSUES = 'https://api.github.com/repos/remyShift/KicksFolio/issues';

const createdIssue = z.object({ number: z.int() });
const openIssues = z.array(z.object({ title: z.string() }));

/** The token can only read and write the issues of the repository. */
export function githubIssues(token: string, url = ISSUES): Issues {
	async function send(query: string, options: RequestInit) {
		const response = await fetch(`${url}${query}`, {
			...options,
			headers: {
				accept: 'application/vnd.github+json',
				authorization: `Bearer ${token}`,
				'content-type': 'application/json',
				'user-agent': 'kicksfolio-server',
				'x-github-api-version': '2022-11-28',
			},
			signal: AbortSignal.timeout(10_000),
		});
		if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
		return response.json();
	}

	return {
		open: async (issue) =>
			createdIssue.parse(
				await send('', { method: 'POST', body: JSON.stringify(issue) })
			).number,
		openTitles: async (label) =>
			openIssues
				.parse(
					await send(
						`?${new URLSearchParams({ state: 'open', labels: label })}`,
						{ method: 'GET' }
					)
				)
				.map(({ title }) => title),
	};
}
