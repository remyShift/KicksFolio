import { type ReactNode, useEffect, useState } from 'react';

import { type FieldErrors, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { zodResolver } from '@hookform/resolvers/zod';

import { usePreferences } from '@/platform/preferences/preferences';
import { failureMessage } from '@/platform/unreachable';
import { BackButton } from '@/ui/buttons/BackButton';
import { NextButton } from '@/ui/buttons/NextButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import {
	BUTTONS_HEIGHT,
	ButtonsAboveKeyboard,
} from '@/ui/form/ButtonsAboveKeyboard';
import { FIELD_MARGIN, TEXT_AREA_MARGIN } from '@/ui/form/field-margin';
import { useVisibleField } from '@/ui/form/use-visible-field';

import type { ItemDraft } from '../../domain/new-item';
import { itemSchema, type ItemValues } from './item-schema';
import { type Field, ItemFields, type ModelDraft } from './ItemFields';
import { PhotosStep, Thumbnails } from './PhotosStep';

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
	const { follow, isDescribing, scrollToTop, scrollViewProps } =
		useTypedField();

	const form = useForm<ItemValues, unknown, ItemDraft>({
		resolver: zodResolver(itemSchema({ unit, currency }, subject)),
		mode: 'onSubmit',
		reValidateMode: 'onBlur',
		shouldFocusError: false,
		defaultValues: initialValues,
	});
	const { errors, isDirty, isSubmitting } = form.formState;
	useTellUnsavedInput({
		hasUnsavedInput: isDirty && !isSubmitting,
		onUnsavedInput,
	});

	const error = messageOf(errors);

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

	const goBack = () => (step === firstStep ? onBack() : setStep(firstStep));

	if (step === 'photos') {
		return (
			<PhotosStep
				form={form}
				hasReferencePicture={Boolean(referencePicture)}
				error={error && t(error)}
				texts={texts}
				onBack={goBack}
				onDone={() => setStep('details')}
			/>
		);
	}

	return (
		<View className="flex-1">
			<KeyboardAwareScrollView
				{...scrollViewProps}
				className="flex-1"
				// Only a small phone has something to scroll.
				alwaysBounceVertical={false}
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={{ flexGrow: 1, padding: 8 }}
				testID="item-form"
			>
				<View className="flex-1 gap-4">
					<Thumbnails
						form={form}
						referencePicture={referencePicture}
						onEdit={() => setStep('photos')}
					/>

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

			<ButtonsAboveKeyboard isRaised={isDescribing}>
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
			</ButtonsAboveKeyboard>
		</View>
	);
}

function useTellUnsavedInput({
	hasUnsavedInput,
	onUnsavedInput,
}: Pick<ItemFormProps, 'onUnsavedInput'> & { hasUnsavedInput: boolean }) {
	useEffect(() => {
		onUnsavedInput?.(hasUnsavedInput);
		return () => onUnsavedInput?.(false);
	}, [hasUnsavedInput, onUnsavedInput]);
}

/**
 * Keeps the field being typed in above the keyboard. The description has no key
 * to go on, so the buttons come above the keyboard too, and it stays over them.
 */
function useTypedField() {
	const [isDescribing, setIsDescribing] = useState(false);
	const { showField, scrollToTop, scrollProps } = useVisibleField();

	const follow = (field: Field | null) => {
		if (field === null) return;
		setIsDescribing(field === 'description');
		showField();
	};
	return {
		follow,
		isDescribing,
		scrollToTop,
		scrollViewProps: {
			...scrollProps,
			bottomOffset: isDescribing
				? TEXT_AREA_MARGIN + BUTTONS_HEIGHT
				: FIELD_MARGIN,
		},
	};
}

/** One message for the whole form, as a translation key. */
function messageOf({ root, ...fieldErrors }: FieldErrors<ItemValues>) {
	const messages = Object.values(fieldErrors).map(({ message }) => message);
	return messages.length > 1
		? 'ui.errors.global'
		: (messages[0] ?? root?.message);
}
