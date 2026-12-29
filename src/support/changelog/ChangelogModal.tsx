import { useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';
import {
	Dimensions,
	type FlatList,
	Image,
	Modal,
	Text,
	TouchableOpacity,
	View,
} from 'react-native';
import Animated, {
	useAnimatedScrollHandler,
	useSharedValue,
} from 'react-native-reanimated';

import { AppText } from '@/ui/AppText';
import { Icon } from '@/ui/Icon';

import { ChangelogDots } from './ChangelogDots';
import type { Changelog, Slide } from './changelogs';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const MODAL_WIDTH = SCREEN_WIDTH * 0.9;
const MODAL_HEIGHT = SCREEN_HEIGHT * 0.75;

type ChangelogModalProps = {
	changelog: Changelog;
	onClose: () => void;
};

export function ChangelogModal({
	changelog: { version, slides },
	onClose,
}: ChangelogModalProps) {
	const { t } = useTranslation();
	const [current, setCurrent] = useState(0);
	const listRef = useRef<FlatList>(null);
	const scrollX = useSharedValue(0);
	const onScroll = useAnimatedScrollHandler((event) => {
		scrollX.set(event.contentOffset.x);
	});

	const isLast = current === slides.length - 1;

	const goTo = (index: number) => {
		listRef.current?.scrollToIndex({ index, animated: true });
		setCurrent(index);
	};

	return (
		<Modal animationType="fade" transparent onRequestClose={onClose}>
			<View className="flex-1 bg-overlay/50 items-center justify-center">
				<View
					style={{ width: MODAL_WIDTH, height: MODAL_HEIGHT }}
					className="bg-surface rounded-3xl overflow-hidden shadow-2xl"
				>
					<View className="px-6 py-4 border-b border-line flex-row justify-between items-center">
						<Text className="text-sm text-ink-muted">
							Version {version}
						</Text>
						<TouchableOpacity
							onPress={onClose}
							className="w-8 h-8 items-center justify-center"
							testID="close-changelog"
						>
							<Icon name="close" tone="ink-faint" />
						</TouchableOpacity>
					</View>

					<View className="flex-1">
						<Animated.FlatList
							ref={listRef}
							data={slides}
							renderItem={({ item }) => <SlideView {...item} />}
							horizontal
							pagingEnabled
							showsHorizontalScrollIndicator={false}
							keyExtractor={(item) => item.titleKey}
							getItemLayout={(_, index) => ({
								length: MODAL_WIDTH,
								offset: MODAL_WIDTH * index,
								index,
							})}
							onMomentumScrollEnd={({ nativeEvent }) =>
								setCurrent(
									Math.round(
										nativeEvent.contentOffset.x /
											MODAL_WIDTH
									)
								)
							}
							onScroll={onScroll}
							scrollEventThrottle={16}
							bounces={false}
						/>
					</View>

					<View className="px-6 pb-6">
						<ChangelogDots
							slidesCount={slides.length}
							scrollX={scrollX}
							modalWidth={MODAL_WIDTH}
						/>

						<View className="flex-row gap-3">
							{current > 0 && (
								<TouchableOpacity
									onPress={() => goTo(current - 1)}
									className="flex-1 p-2 rounded-md items-center border-2 border-primary"
									activeOpacity={0.8}
								>
									<AppText variant="label" tone="primary">
										{t('changelog.previous')}
									</AppText>
								</TouchableOpacity>
							)}
							<TouchableOpacity
								onPress={() =>
									isLast ? onClose() : goTo(current + 1)
								}
								className="flex-1 p-2 rounded-md items-center bg-primary"
								activeOpacity={0.8}
							>
								<AppText variant="label" tone="on-primary">
									{t(
										isLast
											? 'changelog.start'
											: 'changelog.next'
									)}
								</AppText>
							</TouchableOpacity>
						</View>
					</View>
				</View>
			</View>
		</Modal>
	);
}

function SlideView({ titleKey, descriptionKey, image }: Slide) {
	const { t } = useTranslation();

	return (
		<View
			style={{ width: MODAL_WIDTH }}
			className="flex-1 items-center justify-center px-8 gap-6"
		>
			<View className="gap-4">
				<AppText variant="heading" className="text-center">
					{t(titleKey)}
				</AppText>
				<AppText
					variant="body"
					tone="ink-soft"
					className="text-center leading-6"
				>
					{t(descriptionKey)}
				</AppText>
			</View>

			{image && (
				<Image
					source={image}
					className="w-1/2 h-[60%] rounded-xl mb-6 border-2 border-primary"
					resizeMode="cover"
				/>
			)}
		</View>
	);
}
