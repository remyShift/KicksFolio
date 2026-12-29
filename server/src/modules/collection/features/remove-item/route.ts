import { z } from 'zod';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import { type Files, forgetFiles } from '../../../../kernel/files';
import type { Items } from '../../domain/items';

const addressSchema = z.object({ itemId: z.uuid() });

export const removeItemRoute = ({
	items,
	files,
}: {
	items: Items;
	files: Pick<Files, 'remove'>;
}): Route => ({
	method: 'delete',
	path: '/items/:itemId',
	access: 'account',
	handle: async (req, res, account) => {
		const { itemId } = parse(addressSchema, req.params);
		await forgetFiles(files, await items.remove(account.id, itemId));
		res.status(204).end();
	},
});
