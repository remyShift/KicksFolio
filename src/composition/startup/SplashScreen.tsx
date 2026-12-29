import { useEffect, useEffectEvent, useState } from 'react';

import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { SpinningShoe } from './SpinningShoe';

/** From 0 to 100 in a second and a half, when nothing is slower. */
const STEP_DURATION = 15;
const WAITING_AT = 90;

type SplashScreenProps = {
	isReady: boolean;
	onOver: () => void;
};

/** Counts up to 100, and waits just before while the app is not ready. */
export function SplashScreen({ isReady, onOver }: SplashScreenProps) {
	const { t } = useTranslation();
	const [progress, setProgress] = useState(0);
	const limit = isReady ? 100 : WAITING_AT;
	const over = useEffectEvent(onOver);

	useEffect(() => {
		const count = setInterval(
			() => setProgress((reached) => Math.min(reached + 1, limit)),
			STEP_DURATION
		);
		return () => clearInterval(count);
	}, [limit]);
	useEffect(() => {
		if (progress === 100) over();
	}, [progress]);

	return (
		<View className="flex-1 items-center justify-center bg-primary gap-1">
			<Text className="text-on-primary text-6xl font-bold font-actonia">
				KicksFolio
			</Text>
			<SpinningShoe />
			<Text className="text-on-primary text-2xl font-semibold mt-6">
				{progress}%
			</Text>
			<Text className="text-on-primary text-sm opacity-70 mt-2">
				{t('ui.loading')}
			</Text>
		</View>
	);
}
