import { TouchableOpacity } from 'react-native';

import Feather from '@expo/vector-icons/Feather';

interface ShareButtonProps {
	onPress: () => void;
	size?: number;
	color?: string;
}

export default function ShareButton({
	onPress,
	size = 21,
	color = 'black',
}: ShareButtonProps) {
	return (
		<TouchableOpacity
			testID="share-button"
			onPress={onPress}
			className="p-4 absolute right-10 top-0.5  z-50"
		>
			<Feather name="share" size={size} color={color} />
		</TouchableOpacity>
	);
}
