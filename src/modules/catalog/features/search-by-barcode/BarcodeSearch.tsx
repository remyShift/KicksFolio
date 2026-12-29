import { useEffect, useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { type BarcodeType, Camera, CameraView } from 'expo-camera';

import Ionicons from '@expo/vector-icons/Ionicons';

import { BackButton } from '@/ui/buttons/BackButton';
import { ErrorMessage } from '@/ui/ErrorMessage';

import type { FoundReference } from '../../domain/reference-search';
import { useReferenceSearch } from '../../shared/CatalogProvider';
import { useSearch } from '../../shared/use-search';

const BARCODE_TYPES: BarcodeType[] = [
	'upc_a',
	'upc_e',
	'ean13',
	'ean8',
	'code128',
];

/** After a failed search, before the same barcode is read again. */
const RETRY_DELAY = 3000;

type BarcodeSearchProps = {
	onFound: (reference: FoundReference) => void;
	/** There is no search for now. */
	onUnavailable: () => void;
	onBack: () => void;
};

export function BarcodeSearch({
	onFound,
	onUnavailable,
	onBack,
}: BarcodeSearchProps) {
	/** Null until the owner answers. */
	const [isAllowed, setIsAllowed] = useState<boolean | null>(null);

	useEffect(() => {
		Camera.requestCameraPermissionsAsync().then(({ granted }) =>
			setIsAllowed(granted)
		);
	}, []);

	return (
		<View className="flex-1">
			{isAllowed ? (
				<Scanner onFound={onFound} onUnavailable={onUnavailable} />
			) : (
				<NoCamera isRefused={isAllowed === false} />
			)}
			<View className="flex-row justify-between w-full pb-6">
				<BackButton onPress={onBack} />
			</View>
		</View>
	);
}

function NoCamera({ isRefused }: { isRefused: boolean }) {
	const { t } = useTranslation();

	return (
		<View className="flex-1 justify-center items-center gap-4">
			<Text className="font-open-sans-bold text-lg text-center px-6 text-gray-900">
				{t(
					`collection.modal.barcode.${isRefused ? 'noPermission' : 'requesting'}`
				)}
			</Text>
			{isRefused && (
				<Text className="font-open-sans-bold text-sm text-center px-6 text-gray-900">
					{t('collection.modal.barcode.enablePermission')}
				</Text>
			)}
		</View>
	);
}

function Scanner({
	onFound,
	onUnavailable,
}: Omit<BarcodeSearchProps, 'onBack'>) {
	const { t } = useTranslation();
	const { byBarcode } = useReferenceSearch();
	const { mutate, data, isPending } = useSearch(byBarcode, onFound, () =>
		onUnavailable()
	);
	const lastBarcode = useRef<string>(null);
	const isUnknown = data === null;

	const search = (barcode: string) => {
		// The camera reads the same barcode many times a second.
		if (isPending || barcode === lastBarcode.current) return;
		lastBarcode.current = barcode;
		mutate(barcode, {
			onError: () =>
				setTimeout(() => {
					lastBarcode.current = null;
				}, RETRY_DELAY),
		});
	};

	return (
		<View className="flex-1 relative">
			{isPending ? (
				<View className="flex-1 bg-gray-200 items-center justify-center">
					<Ionicons name="search" size={40} color="#6B7280" />
					<Text className="font-open-sans-bold text-gray-600 mt-2 text-center">
						{t('collection.messages.searching.title')}
					</Text>
				</View>
			) : (
				<CameraView
					testID="camera"
					style={StyleSheet.absoluteFill}
					zoom={0.2}
					barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }}
					onBarcodeScanned={({ data: barcode }) => search(barcode)}
				/>
			)}

			<View className="absolute top-0 left-0 right-0 p-4 z-10">
				<View className="bg-blue-50/90 p-2 rounded-lg border border-blue-200 flex-row items-center">
					<Ionicons
						name="information-circle"
						size={20}
						color="#3B82F6"
					/>
					<Text className="ml-2 text-sm text-blue-700 flex-1 text-center">
						{t('collection.modal.barcode.description')}
					</Text>
				</View>
			</View>

			<View className="absolute inset-0 items-center justify-center z-10">
				<View
					className="border-2 border-white rounded-lg"
					style={{ width: 280, height: 160 }}
				>
					<View className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-lg" />
					<View className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-lg" />
					<View className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-lg" />
					<View className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-lg" />
				</View>

				{isUnknown && (
					<View className="absolute bottom-10 bg-black/50 px-4 py-2 rounded-lg">
						<ErrorMessage
							content={t(
								'collection.modal.form.errors.barcode.notFound'
							)}
						/>
					</View>
				)}
			</View>
		</View>
	);
}
