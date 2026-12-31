import { readConfig } from './config';

const LOCAL = {
	KICKSFOLIO_DATABASE_URL: 'postgres://localhost/kicksfolio',
	BETTER_AUTH_URL: 'http://localhost:3000',
	BETTER_AUTH_SECRET: 'only-for-tests-7f3a9c51e8d24b06a1',
	FILES_URL: 'http://localhost:3000/files',
	FILES_FOLDER: '.files',
};

it('refuses the key of pckt.sh on a server that searches recorded sneakers', () => {
	const both = { ...LOCAL, SNEAKER_SOURCE: 'recorded', PCKT_API_KEY: 'key' };

	expect(() => readConfig(both)).toThrow('PCKT_API_KEY');
});
