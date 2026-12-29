import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';
import {
	KeyboardAwareScrollView,
	KeyboardStickyView,
} from 'react-native-keyboard-controller';

import { Link } from 'expo-router';

import { AppText } from '@/ui/AppText';
import { BackButton } from '@/ui/buttons/BackButton';
import { NextButton } from '@/ui/buttons/NextButton';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { FIELD_MARGIN } from '@/ui/form/field-margin';
import { Icon } from '@/ui/Icon';
import { useColors } from '@/ui/theme/use-colors';

import {
	type FoundReference,
	normalizeSku,
} from '../../domain/reference-search';
import { useReferenceSearch } from '../../shared/CatalogProvider';
import { useSearch } from '../../shared/use-search';

/** Under the buttons. The keyboard covers it. */
const BUTTONS_MARGIN = 24;

type SkuSearchProps = {
	onFound: (reference: FoundReference) => void;
	/** There is no search for now. */
	onUnavailable: (sku: string) => void;
	onBack: () => void;
};

export function SkuSearch({ onFound, onUnavailable, onBack }: SkuSearchProps) {
	const colors = useColors();
	const { t } = useTranslation();
	const { bySku } = useReferenceSearch();
	const { mutate, data, isPending, reset } = useSearch(
		bySku,
		onFound,
		onUnavailable
	);
	const [text, setText] = useState('');
	const [isMissing, setIsMissing] = useState(false);
	const [isFocused, setIsFocused] = useState(false);

	const errors = 'collection.modal.form.errors.sku';
	const error =
		(isMissing && t(`${errors}.required`)) ||
		(data === null && t(`${errors}.notFound`)) ||
		'';

	const search = () => {
		if (isPending) return;
		const sku = normalizeSku(text);
		setIsMissing(!sku);
		if (sku) mutate(sku);
		else reset();
	};

	return (
		<View className="flex-1">
			<KeyboardAwareScrollView
				className="flex-1"
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={{ flexGrow: 1, padding: 8 }}
				bottomOffset={FIELD_MARGIN}
			>
				<View className="w-full justify-center items-center gap-12 mt-10">
					<View className="flex-row items-center">
						<AppText variant="heading" className="text-center px-6">
							{t('collection.modal.titles.skuStep')}
						</AppText>
						<Link
							href="https://www.wikihow.com/Find-Model-Numbers-on-Nike-Shoes"
							className="flex-row justify-center items-center gap-2"
						>
							<Icon name="tip" size={20} tone="primary" />
						</Link>
					</View>

					<View className="w-full gap-2">
						<ErrorMessage content={error} />

						<View className="w-full px-12">
							<TextInput
								clearButtonMode="while-editing"
								value={text}
								onChangeText={setText}
								onFocus={() => setIsFocused(true)}
								onBlur={() => setIsFocused(false)}
								onSubmitEditing={search}
								placeholder="CJ5482-100"
								placeholderTextColor={colors['ink-faint']}
								autoCapitalize="characters"
								autoComplete="off"
								autoCorrect={false}
								returnKeyType="search"
								style={{ height: 40 }}
								className={`bg-surface text-ink rounded-md py-3 px-2 w-full font-open-sans-bold ${isFocused ? 'border-2 border-primary' : ''}`}
							/>
						</View>
					</View>

					<AppText variant="label-small" className="text-center px-6">
						{t('collection.modal.descriptions.skuNote')}
					</AppText>
				</View>
			</KeyboardAwareScrollView>

			<KeyboardStickyView offset={{ opened: BUTTONS_MARGIN }}>
				<View
					className="flex-row justify-between w-full bg-background"
					style={{ paddingBottom: BUTTONS_MARGIN }}
				>
					<BackButton onPress={onBack} />
					<NextButton
						content={t('collection.modal.buttons.search')}
						onPress={search}
						disabled={isPending}
						testID="search"
					/>
				</View>
			</KeyboardStickyView>
		</View>
	);
}
