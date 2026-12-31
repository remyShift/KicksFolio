import { checkServer } from './check-server';

/** Never the real one: a sneaker that it does not know spends a search there. */
const SERVER_OF_TEST =
	'https://kicksfolio-api-git-env-test-remyshifts-projects.vercel.app';

try {
	await checkServer(SERVER_OF_TEST);
	console.log('The server of test works.');
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
}
