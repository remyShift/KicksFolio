import { useState } from 'react';

import { View } from 'react-native';

import ScrollingImageRow from './ScrollingImageRow';
import { SlideIn } from './SlideIn';
import { welcomeImagesRows } from './welcomeImages';

const PICTURE_SIZE = 80;
const GAP = 21;

const rowsIn = (height: number) =>
	Math.max(0, Math.floor((height + GAP) / (PICTURE_SIZE + GAP)));

/** Takes the room left on the page, and shows the rows of pictures that fit whole in it. */
export default function WelcomeImageCarousel() {
	const [height, setHeight] = useState(0);
	const rows = welcomeImagesRows.slice(0, rowsIn(height));

	return (
		<View
			className="flex-1 w-full"
			onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
			testID="welcome-pictures"
		>
			{rows.length > 0 && (
				<SlideIn delay={300}>
					<View style={{ gap: GAP }}>
						{rows.map((images, index) => (
							<View key={index} testID="welcome-picture-row">
								<ScrollingImageRow
									images={images}
									direction={index % 2 ? 'right' : 'left'}
									imageSize={PICTURE_SIZE}
								/>
							</View>
						))}
					</View>
				</SlideIn>
			)}
		</View>
	);
}
