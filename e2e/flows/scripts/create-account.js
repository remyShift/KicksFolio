// Creates an account on the local server, with a pair when OWNED_SKU is set:
// the sneaker of e2e/seed.sql with this SKU, whose model is OWNED_MODEL.
const PASSWORD = 'Paper-runner-1';
const id = Math.random().toString(36).slice(2, 10);
const email = `ada-${id}@example.com`;
const username = `ada_${id}`;

function call(method, path, body, cookie) {
	const response = http.request(SERVER_URL + path, {
		method,
		headers: {
			'content-type': 'application/json',
			// As the app does, see src/platform/server.ts.
			'expo-origin': 'kicksfolio://',
			...(cookie && { cookie }),
		},
		body: JSON.stringify(body),
	});
	if (!response.ok) {
		throw new Error(
			`${method} ${path}: ${response.status} ${response.body}`
		);
	}
	return response;
}

const { headers } = call('POST', '/api/auth/sign-up/email', {
	email,
	password: PASSWORD,
	name: '',
});
const [cookie] = /better-auth\.session_token=[^;,\s]+/.exec(
	headers['set-cookie']
);
call(
	'PUT',
	'/v1/me/profile',
	{
		username,
		size: 9.5,
		sizeUnit: 'US',
		instagramUsername: null,
		isInstagramVisible: false,
	},
	cookie
);

if (typeof OWNED_SKU !== 'undefined') {
	call(
		'POST',
		'/v1/items',
		{
			condition: 8,
			status: 'rocking',
			pricePaid: 120,
			estimatedValue: 240,
			photos: [],
			details: {
				size: { EU: 43, US: 9.5 },
				hasOriginalBox: true,
				isDeadstock: false,
				reference: {
					brand: { id: 1 },
					model: OWNED_MODEL,
					sku: OWNED_SKU,
					gender: 'men',
					description: null,
				},
			},
		},
		cookie
	);
}

output.account = { email, username, password: PASSWORD };
