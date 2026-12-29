import { useRef } from 'react';

import {
	type DefaultValues,
	type FieldValues,
	type Path,
	useForm,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import type { z } from 'zod';

/**
 * A form that checks a field when it is left, and all of them when it is sent.
 * The messages of the schema are translation keys.
 */
export function useTextForm<Values extends FieldValues, Output>(
	schema: z.ZodType<Output, Values>,
	defaultValues: DefaultValues<Values>
) {
	const { t } = useTranslation();
	const form = useForm<Values, unknown, Output>({
		resolver: zodResolver(schema),
		mode: 'onSubmit',
		reValidateMode: 'onBlur',
		shouldFocusError: false,
		defaultValues,
	});
	// A mutation, so that a failure is logged with the others.
	const { mutateAsync } = useMutation({
		mutationFn: async (sendOutput: () => Promise<void> | void) =>
			sendOutput(),
		// What is sent can hold a password: it goes with the form.
		gcTime: 0,
	});
	const isSending = useRef(false);
	const { errors, isSubmitting } = form.formState;

	const { root, ...fieldErrors } = errors;
	const messages = Object.values(fieldErrors).map(
		(error) => error?.message as string | undefined
	);
	const errorKey =
		messages.length > 1
			? 'ui.errors.global'
			: (messages[0] ?? root?.message);

	const messageOf = (name: Path<Values>) =>
		form.getFieldState(name).error?.message;

	return {
		control: form.control,
		getValues: form.getValues,
		isSubmitting,
		/** One message for the whole form, or null. */
		error: errorKey ? t(errorKey) : null,
		/** What a text input needs. */
		field: (name: Path<Values>) => ({
			name,
			control: form.control,
			error: messageOf(name),
			getFieldError: () => messageOf(name),
			onFocus: () => {
				form.clearErrors(name);
				form.clearErrors('root');
			},
			onBlur: async () => void (await form.trigger(name)),
		}),
		/** `send` says what is wrong by throwing. `explain` gives its message. */
		submitWith: (
			send: (output: Output) => Promise<void> | void,
			explain: (error: unknown) => string
		) =>
			form.handleSubmit(async (output) => {
				if (isSending.current) return;
				isSending.current = true;
				try {
					await mutateAsync(() => send(output));
				} catch (error) {
					form.setError('root', { message: explain(error) });
				} finally {
					isSending.current = false;
				}
			}),
	};
}
