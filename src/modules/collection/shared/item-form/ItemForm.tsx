import { type ReactNode, useEffect, useState } from 'react';

import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { zodResolver } from '@hookform/resolvers/zod';

import { usePreferences } from '@/platform/preferences/preferences';
import { failureMessage } from '@/platform/unreachable';
import { AppText } from '@/ui/AppText';
import { BackButton } from '@/ui/buttons/BackButton';
import { NextButton } from '@/ui/buttons/NextButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { FIELD_MARGIN, TEXT_AREA_MARGIN } from '@/ui/form/field-margin';
import { useVisibleField } from '@/ui/form/use-visible-field';
import { Icon } from '@/ui/Icon';
import { PhotoCarousel } from '@/ui/photos/PhotoCarousel';

import type { ItemDraft } from '../../domain/new-item';
import { itemSchema, type ItemValues } from './item-schema';
import { type Field, ItemFields, type ModelDraft } from './ItemFields';

const MAX_PICTURES = 3;

/** Something wrong with one field, found while saving. The message is a translation key. */
export class FieldError extends Error {
	constructor(
		readonly field: Field,
		message: string
	) {
		super(message);
	}
}

type Step = 'photos' | 'details';

type ItemFormProps = {
	subject: Parameters<typeof itemSchema>[1];
	initialValues: ItemValues;
	/** Going back from this one leaves the form. */
	firstStep: Step;
	/** Shown with the photos, but not one of them. */
	referencePicture?: string | null;
	asksSku?: boolean;
	/** One that a search left without an answer. */
	unansweredSku?: string;
	canDescribe?: (model: ModelDraft) => boolean;
	/**
	 * The form tells when it fails, and keeps what is typed. A `FieldError` is
	 * about one field.
	 */
	onSubmit: (draft: ItemDraft) => Promise<void>;
	/** Told when leaving would lose something, and when it no longer would. */
	onUnsavedInput?: (hasUnsavedInput: boolean) => void;
	onBack: () => void;
	texts: {
		photosTitle: string;
		photosDescription: string;
		showDetails: string;
		submit: string;
	};
	submitTestID: string;
	/** Next to the back button. */
	action?: ReactNode;
};

/** What the owner says about an item, to add it or to change it. */
export function ItemForm({
	subject,
	initialValues,
	firstStep,
	referencePicture = null,
	asksSku = false,
	unansweredSku,
	canDescribe = () => true,
	onSubmit,
	onUnsavedInput,
	onBack,
	texts,
	submitTestID,
	action,
}: ItemFormProps) {
	const { t } = useTranslation();
	const { sizeUnit: unit, currency } = usePreferences();
	const [step, setStep] = useState(firstStep);
	const [margin, setMargin] = useState(FIELD_MARGIN);
	const { showField, scrollToTop, scrollProps } = useVisibleField();

	const form = useForm<ItemValues, unknown, ItemDraft>({
		resolver: zodResolver(itemSchema({ unit, currency }, subject)),
		mode: 'onSubmit',
		reValidateMode: 'onBlur',
		shouldFocusError: false,
		defaultValues: initialValues,
	});
	const { errors, isDirty, isSubmitting } = form.formState;
	const hasUnsavedInput = isDirty && !isSubmitting;
	useEffect(() => {
		onUnsavedInput?.(hasUnsavedInput);
		return () => onUnsavedInput?.(false);
	}, [hasUnsavedInput, onUnsavedInput]);

	const photos = useWatch({ control: form.control, name: 'photos' });
	const pictures = referencePicture
		? [{ uri: referencePicture, isWhole: true }, ...photos]
		: photos;

	const { root, ...fieldErrors } = errors;
	const messages = Object.values(fieldErrors).map(({ message }) => message);
	const error =
		messages.length > 1
			? 'ui.errors.global'
			: (messages[0] ?? root?.message);

	// The message is above the fields, out of sight from the last ones.
	const showError = () => scrollToTop();

	const save = async (draft: ItemDraft) => {
		try {
			await onSubmit(draft);
		} catch (cause) {
			showError();
			if (cause instanceof FieldError) {
				form.setError(cause.field, { message: cause.message });
				return;
			}
			form.setError('root', {
				message: failureMessage(
					cause,
					'collection.modal.form.errors.sneaker.error'
				),
			});
		}
	};
	const submit = () => form.handleSubmit(save, showError)();

	const showDetails = async () => {
		if (await form.trigger('photos')) setStep('details');
	};

	/** Keeps the field above the keyboard, with a margin that suits it. */
	const follow = (field: Field | null) => {
		if (field === null) return;
		setMargin(field === 'description' ? TEXT_AREA_MARGIN : FIELD_MARGIN);
		showField();
	};

	const goBack = () => (step === firstStep ? onBack() : setStep(firstStep));

	if (step === 'photos') {
		return (
			<View className="flex-1">
				<View className="flex-1 p-4">
					<View className="mb-6">
						<AppText variant="heading" className="text-center mb-2">
							{texts.photosTitle}
						</AppText>
						<Text className="font-open-sans text-center text-ink-soft">
							{texts.photosDescription}
						</Text>
					</View>

					<View className="flex-1 justify-center gap-4">
						<PhotoCarousel
							photos={photos}
							height={190}
							edition={{
								max: MAX_PICTURES - (referencePicture ? 1 : 0),
								onChange: (changed) => {
									form.setValue('photos', changed, {
										shouldDirty: true,
									});
									form.clearErrors('photos');
								},
							}}
						/>
						<ErrorMessage content={error && t(error)} />
					</View>
				</View>

				<View className="flex-row justify-between w-full pb-6">
					<BackButton onPress={goBack} />
					<NextButton
						content={texts.showDetails}
						onPress={showDetails}
						testID="next-to-details"
					/>
				</View>
			</View>
		);
	}

	return (
		<View className="flex-1">
			<KeyboardAwareScrollView
				{...scrollProps}
				className="flex-1"
				// Only a small phone has something to scroll.
				alwaysBounceVertical={false}
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={{ flexGrow: 1, padding: 8 }}
				bottomOffset={margin}
			>
				<View className="flex-1 gap-4">
					<View className="mb-4">
						<View className="flex-row justify-between items-center mb-2">
							<AppText variant="label">
								{t('collection.modal.titles.selectedImages')}
							</AppText>
							<Pressable
								onPress={() => setStep('photos')}
								className="flex-row items-center gap-2 bg-surface-muted px-3 py-1 rounded-md border border-primary"
								accessibilityRole="button"
							>
								<Icon name="edit" size={16} tone="primary" />
								<AppText variant="label-small" tone="primary">
									{t('collection.modal.buttons.editImages')}
								</AppText>
							</Pressable>
						</View>
						<View className="flex-row gap-2">
							{pictures.map(({ uri, isWhole }) => (
								<Image
									key={uri}
									source={{ uri }}
									className="w-28 h-20 rounded-md"
									resizeMode={isWhole ? 'contain' : 'cover'}
									testID="thumbnail"
								/>
							))}
						</View>
					</View>

					<ErrorMessage content={error && t(error)} />
					<ItemFields
						form={form}
						unit={unit}
						asksSku={asksSku}
						unansweredSku={unansweredSku}
						canDescribe={canDescribe}
						onTyping={follow}
					/>
				</View>
			</KeyboardAwareScrollView>

			<View className="flex-row justify-between w-full pb-6">
				<View className="flex-row gap-3">
					<BackButton onPress={goBack} />
					{action}
				</View>
				<NextButton
					content={texts.submit}
					onPress={submit}
					disabled={isSubmitting}
					testID={submitTestID}
				/>
			</View>
		</View>
	);
}
