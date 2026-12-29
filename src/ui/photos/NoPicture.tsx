import { useEffect, useState } from 'react';

import { type DimensionValue, View } from 'react-native';

import { DeviceType, getDeviceTypeAsync } from 'expo-device';

import { Icon } from '../Icon';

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
			className={`w-1/2 ${height} bg-fill rounded-md flex flex-row items-center justify-center`}
			style={size}
			testID="empty-slot"
		>
			<Icon
				name="sneaker"
				tone="surface"
				style={{ transform: [{ scaleX: -1 }] }}
			/>
		</View>
	);
}
