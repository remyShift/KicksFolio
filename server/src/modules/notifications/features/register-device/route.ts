import { z } from 'zod';

import { PUSH_LANGUAGES } from '@/modules/notifications/domain/notifications';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import type { Devices } from '../../domain/devices';

const addressSchema = z.object({
	pushToken: z.string().regex(/^Expo(nent)?PushToken\[[\w-]{1,100}\]$/),
});

const deviceSchema = z.object({ language: z.enum(PUSH_LANGUAGES) });

export const registerDeviceRoutes = (devices: Devices): Route[] => [
	{
		method: 'put',
		path: '/devices/:pushToken',
		access: 'account',
		limit: { calls: 60, seconds: 3600 },
		handle: async (req, res, account) => {
			const { pushToken } = parse(addressSchema, req.params);
			const { language } = parse(deviceSchema, req.body);
			await devices.add(account.id, pushToken, language);
			res.status(204).end();
		},
	},
	{
		method: 'delete',
		path: '/devices/:pushToken',
		access: 'account',
		handle: async (req, res, account) => {
			const { pushToken } = parse(addressSchema, req.params);
			await devices.remove(account.id, pushToken);
			res.status(204).end();
		},
	},
];
