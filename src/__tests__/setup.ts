import { fireEvent } from '@testing-library/react-native';
import type { TestInstance } from 'test-renderer';

import './setup/base';

export const fillAndBlurInput = async (input: TestInstance, value: string) => {
	await fireEvent.changeText(input, value);

	await fireEvent(input, 'blur');
};
