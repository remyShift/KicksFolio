import { useEffect, useRef } from 'react';

import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import {
	KeyboardAwareScrollView,
	KeyboardAwareScrollViewRef,
} from 'react-native-keyboard-controller';

import { Link } from 'expo-router';

import { FontAwesome6 } from '@expo/vector-icons';

import ErrorMsg from '@/components/ui/text/ErrorMsg';
import { useSession } from '@/contexts/authContext';
import { useModalStore } from '@/store/useModalStore';

import { useSneakerAPI } from '../../hooks/useSneakerAPI';
import SkuInput from './SkuInput';

interface SkuFormValues {
	sku: string;
}

export const SkuStep = () => {
	const { t } = useTranslation();
	const { user } = useSession();
	const scrollViewRef = useRef<KeyboardAwareScrollViewRef>(null);
	const { control, handleSubmit, watch } = useForm<SkuFormValues>({
		defaultValues: {
			sku: '',
		},
	});

	const {
		setSneakerSKU,
		errorMsg,
		setErrorMsg,
		setFetchedSneaker,
		setModalStep,
	} = useModalStore();

	const { handleSkuSearch } = useSneakerAPI();

	useEffect(() => {
		setErrorMsg('');
	}, [setErrorMsg]);

	useEffect(() => {
		const subscription = watch((value) => {
			if (value.sku) {
				setSneakerSKU(value.sku);
			}
		});
		return () => subscription.unsubscribe();
	}, [watch, setSneakerSKU]);

	const onSubmit = (data: SkuFormValues) => {
		setSneakerSKU(data.sku);

		handleSkuSearch(data.sku, {
			setFetchedSneaker,
			setModalStep,
			setErrorMsg,
		});
	};

	return (
		<KeyboardAwareScrollView
			ref={scrollViewRef}
			className="flex-1"
			keyboardShouldPersistTaps="handled"
			contentContainerStyle={{
				flexGrow: 1,
				padding: 8,
			}}
			bottomOffset={10}
		>
			<View className="w-full justify-center items-center gap-12 mt-10">
				<View className="flex-row items-center">
					<Text className="font-open-sans-bold text-xl text-center px-6 text-gray-900">
						{t('collection.modal.titles.skuStep')}
					</Text>
					<Link
						href="https://www.wikihow.com/Find-Model-Numbers-on-Nike-Shoes"
						className="flex-row justify-center items-center gap-2"
					>
						<FontAwesome6
							name="lightbulb"
							size={20}
							color="#F27329"
						/>
					</Link>
				</View>

				<View className="w-full gap-2">
					<ErrorMsg content={errorMsg} display={!!errorMsg} />

					<SkuInput
						name="sku"
						control={control}
						placeholder="CJ5482-100"
						onSubmitEditing={handleSubmit(onSubmit)}
					/>
				</View>

				<Text className="font-open-sans-bold text-sm text-center px-6 text-gray-900">
					{t('collection.modal.descriptions.skuNote')}
				</Text>
			</View>
		</KeyboardAwareScrollView>
	);
};
