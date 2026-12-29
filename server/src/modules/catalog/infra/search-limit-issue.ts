import type { Issues } from '../../../github/issues';
import {
	MONTHLY_SEARCHES,
	type SearchWarning,
	type WarnOwner,
} from '../domain/search-quota';

const LABEL = 'search-limit';

const TITLES: Record<SearchWarning['level'], string> = {
	running_low: 'The searches of the month are running low',
	used_up: 'The searches of the month are used up',
};

const EFFECTS: Record<SearchWarning['level'], string> = {
	running_low:
		'Nothing changes for the users yet. Once they are used up, only the sneakers already in the catalogue will be found.',
	used_up:
		'Only the sneakers already in the catalogue are found. The others are added by hand.',
};

/** Opens an issue that everyone can read, unless the same one is still open. */
export function openSearchLimitIssue(issues: Issues): WarnOwner {
	return async ({ level, searches }) => {
		const title = TITLES[level];
		if ((await issues.openTitles(LABEL)).includes(title)) return;

		await issues.open({
			title,
			body: [
				`${searches} of ${MONTHLY_SEARCHES} searches made over the last 31 days.`,
				EFFECTS[level],
				'They come back by themselves as the oldest ones leave the 31 days. To get more now, see the credits left on https://pckt.sh/ and the limit in `server/src/modules/catalog/domain/search-quota.ts`.',
				'Opened by the server. Close it once handled: another one opens if it happens again.',
			].join('\n\n'),
			labels: [LABEL],
		});
	};
}
