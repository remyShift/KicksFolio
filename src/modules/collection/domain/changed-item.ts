import { type SizeUnit, toBothUnits } from '@/kernel/shoe-size';
import { type Brand, BRANDS } from '@/modules/catalog/domain/brand';
import {
	isMisspelling,
	type Reference,
} from '@/modules/catalog/domain/reference';

import type { Item, Photo, SneakerDetails } from './item';
import {
	genderOf,
	type ItemDraft,
	type NewReference,
	plainDescription,
} from './new-item';

/** An item as its owner changed it. A reference without an id is to find or to create. */
export type ChangedItem = Omit<Item, 'photos' | 'details'> & {
	/** A new photo is only an address, on the device or on the web. */
	photos: (Photo | string)[];
	details: Omit<SneakerDetails, 'reference'> & {
		reference: Reference | NewReference;
	};
};

/** Null for every brand the app does not know. */
function knownBrandId(brand: Brand | null): number | null {
	return BRANDS.find(({ id }) => id === brand?.id)?.id ?? null;
}

const isForWomen = ({ details }: Item) => details.reference.gender === 'women';

/** Whether the owner now talks about another sneaker, and did not just correct its name. */
export function isAnotherModel(
	item: Item,
	draft: Pick<ItemDraft, 'brand' | 'model' | 'isForWomen'>
): boolean {
	const { brand, model } = item.details.reference;
	return (
		knownBrandId(draft.brand) !== knownBrandId(brand) ||
		!isMisspelling(draft.model, model) ||
		draft.isForWomen !== isForWomen(item)
	);
}

/** Whether saving takes away what is only true of the previous model. */
export function losesValue(
	item: Item,
	draft: Parameters<typeof isAnotherModel>[1]
): boolean {
	const { sku } = item.details.reference;
	return (
		(sku !== null || item.estimatedValue !== null) &&
		isAnotherModel(item, draft)
	);
}

/** Whether the item already has this size, which may be missing from the chart. */
export function isSizeOf(
	item: Item,
	size: { size: number; unit: SizeUnit; isForWomen: boolean }
): boolean {
	return (
		item.details.size[size.unit] === size.size &&
		size.isForWomen === isForWomen(item)
	);
}

function changeSize(item: Item, { size, isForWomen }: ItemDraft) {
	const { value, unit } = size;
	if (isSizeOf(item, { size: value, unit, isForWomen })) {
		return item.details.size;
	}
	const gender = genderOf(isForWomen);
	const { eu, us } = toBothUnits(value, gender, unit);
	return { EU: eu, US: us };
}

/**
 * Everyone shares the references. So the owner never changes one: a corrected name is for their
 * item only, and another model moves it to another reference.
 * Throws when the size does not exist.
 */
export function changeItem(item: Item, draft: ItemDraft): ChangedItem {
	const { reference } = item.details;
	const photos = draft.pictures.map(
		(picture) => item.photos.find(({ url }) => url === picture) ?? picture
	);
	const changed = {
		...item,
		condition: draft.condition,
		status: draft.status,
		pricePaid: draft.pricePaid,
	};
	const details = {
		size: changeSize(item, draft),
		hasOriginalBox: draft.hasOriginalBox,
		isDeadstock: draft.isDeadstock,
	};

	if (!isAnotherModel(item, draft)) {
		return {
			...changed,
			photos,
			details: {
				...details,
				reference: { ...reference, model: draft.model },
			},
		};
	}

	return {
		...changed,
		// It was the one of the previous model.
		estimatedValue: null,
		// The item keeps the picture its owner was used to.
		photos: reference.imageUrl ? [reference.imageUrl, ...photos] : photos,
		details: {
			...details,
			reference: {
				brand: draft.brand,
				model: draft.model,
				// It was the one of the previous model.
				sku: null,
				gender: genderOf(draft.isForWomen),
				// Everyone will read it: not the one of the previous model.
				description:
					draft.description ===
					plainDescription(reference.description)
						? null
						: draft.description,
				imageUrl: null,
			},
		},
	};
}
