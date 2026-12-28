import { useEffect, useState } from 'react';

import { type DimensionValue, View } from 'react-native';

import { DeviceType, getDeviceTypeAsync } from 'expo-device';

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

type NoPictureProps = {
	/** Half of its row without them, as in a grid. */
	size?: { width: DimensionValue; height: DimensionValue };
};

export function NoPicture({ size }: NoPictureProps) {
	const [height, setHeight] = useState('h-24');

	useEffect(() => {
		void getDeviceTypeAsync().then((device) => {
			setHeight(device === DeviceType.PHONE ? 'h-24' : 'h-32');
		});
	}, []);

	return (
		<View
			className={`w-1/2 ${height} bg-slate-200 rounded-md flex flex-row items-center justify-center`}
			style={size}
			testID="empty-slot"
		>
			<MaterialCommunityIcons
				name="shoe-sneaker"
				size={24}
				color="white"
				style={{ transform: [{ scaleX: -1 }] }}
			/>
		</View>
	);
}
