import AsyncStorage from '@react-native-async-storage/async-storage';

/** True once for each name on this phone. When in doubt it is false: nothing nags. */
export async function isFirstTime(name: string): Promise<boolean> {
	const key = `app_seen_${name}`;
	try {
		if (await AsyncStorage.getItem(key)) return false;
		await AsyncStorage.setItem(key, 'true');
		return true;
	} catch {
		return false;
	}
}
