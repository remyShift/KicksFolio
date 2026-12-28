import { type ComponentRef, useEffect, useRef } from 'react';

import {
	Controller,
	type UseFormReturn,
	useFormState,
	useWatch,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Text, type TextInput, View } from 'react-native';

import CheckBoxInput from '@/components/ui/inputs/CheckBoxInput';
import FormSelectInput from '@/components/ui/inputs/FormSelectInput';
import FormTextInput from '@/components/ui/inputs/FormTextInput';
import type { SizeUnit } from '@/kernel/shoe-size';
import { BRANDS } from '@/modules/catalog';

import type { ItemDraft } from '../../domain/new-item';
import { type ItemValues, toBrand } from './item-schema';

type Field = Exclude<keyof ItemValues, 'photos'>;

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
	/** False when someone may have described this model already. */
	canDescribe: (model: ModelDraft) => boolean;
	/** The keyboard opens or closes. */
	onTyping: (isTyping: boolean) => void;
};

export function ItemFields({
	form,
	unit,
	canDescribe,
	onTyping,
}: ItemFieldsProps) {
	const { t } = useTranslation();
	const { control, clearErrors, setValue, trigger } = form;
	const { errors } = useFormState({ control });
	const [isDeadstock, brandId, model, isForWomen] = useWatch({
		control,
		name: ['isDeadstock', 'brandId', 'model', 'isForWomen'],
	});
	const isDescriptionOpen = canDescribe({
		brand: toBrand(brandId),
		model,
		isForWomen,
	});
	const sizeRef = useRef<ComponentRef<typeof TextInput>>(null);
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
			onTyping(true);
			clearErrors(name);
		},
	});
	const textField = (name: Field) => ({
		...field(name),
		getFieldError: () => control.getFieldState(name).error?.message,
		onBlur: async () => {
			onTyping(false);
			await trigger(name);
		},
	});

	return (
		<>
			<FormTextInput
				{...textField('model')}
				placeholder="Air Max 1 x Patta"
				nextInputRef={sizeRef}
				autoCapitalize="words"
				testID="model"
			/>

			<View className="flex flex-row gap-1" style={{ zIndex: 10 }}>
				<FormSelectInput
					{...field('brandId')}
					placeholder={t('collection.modal.form.placeholders.brand')}
					options={BRAND_OPTIONS}
					testID="brand"
				/>
				<FormSelectInput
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
									<CheckBoxInput
										label={label}
										checked={value}
										onToggle={onChange}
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
						<FormTextInput
							{...textField('size')}
							placeholder={unit === 'EU' ? '43' : '9.5'}
							ref={sizeRef}
							nextInputRef={pricePaidRef}
							keyboardType="numeric"
							testID="size"
						/>
					</View>

					<View className="flex-1 flex-col items-center px-4 gap-1 border-r-2 border-gray-200">
						<Text className="text-base font-open-sans-semibold mt-2 text-gray-900">
							{t('collection.fields.condition')}*
						</Text>
						<FormTextInput
							{...textField('condition')}
							placeholder="9"
							keyboardType="numeric"
							editable={!isDeadstock}
							testID="condition"
						/>
					</View>

					<View className="flex-1 flex-col items-center px-4 gap-1">
						<Text className="text-base font-open-sans-semibold mt-2 text-gray-900">
							{t('collection.fields.price_paid')}
						</Text>
						<FormTextInput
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

			<FormTextInput
				{...textField('description')}
				placeholder={t(
					'collection.modal.form.placeholders.description'
				)}
				ref={descriptionRef}
				multiline
				scrollEnabled
				textAlignVertical="top"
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
