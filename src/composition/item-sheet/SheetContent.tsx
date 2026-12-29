import type { ReactNode } from 'react';

import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useMyProfile } from '@/modules/account';
import {
	BarcodeSearch,
	type FoundReference,
	SkuSearch,
	useIsSearchPaused,
} from '@/modules/catalog';
import {
	AddItemForm,
	EditItemForm,
	ItemDetails,
	useItems,
	useRemoveItem,
	WishButton,
	WishDetails,
} from '@/modules/collection';
import { toast } from '@/ui/toast';

import { neighboursOf } from './neighbours';
import { useSheet } from './sheet';
import { SheetFooter } from './SheetFooter';
import { WaysToAdd } from './WaysToAdd';

export function SheetContent() {
	const { step } = useSheet();

	return (
		step && (
			<View className="flex-1" testID="item-sheet">
				<Step />
			</View>
		)
	);
}

/** The sheet may be closed, or show something else, once a form is saved. */
const stepNow = () => useSheet.getState().step;

/** The tab bar opens the camera without passing by the ways to add. */
function UnlessPaused({
	children,
	instead,
}: {
	children: ReactNode;
	instead: ReactNode;
}) {
	return useIsSearchPaused() ? instead : children;
}

function Step() {
	const { t } = useTranslation();
	const { step, open, close } = useSheet();
	const profile = useMyProfile();
	const { data: mine = [] } = useItems();
	const removeItem = useRemoveItem();

	const backToStart = () => open({ name: 'waysToAdd' });
	const addByHand = (sku?: string) => open({ name: 'add', found: null, sku });
	/** A search may end once its screen is gone: what replaced it stays. */
	const unlessLeft =
		<Answer extends unknown[]>(goOn: (...answer: Answer) => void) =>
		(...answer: Answer) => {
			if (stepNow() === step) goOn(...answer);
		};
	const addFound = unlessLeft((found: FoundReference) =>
		open({ name: 'add', found })
	);
	const goOnByHand = unlessLeft((sku?: string) => {
		toast.info(
			t('collection.messages.noSearch.title'),
			t(
				sku
					? 'collection.messages.noSearch.withoutSku'
					: 'collection.messages.noSearch.description'
			)
		);
		addByHand(sku);
	});
	const wishButton = (referenceId: string) =>
		profile && <WishButton referenceId={referenceId} />;

	const ways = (
		<WaysToAdd
			onSku={() => open({ name: 'sku' })}
			onBarcode={() => open({ name: 'barcode' })}
			onManually={() => addByHand()}
		/>
	);

	switch (step?.name) {
		case 'waysToAdd':
			return ways;
		case 'sku':
			return (
				<SkuSearch
					onFound={addFound}
					onUnavailable={goOnByHand}
					onBack={backToStart}
				/>
			);
		case 'barcode':
			return (
				<UnlessPaused instead={ways}>
					<BarcodeSearch
						onFound={addFound}
						onUnavailable={() => goOnByHand()}
						onBack={backToStart}
					/>
				</UnlessPaused>
			);
		case 'add':
			return (
				<AddItemForm
					found={step.found}
					sku={step.sku}
					onAdded={(item) => {
						if (stepNow() === step) open({ name: 'item', item });
					}}
					onBack={backToStart}
				/>
			);
		case 'edit':
			return (
				<EditItemForm
					itemId={step.item.id}
					onEdited={(item) => {
						const now = stepNow();
						if (now && 'item' in now && now.item.id === item.id) {
							open({ ...step, name: 'item', item });
						}
					}}
					onRemove={() => removeItem(step.item.id, close)}
					onBack={() => open({ ...step, name: 'item' })}
				/>
			);
		case 'item': {
			// What the screen showed may have been edited since.
			const shown = (step.shown ?? mine).map(
				(item) => mine.find(({ id }) => id === item.id) ?? item
			);
			const { item } = step;
			const around = neighboursOf(shown, ({ id }) => id === item.id);
			return (
				<>
					<ItemDetails
						item={item}
						action={wishButton(item.details.reference.id)}
					/>
					<SheetFooter
						onPrevious={() =>
							around && open({ ...step, item: around.previous })
						}
						onNext={() =>
							around && open({ ...step, item: around.next })
						}
						onEdit={
							item.ownerId === profile?.id
								? () => open({ ...step, name: 'edit' })
								: undefined
						}
					/>
				</>
			);
		}
		case 'wish': {
			const { id } = step.wish.reference;
			const around = neighboursOf(
				step.shown,
				({ reference }) => reference.id === id
			);
			return (
				<>
					<WishDetails wish={step.wish} action={wishButton(id)} />
					<SheetFooter
						onPrevious={() =>
							around && open({ ...step, wish: around.previous })
						}
						onNext={() =>
							around && open({ ...step, wish: around.next })
						}
					/>
				</>
			);
		}
		default:
			return null;
	}
}
