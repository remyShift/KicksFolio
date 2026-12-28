import { Control, Controller, FieldValues, Path } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, Text, View } from 'react-native';

import { Image } from 'expo-image';

import { MaterialIcons } from '@expo/vector-icons';

import { useImageManager } from '@/hooks/useImageManager';

interface FormImageInputProps<T extends FieldValues> {
	name: Path<T>;
	control: Control<T, any, any>;
	size?: number;
	isRounded?: boolean;
	label?: string;
}

const FormImageInput = <T extends FieldValues>({
	name,
	control,
	size = 128,
	isRounded = true,
	label,
}: FormImageInputProps<T>) => {
	const { t } = useTranslation();
	const { showSimpleImagePicker } = useImageManager();

	const handleImagePress = (onChange: (value: string) => void) => {
		showSimpleImagePicker('profile', (uri) => {
			if (!uri) {
				Alert.alert(t('collection.photos.noAccess'));
				return;
			}
			onChange(uri);
		});
	};

	return (
		<Controller
			name={name}
			control={control}
			render={({ field: { onChange, value } }) => (
				<View className="items-center gap-4">
					<Text className="font-open-sans-bold text-lg text-gray-900">
						{label}
					</Text>
					<Pressable
						onPress={() => handleImagePress(onChange)}
						style={{
							width: size,
							height: size,
							borderRadius: isRounded ? size / 2 : 8,
						}}
						className="bg-primary flex-row items-center justify-center overflow-hidden"
					>
						{value ? (
							<Image
								source={{
									uri: value,
								}}
								style={{
									width: '100%',
									height: '100%',
									borderRadius: isRounded ? size / 2 : 8,
								}}
								contentFit="cover"
								contentPosition="center"
								cachePolicy="memory-disk"
							/>
						) : (
							<MaterialIcons
								name="add-a-photo"
								size={32}
								color="white"
							/>
						)}
					</Pressable>
				</View>
			)}
		/>
	);
};

export default FormImageInput;
