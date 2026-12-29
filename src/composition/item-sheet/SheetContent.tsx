import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useMyProfile } from '@/modules/account';
import {
	BarcodeSearch,
	type FoundReference,
	SkuSearch,
} from '@/modules/catalog';
import {
	AddItemForm,
	EditItemForm,
	type Item,
	ItemDetails,
	useItems,
	useRemoveItem,
	WishButton,
	WishDetails,
} from '@/modules/collection';
import { toast } from '@/ui/toast';

import { neighboursOf } from './neighbours';
import { type StepNamed, useSheet } from './sheet';
import { SheetFooter } from './SheetFooter';
import { useLeaveForm } from './use-leave-form';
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

function Step() {
	const { t } = useTranslation();
	const { step, open, close, setHasUnsavedInput } = useSheet();
	const askToLeave = useLeaveForm();
	const removeItem = useRemoveItem();

	const backToStart = () => open({ name: 'waysToAdd' });
	const addByHand = (sku?: string) => open({ name: 'add', found: null, sku });
	/** A search may end once its screen is gone: what replaced it stays. */
	const unlessLeft =
		<Answer extends unknown[]>(goOn: (...answer: Answer) => void) =>
		(...answer: Answer) => {
			if (stepNow() === step) goOn(...answer);
		};
	const leaveTo = (goBack: () => void) =>
		askToLeave ? askToLeave(unlessLeft(goBack)) : goBack();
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

	switch (step?.name) {
		case 'waysToAdd':
			return (
				<WaysToAdd
					onSku={() => open({ name: 'sku' })}
					onBarcode={() => open({ name: 'barcode' })}
					onManually={() => addByHand()}
				/>
			);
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
				<BarcodeSearch
					onFound={addFound}
					onUnavailable={() => goOnByHand()}
					onBack={backToStart}
				/>
			);
		case 'add':
			return (
				<AddItemForm
					found={step.found}
					sku={step.sku}
					onAdded={(item) => {
						if (stepNow() === step) open({ name: 'item', item });
					}}
					onUnsavedInput={setHasUnsavedInput}
					onBack={() => leaveTo(backToStart)}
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
					onUnsavedInput={setHasUnsavedInput}
					onBack={() =>
						leaveTo(() => open({ ...step, name: 'item' }))
					}
				/>
			);
		case 'item':
			return <ItemStep step={step} />;
		case 'wish':
			return <WishStep step={step} />;
		default:
			return null;
	}
}

function ItemStep({ step }: { step: StepNamed<'item'> }) {
	const { open } = useSheet();
	const profile = useMyProfile();
	const { data: mine = [] } = useItems();

	// What the screen showed may have been edited since.
	// A shared link also hides what only the owner may see.
	const latest = (item: Item) =>
		mine.find(({ id }) => id === item.id) ?? item;
	const shown = (step.shown ?? mine).map(latest);
	const item = latest(step.item);
	const around = neighboursOf(shown, ({ id }) => id === item.id);

	return (
		<>
			<ItemDetails
				item={item}
				action={
					profile && (
						<WishButton referenceId={item.details.reference.id} />
					)
				}
			/>
			<SheetFooter
				onPrevious={() =>
					around && open({ ...step, item: around.previous })
				}
				onNext={() => around && open({ ...step, item: around.next })}
				onEdit={
					item.ownerId === profile?.id
						? () => open({ ...step, name: 'edit' })
						: undefined
				}
			/>
		</>
	);
}

function WishStep({ step }: { step: StepNamed<'wish'> }) {
	const { open } = useSheet();
	const profile = useMyProfile();
	const { id } = step.wish.reference;
	const around = neighboursOf(
		step.shown,
		({ reference }) => reference.id === id
	);

	return (
		<>
			<WishDetails
				wish={step.wish}
				action={profile && <WishButton referenceId={id} />}
			/>
			<SheetFooter
				onPrevious={() =>
					around && open({ ...step, wish: around.previous })
				}
				onNext={() => around && open({ ...step, wish: around.next })}
			/>
		</>
	);
}
