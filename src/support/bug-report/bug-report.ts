import * as Application from 'expo-application';
import * as Device from 'expo-device';

import { z } from 'zod';

const error = (key: string) => `settings.bugReport.fields.${key}`;

export const bugReportSchema = z.object({
	title: z
		.string()
		.trim()
		.min(5, error('title.error.min'))
		.max(100, error('title.error.max')),
	description: z
		.string()
		.trim()
		.min(10, error('description.error.min'))
		.max(1000, error('description.error.max')),
});

export type BugReport = z.infer<typeof bugReportSchema>;

/** The phone and the version of the app, one per line. */
export function describeDevice() {
	const { nativeApplicationVersion, nativeBuildVersion } = Application;
	return [
		`${Device.modelName ?? 'Unknown device'}, ${Device.osName} ${Device.osVersion}`,
		`KicksFolio ${nativeApplicationVersion} (${nativeBuildVersion})`,
	].join('\n');
}
