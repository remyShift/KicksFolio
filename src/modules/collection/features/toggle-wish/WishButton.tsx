import { useState } from 'react';

import { useTranslation } from 'react-i18next';
import { Animated, Pressable } from 'react-native';

import * as Haptics from 'expo-haptics';

import Feather from '@expo/vector-icons/Feather';

import { isWished } from '../../domain/wish';
import { useSetWished, useWishes } from '../../shared/use-wishes';

function bounce(value: Animated.Value, peak: number, duration: number) {
	const to = (toValue: number) =>
		Animated.timing(value, { toValue, duration, useNativeDriver: true });

	Animated.sequence([to(peak), to(1)]).start();
}

export function WishButton({ referenceId }: { referenceId: string }) {
	const { t } = useTranslation();
	const { data: wishes = [] } = useWishes();
	const { mutate, isPending, variables } = useSetWished(referenceId);
	const [pressScale] = useState(() => new Animated.Value(1));
	const [heartScale] = useState(() => new Animated.Value(1));

	// While it saves, show what was asked.
	const wished = isPending ? variables : isWished(wishes, referenceId);

	const toggle = () => {
		Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
		bounce(pressScale, 0.9, 100);
		if (!wished) bounce(heartScale, 1.3, 150);
		mutate(!wished);
	};

	return (
		<Pressable
			className="bg-white border border-gray-200 p-3 rounded-md flex items-center justify-center"
			onPress={toggle}
			disabled={isPending}
			accessibilityRole="button"
			accessibilityLabel={t('social.wishlist.title')}
			accessibilityState={{ selected: wished }}
		>
			<Animated.View
				style={{
					transform: [{ scale: pressScale }, { scale: heartScale }],
				}}
			>
				<Feather
					name="heart"
					size={18}
					color={wished ? '#F27329' : 'black'}
				/>
			</Animated.View>
		</Pressable>
	);
}
