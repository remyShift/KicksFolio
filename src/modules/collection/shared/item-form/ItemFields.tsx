import { type ComponentRef, useEffect, useRef } from 'react';

import {
	Controller,
	type UseFormReturn,
	useFormState,
	useWatch,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Text, type TextInput, View } from 'react-native';

import type { SizeUnit } from '@/kernel/shoe-size';
import { BRANDS } from '@/modules/catalog';
import { CheckBox } from '@/ui/form/CheckBox';
import { SelectField } from '@/ui/form/SelectField';
import { TextField } from '@/ui/form/TextField';

import type { ItemDraft } from '../../domain/new-item';
import { type ItemValues, toBrand } from './item-schema';

export type Field = Exclude<keyof ItemValues, 'photos'>;

const BRAND_OPTIONS = [
	...BRANDS.map(({ id, name }) => ({ label: name, value: `${id}` })),
	{ label: 'Other', value: '' },
];

const STATUS_OPTIONS = [
	{ label: 'Stocking', value: 'stocking' },
	{ label: 'Rocking', value: 'rocking' },
	{ label: 'Selling', value: 'selling' },
];

const CHECK_BOXES = [
	{ name: 'hasOriginalBox', label: 'OG Box ?' },
	{ name: 'isDeadstock', label: 'Deadstock ?' },
	{ name: 'isForWomen', label: 'WMNS ?' },
] as const;

export type ModelDraft = Pick<ItemDraft, 'brand' | 'model' | 'isForWomen'>;

type ItemFieldsProps = {
	form: UseFormReturn<ItemValues, unknown, ItemDraft>;
	unit: SizeUnit;
	/** Whether the owner can name the exact model with its SKU. */
	asksSku: boolean;
	/** False when someone may have described this model already. */
	canDescribe: (model: ModelDraft) => boolean;
	/** The field that takes the keyboard, null when it closes. */
	onTyping: (field: Field | null) => void;
};

export function ItemFields({
	form,
	unit,
	asksSku,
	canDescribe,
	onTyping,
}: ItemFieldsProps) {
	const { t } = useTranslation();
	const { control, clearErrors, setValue, trigger } = form;
	const { errors } = useFormState({ control });
	const [isDeadstock, brandId, model, sku, isForWomen] = useWatch({
		control,
		name: ['isDeadstock', 'brandId', 'model', 'sku', 'isForWomen'],
	});
	// A SKU names a model of the catalogue, which has its own description.
	const isDescriptionOpen =
		!sku.trim() &&
		canDescribe({ brand: toBrand(brandId), model, isForWomen });
	const skuRef = useRef<ComponentRef<typeof TextInput>>(null);
	const sizeRef = useRef<ComponentRef<typeof TextInput>>(null);
	const conditionRef = useRef<ComponentRef<typeof TextInput>>(null);
	const pricePaidRef = useRef<ComponentRef<typeof TextInput>>(null);
	const descriptionRef = useRef<ComponentRef<typeof TextInput>>(null);

	// Never worn, so as good as it gets.
	useEffect(() => {
		if (isDeadstock) setValue('condition', '10');
	}, [isDeadstock, setValue]);

	const field = (name: Field) => ({
		name,
		control,
		error: errors[name]?.message,
		onFocus: () => {
			onTyping(name);
			clearErrors(name);
		},
	});
	const textField = (name: Field) => ({
		...field(name),
		getFieldError: () => control.getFieldState(name).error?.message,
		onBlur: async () => {
			onTyping(null);
			await trigger(name);
		},
	});

	return (
		<>
			<TextField
				{...textField('model')}
				placeholder="Air Max 1 x Patta"
				nextInputRef={asksSku ? skuRef : sizeRef}
				autoCapitalize="words"
				testID="model"
			/>
			{asksSku && (
				<TextField
					{...textField('sku')}
					placeholder={t('collection.modal.form.placeholders.sku')}
					ref={skuRef}
					nextInputRef={sizeRef}
					autoCapitalize="characters"
					autoCorrect={false}
					testID="sku"
				/>
			)}

			<View className="flex flex-row gap-1">
				<SelectField
					{...field('brandId')}
					placeholder={t('collection.modal.form.placeholders.brand')}
					options={BRAND_OPTIONS}
					testID="brand"
				/>
				<SelectField
					{...field('status')}
					placeholder={t('collection.modal.form.placeholders.status')}
					options={STATUS_OPTIONS}
					testID="status"
				/>
			</View>

			<View>
				<View className="w-full flex-row items-center gap-2">
					{CHECK_BOXES.map(({ name, label }) => (
						<View key={name} className="flex-1 items-center p-2">
							<Controller
								control={control}
								name={name}
								render={({ field: { value, onChange } }) => (
									<CheckBox
										label={label}
										isChecked={value}
										onChange={onChange}
										testID={`${name}-checkbox`}
									/>
								)}
							/>
						</View>
					))}
				</View>

				<View className="flex-row items-center w-full border-t-2 border-gray-200">
					<View className="flex-1 flex-col items-center px-2 gap-1 border-r-2 border-gray-200">
						<Text className="text-base font-open-sans-semibold mt-2 text-gray-900">
							{t('collection.fields.size')}*
						</Text>
						<TextField
							{...textField('size')}
							placeholder={unit === 'EU' ? '43' : '9.5'}
							ref={sizeRef}
							nextInputRef={
								isDeadstock ? pricePaidRef : conditionRef
							}
							keyboardType="numeric"
							testID="size"
						/>
					</View>

					<View className="flex-1 flex-col items-center px-4 gap-1 border-r-2 border-gray-200">
						<Text className="text-base font-open-sans-semibold mt-2 text-gray-900">
							{t('collection.fields.condition')}*
						</Text>
						<TextField
							{...textField('condition')}
							placeholder="9"
							ref={conditionRef}
							nextInputRef={pricePaidRef}
							keyboardType="numeric"
							editable={!isDeadstock}
							testID="condition"
						/>
					</View>

					<View className="flex-1 flex-col items-center px-4 gap-1">
						<Text className="text-base font-open-sans-semibold mt-2 text-gray-900">
							{t('collection.fields.price_paid')}
						</Text>
						<TextField
							{...textField('pricePaid')}
							placeholder="150€"
							ref={pricePaidRef}
							nextInputRef={descriptionRef}
							keyboardType="numeric"
							testID="price"
						/>
					</View>
				</View>
			</View>

			<TextField
				{...textField('description')}
				placeholder={t(
					'collection.modal.form.placeholders.description'
				)}
				ref={descriptionRef}
				multiline
				scrollEnabled
				editable={isDescriptionOpen}
				testID="description"
			/>
			{!isDescriptionOpen && (
				<Text className="font-open-sans text-sm text-gray-500">
					{t('collection.modal.descriptions.sharedDescription')}
				</Text>
			)}
		</>
	);
}
