import { type ComponentRef, type ReactNode, useEffect, useRef } from 'react';

import {
	Controller,
	type UseFormReturn,
	useFormState,
	useWatch,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Text, type TextInput, View } from 'react-native';

import type { SizeUnit } from '@/kernel/shoe-size';
import { BRANDS, normalizeSku } from '@/modules/catalog';
import { usePreferences } from '@/platform/preferences/preferences';
import { toDollars, useFormatPrice } from '@/platform/preferences/price';
import { AppText } from '@/ui/AppText';
import { CheckBox } from '@/ui/form/CheckBox';
import { SelectField } from '@/ui/form/SelectField';
import { TextField } from '@/ui/form/TextField';

import type { ItemDraft } from '../../domain/new-item';
import { type ItemValues, toBrand } from './item-schema';

export type Field = Exclude<keyof ItemValues, 'photos'>;

const BRAND_OPTIONS = BRANDS.map(({ id, name }) => ({
	label: name,
	value: `${id}`,
}));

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

export type ItemFormApi = UseFormReturn<ItemValues, unknown, ItemDraft>;

type ItemFieldsProps = {
	form: ItemFormApi;
	unit: SizeUnit;
	/** Whether the owner can name the exact model with its SKU. */
	asksSku: boolean;
	/** One that a search left without an answer. */
	unansweredSku?: string;
	/** False when someone may have described this model already. */
	canDescribe: (model: ModelDraft) => boolean;
	/** The field that takes the keyboard, null when it closes. */
	onTyping: (field: Field | null) => void;
};

const FieldLabel = ({ children }: { children: ReactNode }) => (
	<Text className="text-base mt-2 text-ink">{children}</Text>
);

export function ItemFields({
	form,
	unit,
	asksSku,
	unansweredSku,
	canDescribe,
	onTyping,
}: ItemFieldsProps) {
	const { t } = useTranslation();
	const currency = usePreferences((preferences) => preferences.currency);
	const formatPrice = useFormatPrice();
	const { control } = form;
	const { field, textField } = useFieldProps(form, onTyping);
	const [isDeadstock, brandId, model, sku, isForWomen] = useWatch({
		control,
		name: ['isDeadstock', 'brandId', 'model', 'sku', 'isForWomen'],
	});
	useBestCondition(form);
	// A SKU names a model of the catalogue, which has its own description. Without an answer,
	// the model may have none.
	const namesModel = sku.trim() !== '' && normalizeSku(sku) !== unansweredSku;
	const isDescriptionOpen =
		!namesModel &&
		canDescribe({ brand: toBrand(brandId), model, isForWomen });
	const skuRef = useRef<ComponentRef<typeof TextInput>>(null);
	const sizeRef = useRef<ComponentRef<typeof TextInput>>(null);
	const conditionRef = useRef<ComponentRef<typeof TextInput>>(null);
	const pricePaidRef = useRef<ComponentRef<typeof TextInput>>(null);
	const descriptionRef = useRef<ComponentRef<typeof TextInput>>(null);

	return (
		<>
			<View className="gap-1">
				<FieldLabel>{t('collection.fields.model')}*</FieldLabel>
				<TextField
					{...textField('model')}
					placeholder="Air Max 1 x Patta"
					accessibilityLabel={t('collection.fields.model')}
					nextInputRef={asksSku ? skuRef : sizeRef}
					autoCapitalize="words"
					testID="model"
				/>
			</View>
			{asksSku && (
				<View className="gap-1">
					<FieldLabel>{t('collection.fields.sku')}</FieldLabel>
					<TextField
						{...textField('sku')}
						placeholder="CJ5482-100"
						accessibilityLabel={t('collection.fields.sku')}
						ref={skuRef}
						nextInputRef={sizeRef}
						autoCapitalize="characters"
						autoCorrect={false}
						testID="sku"
					/>
				</View>
			)}

			<View className="flex flex-row gap-1">
				<SelectField
					{...field('brandId')}
					placeholder={t('collection.modal.form.placeholders.brand')}
					options={[
						...BRAND_OPTIONS,
						{
							label: t('collection.modal.form.otherBrand'),
							value: '',
						},
					]}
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

				<View className="flex-row items-center w-full border-t-2 border-line">
					<View className="flex-1 flex-col items-center px-2 gap-1 border-r-2 border-line">
						<FieldLabel>{t('collection.fields.size')}*</FieldLabel>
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

					<View className="flex-1 flex-col items-center px-4 gap-1 border-r-2 border-line">
						<FieldLabel>
							{t('collection.fields.condition')}*
						</FieldLabel>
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
						<FieldLabel>
							{t('collection.fields.price_paid')}
						</FieldLabel>
						<TextField
							{...textField('pricePaid')}
							placeholder={formatPrice(toDollars(150, currency))}
							ref={pricePaidRef}
							nextInputRef={
								isDescriptionOpen ? descriptionRef : undefined
							}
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
				<AppText tone="ink-muted">
					{t(
						`collection.modal.descriptions.${namesModel ? 'skuDescription' : 'sharedDescription'}`
					)}
				</AppText>
			)}
		</>
	);
}

/** Never worn, so as good as it gets. */
function useBestCondition({ control, setValue }: ItemFormApi) {
	const isDeadstock = useWatch({ control, name: 'isDeadstock' });

	useEffect(() => {
		// biome-ignore lint/nursery/useReactCompiler: this is the form's own state, not one of React.
		if (isDeadstock) setValue('condition', '10');
	}, [isDeadstock, setValue]);
}

/** What each field needs from the form. */
function useFieldProps(
	{ control, clearErrors, trigger }: ItemFormApi,
	onTyping: ItemFieldsProps['onTyping']
) {
	const { errors } = useFormState({ control });

	const field = (name: Field) => ({
		name,
		control,
		error: errors[name]?.message,
		onFocus: () => clearErrors(name),
	});
	const textField = (name: Field) => ({
		...field(name),
		getFieldError: () => control.getFieldState(name).error?.message,
		onFocus: () => {
			onTyping(name);
			clearErrors(name);
		},
		onBlur: async () => {
			onTyping(null);
			await trigger(name);
		},
	});
	return { field, textField };
}
