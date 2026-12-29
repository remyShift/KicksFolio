import type { Issues } from '../../../github/issues';
import { openSearchLimitIssue } from './search-limit-issue';

const create = (openTitles: string[] = []) => {
	const issues = {
		open: vi.fn<Issues['open']>(async () => 1),
		openTitles: vi.fn<Issues['openTitles']>(async () => openTitles),
	};
	return { issues, warnOwner: openSearchLimitIssue(issues) };
};

describe('the issue about the searches', () => {
	it('says that they are running low', async () => {
		const { issues, warnOwner } = create();

		await warnOwner({ level: 'running_low', searches: 480 });

		const [issue] = issues.open.mock.calls[0]!;
		expect(issue.title).toMatch(/running low/);
		expect(issue.body).toContain('480 of 600');
		expect(issue.labels).toEqual(['search-limit']);
	});

	it('says that they are used up, and what still works', async () => {
		const { issues, warnOwner } = create();

		await warnOwner({ level: 'used_up', searches: 600 });

		const [issue] = issues.open.mock.calls[0]!;
		expect(issue.title).toMatch(/used up/);
		expect(issue.body).toContain('600 of 600');
		expect(issue.body).toContain('https://pckt.sh/');
	});

	it('says when pckt.sh itself has no more, whatever our count', async () => {
		const { issues, warnOwner } = create();

		await warnOwner({ level: 'source_empty', searches: 4 });

		const [issue] = issues.open.mock.calls[0]!;
		expect(issue.title).toMatch(/no more credits/);
		expect(issue.body).toContain('4 of 600');
		// Neither would bring the searches back.
		expect(issue.body).not.toMatch(/leave the 31 days|search-quota/);
	});

	it('is not opened again while it is still open', async () => {
		const first = create();
		await first.warnOwner({ level: 'used_up', searches: 600 });
		const { title } = first.issues.open.mock.calls[0]![0];

		const { issues, warnOwner } = create([title]);
		await warnOwner({ level: 'used_up', searches: 600 });
		expect(issues.open).not.toHaveBeenCalled();
		await warnOwner({ level: 'running_low', searches: 480 });
		expect(issues.open).toHaveBeenCalledTimes(1);
	});
});
