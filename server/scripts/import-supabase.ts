import { count, eq } from 'drizzle-orm';
import type { Pool } from 'pg';
import { z } from 'zod';

import type { Database } from '../src/database/database';
import {
	brands,
	collectionItems,
	itemPhotos,
	products,
	sneakerDetails,
	sneakerItemDetails,
	users,
	wishlistItems,
} from '../src/database/schema';

type Accounts = {
	/** The email of the owner in Supabase. */
	from: string;
	/** The email of the owner's new account, which must already exist. */
	to: string;
};

type OldSneaker = {
	id: string;
	brand_id: number;
	model: string;
	description: string | null;
	sku: string | null;
	gender: 'men' | 'women';
	image: unknown;
	created_at: Date;
};

type OldItem = {
	id: string;
	sneaker_id: string;
	condition: number;
	status: string;
	price_paid: string | null;
	estimated_value: string | null;
	size_eu: string;
	size_us: string;
	og_box: boolean | null;
	ds: boolean | null;
	images: string[] | null;
	created_at: Date;
};

type OldWish = { sneaker_id: string; created_at: Date };

/**
 * Copies the catalogue and the collection of one account from the old database.
 * Either everything is imported or nothing is. The other accounts are not read.
 * The files are not copied: a stored path is `<bucket>/<name>` of the old storage.
 */
export async function importFromSupabase(
	source: Pool,
	target: Database,
	accounts: Accounts
) {
	const old = await readSource(source, accounts.from);

	return target.transaction(async (transaction) => {
		const [owner] = await transaction
			.select({ id: users.id })
			.from(users)
			.where(eq(users.email, accounts.to));
		if (!owner) throw new Error('The new account does not exist.');

		const [existing] = await transaction
			.select({ products: count() })
			.from(products);
		if (existing?.products) {
			throw new Error('The new catalogue is not empty.');
		}

		const items = old.items.map((item) => toItem(item, owner.id));
		const photos = old.items.flatMap((item) => toPhotos(item, owner.id));
		const wishes = old.wishes.map((wish) => ({
			ownerId: owner.id,
			productId: wish.sneaker_id,
			addedAt: wish.created_at,
		}));

		// Those of the migrations give way to the old ones.
		await transaction.delete(brands);
		await transaction.insert(brands).values(old.brands);
		await transaction.insert(products).values(old.sneakers.map(toProduct));
		await transaction
			.insert(sneakerDetails)
			.values(old.sneakers.map(toSneakerDetails));
		// Drizzle refuses to insert an empty list.
		if (items.length) {
			await transaction.insert(collectionItems).values(items);
			await transaction
				.insert(sneakerItemDetails)
				.values(old.items.map(toSneakerItemDetails));
		}
		if (photos.length) await transaction.insert(itemPhotos).values(photos);
		if (wishes.length) {
			await transaction.insert(wishlistItems).values(wishes);
		}

		const expected = await countSource(source, accounts.from);
		const imported = {
			brands: await transaction.$count(brands),
			products: await transaction.$count(products),
			items: await transaction.$count(collectionItems),
			photos: await transaction.$count(itemPhotos),
			wishes: await transaction.$count(wishlistItems),
		};
		for (const [name, rows] of Object.entries(expected)) {
			const found = imported[name as keyof typeof imported];
			if (found !== rows) {
				throw new Error(`Expected ${rows} ${name}, found ${found}.`);
			}
		}
		return imported;
	});
}

async function readSource(source: Pool, email: string) {
	const accounts = await source.query<{ id: string }>(
		'select id from public.users where lower(email) = lower($1)',
		[email]
	);
	const [account] = accounts.rows;
	if (!account || accounts.rows.length > 1) {
		throw new Error(
			`Expected one old account, found ${accounts.rows.length}.`
		);
	}

	const oldBrands = await source.query<{ id: number; name: string }>(
		'select id, name from public.brands'
	);
	const oldSneakers = await source.query<OldSneaker>(
		`select id, brand_id, model, description, sku, gender, image, created_at
		from public.sneakers`
	);
	const oldItems = await source.query<OldItem>(
		`select c.id, sneaker_id, condition, lower(s.name) as status, price_paid,
			estimated_value, size_eu, size_us, og_box, ds, images, c.created_at
		from public.collections c
		join public.statuses s on s.id = c.status_id
		where user_id = $1`,
		[account.id]
	);
	// This column has no time zone: Supabase wrote it in UTC.
	const oldWishes = await source.query<OldWish>(
		`select sneaker_id, created_at at time zone 'utc' as created_at
		from public.wishlists where user_id = $1`,
		[account.id]
	);

	return {
		brands: oldBrands.rows,
		sneakers: oldSneakers.rows,
		items: oldItems.rows,
		wishes: oldWishes.rows,
	};
}

