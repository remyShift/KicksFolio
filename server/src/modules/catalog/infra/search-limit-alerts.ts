import type { SendEmail } from '../../../email/send-email';
import type { Issues } from '../../../github/issues';
import {
	MONTHLY_CALLS,
	type SearchWarning,
	type WarnOwner,
} from '../domain/search-quota';

const LABEL = 'search-limit';
const CONTACT = 'contact@kicksfolio.com';

const ONLY_CATALOG =
	'Only the sneakers already in the catalogue are found. The others are added by hand.';

const EFFECTS: Record<SearchWarning['level'], string> = {
	running_low:
		'Nothing changes for the users yet. Once they are used up, only the sneakers already in the catalogue will be found.',
	used_up: ONLY_CATALOG,
	source_empty: ONLY_CATALOG,
};

const OUR_LIMIT =
	'They come back by themselves as the oldest ones leave the 31 days. To get more now, see the credits left on https://pckt.sh/ and the limit in `server/src/modules/catalog/domain/search-quota.ts`.';

const WHAT_TO_DO: Record<SearchWarning['level'], string> = {
	running_low: OUR_LIMIT,
	used_up: OUR_LIMIT,
	source_empty:
		'They come back when pckt.sh gives the credits of the next month, or once some are bought on https://pckt.sh/. Something else may be using the key if we made few calls.',
};

const explain = ({ level, calls }: SearchWarning) =>
	[
		`${calls} of ${MONTHLY_CALLS} calls to pckt.sh made over the last 31 days.`,
		EFFECTS[level],
		WHAT_TO_DO[level],
	].join('\n\n');

/** Opens an issue that everyone can read, unless the same one is still open. */
export function openSearchLimitIssue(issues: Issues): WarnOwner {
	return async (warning) => {
		const title = titleOf(warning);
		if ((await issues.openTitles(LABEL)).includes(title)) return;

		await issues.open({
			title,
			body: `${explain(warning)}\n\nOpened by the server. Close it once handled: another one opens if it happens again.`,
			labels: [LABEL],
		});
	};
}

export function emailSearchLimit(sendEmail: SendEmail): WarnOwner {
	return (warning) =>
		sendEmail({
			to: CONTACT,
			subject: `KicksFolio: ${titleOf(warning)}`,
			text: explain(warning),
		});
}

function titleOf(warning: SearchWarning): string {
	if (warning.level === 'running_low') {
		return `${warning.percent}% of the searches of the month are used`;
	}
	return warning.level === 'used_up'
		? 'The searches of the month are used up'
		: 'pckt.sh has no more credits';
}
