/**
 * Every color, named by its role. A screen writes `bg-surface`, never the value.
 * The settings of the app choose the light or the dark ones. The public page of a
 * shared collection has its own copy: `server/src/modules/sharing/features/open-link/page.ts`.
 */
export const palettes = {
	light: {
		primary: '#F27329',
		'on-primary': '#FFFFFF',

		/** Behind a whole screen. */
		background: '#FFEEE3',
		/** Cards, fields and buttons laid on the background. */
		surface: '#FFFFFF',
		'surface-muted': '#F3F4F6',
		/** Where a picture is missing, and what is switched off. */
		fill: '#E5E7EB',
		'fill-strong': '#D1D5DB',
		line: '#E5E7EB',

		ink: '#111827',
		'ink-soft': '#4B5563',
		'ink-muted': '#6B7280',
		'ink-faint': '#9CA3AF',

		danger: '#EF4444',
		/** For a text: the other one is too light on the background. */
		'danger-ink': '#DC2626',
		success: '#69C779',
		info: '#3B82F6',
		/** The toast that only tells something. */
		'info-bright': '#87CEFA',
		'info-surface': '#EFF6FF',
		'info-line': '#BFDBFE',
		'info-ink': '#1D4ED8',

		/** Theirs, not ours to change. */
		google: '#4285F4',
		apple: '#000000',
		'on-apple': '#FFFFFF',

		/** Laid over a screen or a picture, always with an opacity. */
		overlay: '#000000',
	},
	dark: {
		primary: '#F27329',
		'on-primary': '#FFFFFF',

		background: '#17110D',
		surface: '#241B15',
		'surface-muted': '#2F251E',
		fill: '#3A2F27',
		'fill-strong': '#57493F',
		line: '#3A2F27',

		ink: '#F5EFEA',
		'ink-soft': '#D6CCC4',
		'ink-muted': '#B3A79E',
		'ink-faint': '#8C8078',

		danger: '#EF4444',
		'danger-ink': '#F87171',
		success: '#69C779',
		info: '#3B82F6',
		'info-bright': '#87CEFA',
		'info-surface': '#172033',
		'info-line': '#1E3A5F',
		'info-ink': '#93C5FD',

		google: '#4285F4',
		apple: '#FFFFFF',
		'on-apple': '#000000',

		overlay: '#000000',
	},
} as const;

/** By class name. The files are loaded in `src/app/_layout.tsx`. */
export const fonts = {
	actonia: 'Actonia',
	'open-sans': 'OpenSans',
	'open-sans-bold': 'OpenSans-Bold',
	'open-sans-bold-italic': 'OpenSans-BoldItalic',
	'syne-extrabold': 'Syne-ExtraBold',
	'syne-semibold': 'Syne-SemiBold',
} as const;