/** Counted by the old database, not from what was read. */
async function countSource(source: Pool, email: string) {
	const { rows } = await source.query<{
		brands: number;
		products: number;
		items: number;
		photos: number;
		wishes: number;
	}>(
		`with owner as (
			select id from public.users where lower(email) = lower($1)
		)
		select
			(select count(*) from public.brands)::int as brands,
			(select count(*) from public.sneakers)::int as products,
			(select count(*) from public.collections
				where user_id = (select id from owner))::int as items,
			(select coalesce(sum(cardinality(images)), 0) from public.collections
				where user_id = (select id from owner))::int as photos,
			(select count(*) from public.wishlists
				where user_id = (select id from owner))::int as wishes`,
		[email]
	);
	return rows[0]!;
}

function toProduct(sneaker: OldSneaker): typeof products.$inferInsert {
	return {
		id: sneaker.id,
		brandId: sneaker.brand_id,
		model: sneaker.model.trim(),
		description: sneaker.description?.trim() || null,
		createdAt: sneaker.created_at,
		...toImage(sneaker.image),
	};
}

function toSneakerDetails(
	sneaker: OldSneaker
): typeof sneakerDetails.$inferInsert {
	return {
		productId: sneaker.id,
		sku: sneaker.sku?.trim().toUpperCase() || null,
		gender: sneaker.gender,
	};
}

function toItem(
	item: OldItem,
	ownerId: string
): typeof collectionItems.$inferInsert {
	return {
		id: item.id,
		ownerId,
		productId: item.sneaker_id,
		condition: item.condition,
		status: toStatus(item.status),
		pricePaid: toAmount(item.price_paid),
		estimatedValue: toAmount(item.estimated_value),
		addedAt: item.created_at,
	};
}

function toSneakerItemDetails(
	item: OldItem
): typeof sneakerItemDetails.$inferInsert {
	return {
		itemId: item.id,
		sizeEu: Number(item.size_eu),
		sizeUs: Number(item.size_us),
		hasOriginalBox: item.og_box ?? false,
		isDeadstock: item.ds ?? false,
	};
}

function toPhotos(
	item: OldItem,
	ownerId: string
): (typeof itemPhotos.$inferInsert)[] {
	return (item.images ?? []).map((image, position) => {
		const { imagePath } = toImage(image);
		if (!imagePath) throw new Error(`Item ${item.id}: photo not stored.`);
		return { ownerId, itemId: item.id, path: imagePath, position };
	});
}

function toStatus(name: string) {
	const status = collectionItems.status.enumValues.find((s) => s === name);
	if (!status) throw new Error(`Unknown status: ${name}.`);
	return status;
}

/** The old app wrote 0 when the owner left the field empty. */
function toAmount(amount: string | null) {
	return Math.round(Number(amount ?? 0) * 100) / 100 || null;
}

const STORAGE = '/storage/v1/object/public/';

/**
 * An image is `{ uri }`, sometimes encoded in JSON a second time. The app also reads
 * older shapes, but a count over the whole database found none of them. If one is
 * there on the day of the import, it stops rather than losing a photo.
 */
function toImage(image: unknown): {
	imagePath: string | null;
	imageUrl: string | null;
} {
	if (image === null) return { imagePath: null, imageUrl: null };

	const { uri } = readImage(image);
	const url = new URL(uri);
	return url.pathname.startsWith(STORAGE)
		? {
				imagePath: decodeURIComponent(
					url.pathname.slice(STORAGE.length)
				),
				imageUrl: null,
			}
		: { imagePath: null, imageUrl: uri };
}

const imageSchema = z.object({ uri: z.url() });

function readImage(image: unknown) {
	try {
		return imageSchema.parse(
			typeof image === 'string' ? JSON.parse(image) : image
		);
	} catch (cause) {
		throw new Error('An image has an unknown shape.', { cause });
	}
}
