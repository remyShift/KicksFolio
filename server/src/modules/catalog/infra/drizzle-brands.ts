import { ne } from 'drizzle-orm';

import type { Database, Transaction } from '../../../database/database';
import type { Brands } from '../domain/brands';
import { OTHER_BRAND_ID } from '../domain/references';
import { brands } from './schema';

export const createDrizzleBrands = (
	database: Database | Transaction
): Brands => ({
	list: () =>
		database.select().from(brands).where(ne(brands.id, OTHER_BRAND_ID)),
});
