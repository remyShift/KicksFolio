import { waitUntil } from '@vercel/functions';

import { createRemoveFilesOf } from './composition/remove-files-of';
import { createPages, createRoutes } from './composition/routes';
import { readConfig } from './config';
import { createApp } from './create-app';
import { createCountWithin } from './database/count-within';
import { openDatabase } from './database/database';
import { printEmail, sendNoEmail, sendWithResend } from './email/send-email';
import { createBlobFiles, createFolderFiles } from './files/files';
import { githubIssues } from './github/issues';
import { CLIENT_IP_HEADER } from './http/rate-limit';
import { createAuth } from './modules/account/infra/better-auth/auth';
import {
	inBackground,
	oncePerDay,
	withinMonthlyQuota,
} from './modules/catalog';
import { createDrizzleSearchCount } from './modules/catalog/infra/drizzle-search-count';
import { noSource } from './modules/catalog/infra/no-source';
import { createPckt } from './modules/catalog/infra/pckt';
import { RECORDED_SNEAKERS } from './modules/catalog/infra/recorded-sneakers';
import { createRecordedSource } from './modules/catalog/infra/recorded-source';
import { openSearchLimitIssue } from './modules/catalog/infra/search-limit-issue';
import { createExpoPush } from './modules/notifications/infra/expo-push';
import {
	openIssuesWith,
	openNoIssue,
} from './modules/support/infra/github-issues';

const config = readConfig(process.env);
const database = openDatabase(config.KICKSFOLIO_DATABASE_URL);
const { FILES_URL, FILES_FOLDER, BLOB_STORE_ID } = config;
const files = FILES_FOLDER
	? createFolderFiles(FILES_URL, FILES_FOLDER)
	: createBlobFiles(FILES_URL, BLOB_STORE_ID!);
const countWithin = createCountWithin(database);
const issues =
	config.GITHUB_ISSUES_TOKEN && githubIssues(config.GITHUB_ISSUES_TOKEN);
const warnOwner =
	issues && oncePerDay(openSearchLimitIssue(issues), countWithin);
const onlineSource = config.PCKT_API_KEY
	? withinMonthlyQuota(
			createPckt(config.PCKT_API_KEY),
			createDrizzleSearchCount(database),
			warnOwner ? inBackground(warnOwner, waitUntil) : async () => {}
		)
	: noSource;
const source =
	config.SNEAKER_SOURCE === 'recorded'
		? createRecordedSource(RECORDED_SNEAKERS)
		: onlineSource;
const openIssue = issues ? openIssuesWith(issues) : openNoIssue;
const { RESEND_API_KEY, EMAIL_FROM, BETTER_AUTH_URL } = config;
const isLocal = new URL(BETTER_AUTH_URL).hostname === 'localhost';
const sendWithoutResend = isLocal ? printEmail : sendNoEmail;
const sendEmail =
	RESEND_API_KEY && EMAIL_FROM
		? sendWithResend({ apiKey: RESEND_API_KEY, from: EMAIL_FROM })
		: sendWithoutResend;
const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = config;
const google =
	GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
		? { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET }
		: undefined;
const auth = createAuth({
	database,
	url: BETTER_AUTH_URL,
	secret: config.BETTER_AUTH_SECRET,
	clientIpHeader: CLIENT_IP_HEADER,
	beforeDelete: createRemoveFilesOf({ database, files }),
	sendEmail,
	google,
});

createApp({
	auth,
	countWithin,
	routes: createRoutes({
		database,
		files,
		source,
		countWithin,
		openIssue,
		sendPush: createExpoPush(),
	}),
	pages: createPages({ database, files }),
	filesFolder: FILES_FOLDER,
}).listen(config.PORT);
