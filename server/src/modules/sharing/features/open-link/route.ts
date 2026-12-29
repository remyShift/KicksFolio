import { z } from 'zod';

import { languageFrom } from '../../../../http/language';
import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import { BusinessError } from '../../../../kernel/business-error';
import { openLink } from './open-link';
import { missingSharePage, sharePage } from './page';

const addressSchema = z.object({ token: z.string().max(100) });

type Ports = Parameters<typeof openLink>[0];

/** For a browser. Outside /v1, at the address that the app puts in a link. */
export function sharePageRoute(ports: Ports): Route {
	const open = openLink(ports);

	return {
		method: 'get',
		path: '/shared.html',
		access: 'public',
		limit: { calls: 60, seconds: 60 },
		handle: async (req, res) => {
			const language = languageFrom(req.get('accept-language'));
			const address = addressSchema.safeParse(req.query);
			const collection =
				address.success && (await open(address.data.token));

			res.set({
				'content-security-policy':
					"default-src 'none'; img-src *; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
				// The token is in the address: nobody else must read it there.
				'referrer-policy': 'no-referrer',
				'x-robots-tag': 'noindex',
				'cache-control': 'no-store',
				vary: 'accept-language',
			}).type('html');
			if (!collection) {
				res.status(404).send(missingSharePage(language));
				return;
			}
			const { token } = address.data;
			res.send(sharePage(collection, { token, language }));
		},
	};
}

/** For the app. */
export function openLinkRoute(ports: Ports): Route {
	const open = openLink(ports);

	return {
		method: 'get',
		path: '/share-links/:token',
		access: 'public',
		limit: { calls: 60, seconds: 60 },
		handle: async (req, res) => {
			const { token } = parse(addressSchema, req.params);
			const collection = await open(token);
			if (!collection) {
				throw new BusinessError('not_found', 'No such link.');
			}
			res.json(collection);
		},
	};
}
