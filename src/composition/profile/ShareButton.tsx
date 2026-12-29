import { TouchableOpacity } from 'react-native';

import { Icon } from '@/ui/Icon';

export default function ShareButton({ onPress }: { onPress: () => void }) {
	return (
		<TouchableOpacity
			testID="share-button"
			onPress={onPress}
			className="p-4 absolute right-10 top-0.5  z-50"
		>
			<Icon name="share-collection" size={21} />
		</TouchableOpacity>
	);
}
