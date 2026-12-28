export type Email = { to: string; subject: string; text: string };

/** Never fails: the account is already created, or nobody must learn whether it exists. */
export type SendEmail = (email: Email) => Promise<void>;

const RESEND = 'https://api.resend.com/emails';

/** `from` is an address of a domain verified at Resend. */
export function sendWithResend(
	{ apiKey, from }: { apiKey: string; from: string },
	url = RESEND
): SendEmail {
	return async (email) => {
		try {
			const response = await fetch(url, {
				method: 'POST',
				headers: {
					authorization: `Bearer ${apiKey}`,
					'content-type': 'application/json',
				},
				body: JSON.stringify({ from, ...email }),
				signal: AbortSignal.timeout(10_000),
			});
			if (!response.ok) {
				throw new Error(`Resend answered ${response.status}`);
			}
		} catch (error) {
			console.error(error);
		}
	};
}

/** To work locally. Never on a real server: the links in an email open an account. */
export const printEmail: SendEmail = async ({ subject, text }) => {
	console.info(`${subject}\n\n${text}`);
};

/** Without a key. */
export const sendNoEmail: SendEmail = async () => {
	console.error('An email was not sent: RESEND_API_KEY is missing.');
};
