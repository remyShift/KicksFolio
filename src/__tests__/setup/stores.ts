import { usePreferences } from '@/platform/preferences/preferences';

const PREFERENCES = usePreferences.getState();

afterEach(() => usePreferences.setState(PREFERENCES));
