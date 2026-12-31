import type { SendEmail } from '../../../email/send-email';
import type { Issues } from '../../../github/issues';
import { emailSearchLimit, openSearchLimitIssue } from './search-limit-alerts';

const create = (openTitles: string[] = []) => {
	const issues = {
		open: vi.fn<Issues['open']>(async () => 1),
		openTitles: vi.fn<Issues['openTitles']>(async () => openTitles),
	};
	return { issues, warnOwner: openSearchLimitIssue(issues) };
};

describe('the issue about the searches', () => {
	it('says how much of them is used', async () => {
		const { issues, warnOwner } = create();

		await warnOwner({ level: 'running_low', percent: 75, calls: 600 });

		const [issue] = issues.open.mock.calls[0]!;
		expect(issue.title).toContain('75%');
		expect(issue.body).toContain('600 of 800');
		expect(issue.labels).toEqual(['search-limit']);
	});

	it('says that they are used up, and what still works', async () => {
		const { issues, warnOwner } = create();

		await warnOwner({ level: 'used_up', calls: 800 });

		const [issue] = issues.open.mock.calls[0]!;
		expect(issue.title).toMatch(/used up/);
		expect(issue.body).toContain('800 of 800');
		expect(issue.body).toContain('https://pckt.sh/');
	});

	it('says when pckt.sh itself has no more, whatever our count', async () => {
		const { issues, warnOwner } = create();

		await warnOwner({ level: 'source_empty', calls: 4 });

		const [issue] = issues.open.mock.calls[0]!;
		expect(issue.title).toMatch(/no more credits/);
		expect(issue.body).toContain('4 of 800');
		// Neither would bring the searches back.
		expect(issue.body).not.toMatch(/leave the 31 days|search-quota/);
	});

	it('is not opened again while it is still open', async () => {
		const first = create();
		await first.warnOwner({ level: 'used_up', calls: 800 });
		const { title } = first.issues.open.mock.calls[0]![0];

		const { issues, warnOwner } = create([title]);
		await warnOwner({ level: 'used_up', calls: 800 });
		expect(issues.open).not.toHaveBeenCalled();
		await warnOwner({ level: 'running_low', percent: 80, calls: 640 });
		expect(issues.open).toHaveBeenCalledTimes(1);
	});
});

describe('the email about the searches', () => {
	it('says the same as the issue, to the owner', async () => {
		const sendEmail = vi.fn<SendEmail>(async () => {});

		const warnOwner = emailSearchLimit(sendEmail);
		await warnOwner({ level: 'running_low', percent: 90, calls: 720 });

		expect(sendEmail).toHaveBeenCalledExactlyOnceWith({
			to: 'contact@kicksfolio.com',
			subject: 'KicksFolio: 90% of the searches of the month are used',
			text: expect.stringContaining('720 of 800'),
		});
	});
});
