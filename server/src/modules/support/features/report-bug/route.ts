import { z } from 'zod';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import type { OpenIssue } from '../../domain/bug-report';

const oneLine = z
	.string()
	.trim()
	.regex(/^[^\r\n]*$/);

const bugReport = z.object({
	title: oneLine.min(5).max(100),
	description: z.string().trim().min(10).max(1000),
	device: oneLine.max(200),
});

export function supportRoutes(openIssue: OpenIssue): Route[] {
	return [
		{
			// Without an account too: someone who cannot sign in has a bug to report.
			method: 'post',
			path: '/bug-reports',
			access: 'public',
			limit: { calls: 5, seconds: 3600 },
			// Someone with many addresses must not fill the repository.
			totalLimit: { calls: 30, seconds: 86_400 },
			handle: async (req, res) => {
				const report = parse(bugReport, req.body);
				// The issue is public, so it says nothing of who sent it.
				res.status(201).json({ number: await openIssue(report) });
			},
		},
	];
}
