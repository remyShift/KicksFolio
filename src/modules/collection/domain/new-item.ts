import { type Gender, type SizeUnit, toBothUnits } from '@/kernel/shoe-size';
import { type Brand, BRANDS } from '@/modules/catalog/domain/brand';
import {
	isMisspelling,
	type Reference,
} from '@/modules/catalog/domain/reference';
import type { FoundReference } from '@/modules/catalog/domain/reference-search';

import type { Item, SneakerDetails } from './item';

/** An item to add. The repository gives the rest, and finds or creates its reference. */
export type NewItem = Omit<
	Item,
	'id' | 'ownerId' | 'addedAt' | 'photos' | 'details'
> & {
	/** Where the photos are on the device. */
	photos: string[];
	details: Omit<SneakerDetails, 'reference'> & {
		reference: NewReference;
	};
};

export type NewReference = Omit<Reference, 'id' | 'gender'> & {
	gender: Gender;
};

/** What the owner tells about a sneaker to add. */
export type ItemDraft = {
	brand: Brand | null;
	model: string;
	size: { value: number; unit: SizeUnit };
	isForWomen: boolean;
	condition: number;
	status: Item['status'];
	pricePaid: number | null;
	note: string | null;
	hasOriginalBox: boolean;
	isDeadstock: boolean;
	/** The SKU that the owner typed, to search before adding. */
	typedSku: string | null;
	/** The photos of the owner, and the picture of the search when they kept it. */
	pictures: string[];
	/** Null when the owner typed everything. */
	found: Pick<
		FoundReference,
		| 'brand'
		| 'model'
		| 'sku'
		| 'gender'
		| 'imageUrl'
		| 'estimatedValue'
		| 'description'
	> | null;
};

/** The descriptions of the catalogue come with HTML tags. Null when nothing is left. */
export function plainDescription(description: string | null): string | null {
	return (
		description
			?.replace(/<br\s*\/?>/gi, '\n')
			.replace(/<[^>]*>/g, '')
			.trim() || null
	);
}

export const genderOf = (isForWomen: boolean): Gender =>
	isForWomen ? 'women' : 'men';

/** Whether the owner names another brand or model, and did not just correct the name. */
export function namesAnotherModel(
	{ brand, model }: Pick<Reference, 'brand' | 'model'>,
	draft: Pick<ItemDraft, 'brand' | 'model'>
): boolean {
	return (
		knownBrandId(draft.brand) !== knownBrandId(brand) ||
		!isMisspelling(draft.model, model)
	);
}

/** Null for every brand the app does not know. */
function knownBrandId(brand: Brand | null): number | null {
	return BRANDS.find(({ id }) => id === brand?.id)?.id ?? null;
}

/** Throws when the size does not exist. */
export function toNewItem(draft: ItemDraft): NewItem {
	const { found, pictures } = draft;
	const gender = genderOf(draft.isForWomen);
	const size = toBothUnits(draft.size.value, gender, draft.size.unit);
	const imageUrl =
		pictures.find((picture) => picture === found?.imageUrl) ?? null;
	// A SKU names a model for men or for women: with the other one ticked, the
	// owner talks about another sneaker, and gets a reference of its own.
	const sameModel = !found?.gender || found.gender === gender ? found : null;

	return {
		condition: draft.condition,
		status: draft.status,
		pricePaid: draft.pricePaid,
		note: draft.note,
		estimatedValue: sameModel?.estimatedValue ?? null,
		photos: pictures.filter((picture) => picture !== imageUrl),
		details: {
			size: { EU: size.eu, US: size.us },
			hasOriginalBox: draft.hasOriginalBox,
			isDeadstock: draft.isDeadstock,
			reference: {
				brand: draft.brand,
				model: draft.model,
				sku: sameModel?.sku ?? null,
				gender,
				// Everyone will read it: not the one of another model.
				description:
					sameModel && !namesAnotherModel(sameModel, draft)
						? sameModel.description
						: null,
				imageUrl,
			},
		},
	};
}
