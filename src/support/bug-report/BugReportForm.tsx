import { type ComponentRef, useRef } from 'react';

import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, Dimensions, Modal, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Ionicons } from '@expo/vector-icons';

import { zodResolver } from '@hookform/resolvers/zod';

import { BackButton } from '@/ui/buttons/BackButton';
import { MainButton } from '@/ui/buttons/MainButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { TEXT_AREA_MARGIN } from '@/ui/form/field-margin';
import { TextField } from '@/ui/form/TextField';

import { SUPPORT_EMAIL, writeToSupport } from '../support-email';
import { type BugReport, bugReportSchema, describeDevice } from './bug-report';
import { useOpenIssue } from './open-issue';

const SCREEN_HEIGHT = Dimensions.get('window').height;
/** Taller on a small phone, so that the text shows above the keyboard. */
const MODAL_HEIGHT = Math.max(
	SCREEN_HEIGHT * 0.75,
	Math.min(SCREEN_HEIGHT * 0.9, 600)
);

/** Prepares an email, and opens an issue when it can. One of them is enough. */
export function BugReportForm({ onClose }: { onClose: () => void }) {
	const { t } = useTranslation();
	const openIssue = useOpenIssue();
	const descriptionRef = useRef<ComponentRef<typeof TextInput>>(null);
	const form = useForm<BugReport>({
		resolver: zodResolver(bugReportSchema),
		mode: 'onSubmit',
		reValidateMode: 'onBlur',
		shouldFocusError: false,
		defaultValues: { title: '', description: '' },
	});
	const { errors, isDirty, isSubmitting } = form.formState;
	const error = errors.title ?? errors.description ?? errors.root;

	const submit = form.handleSubmit(async ({ title, description }) => {
		const device = describeDevice();
		// The email does not wait for it: the network can be slow.
		const isIssueOpen = openIssue?.({ title, description, device }).then(
			() => true,
			() => false
		);
		try {
			await writeToSupport(
				`[Bug] ${title}`,
				`${description}\n\n${device}`
			);
		} catch {
			// Sending again would open a second issue.
			if (!(await isIssueOpen)) {
				form.setError('root', { message: 'settings.mailError' });
				return;
			}
		}
		onClose();
	});

	const leave = () => {
		if (!isDirty) return onClose();
		Alert.alert(
			t('alert.titles.bugReport'),
			t('alert.descriptions.bugReport'),
			[
				{ text: t('alert.choices.cancel'), style: 'cancel' },
				{
					text: t('alert.choices.leave'),
					style: 'destructive',
					onPress: onClose,
				},
			]
		);
	};

	const field = (name: keyof BugReport) => ({
		name,
		control: form.control,
		label: t(`settings.bugReport.fields.${name}.label`),
		placeholder: t(`settings.bugReport.fields.${name}.placeholder`),
		error: errors[name]?.message,
		getFieldError: () => form.getFieldState(name).error?.message,
		onFocus: () => form.clearErrors(name),
		onBlur: async () => void (await form.trigger(name)),
		testID: `bug-${name}`,
	});

	return (
		<Modal animationType="fade" transparent onRequestClose={leave}>
			<View className="flex-1 justify-end bg-black/50">
				<View
					style={{ height: MODAL_HEIGHT }}
					className="bg-background overflow-hidden rounded-t-3xl"
				>
					<View className="flex-row items-center justify-center p-5 border-b bg-white border-gray-200">
						<View className="absolute left-4">
							<BackButton onPress={leave} hasBorder={false} />
						</View>
						<Text className="text-xl font-bold text-gray-900">
							{t('settings.bugReport.modal.title')}
						</Text>
					</View>

					<KeyboardAwareScrollView
						className="flex-1"
						keyboardShouldPersistTaps="handled"
						contentContainerStyle={{ flexGrow: 1 }}
						bottomOffset={TEXT_AREA_MARGIN}
					>
						<View className="bg-blue-50 p-4 rounded-b-lg border border-blue-200 flex-row items-start">
							<Ionicons
								name="information-circle"
								size={20}
								color="#3B82F6"
							/>
							<Text className="ml-2 text-sm text-blue-700 flex-1">
								{t(
									openIssue
										? 'settings.bugReport.modal.publicInfoText'
										: 'settings.bugReport.modal.infoText'
								)}
							</Text>
						</View>
						<View className="gap-6 px-6 py-2">
							<ErrorMessage
								content={
									error?.message &&
									t(error.message, { email: SUPPORT_EMAIL })
								}
							/>
							<TextField
								{...field('title')}
								nextInputRef={descriptionRef}
								maxLength={100}
							/>
							<TextField
								{...field('description')}
								ref={descriptionRef}
								maxLength={1000}
								multiline
								numberOfLines={12}
							/>
							<View className="flex-row justify-center mb-6">
								<MainButton
									content={t(
										'settings.bugReport.modal.submitButton'
									)}
									onPress={submit}
									isDisabled={isSubmitting}
								/>
							</View>
						</View>
					</KeyboardAwareScrollView>
				</View>
			</View>
		</Modal>
	);
}
