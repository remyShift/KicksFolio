import { Text, type TextProps } from 'react-native';

/** By role, so that a font or a size is changed for the whole app at once. */
const VARIANTS = {
	heading: 'font-open-sans-bold text-xl',
	title: 'font-open-sans-bold text-lg',
	label: 'font-open-sans-bold text-base',
	'label-small': 'font-open-sans-bold text-sm',
	'label-tiny': 'font-open-sans-bold text-xs',
	/** What was chosen in a form. */
	choice: 'font-open-sans-bold-italic text-base',
	body: 'font-open-sans text-base',
	small: 'font-open-sans text-sm',
	caption: 'font-open-sans text-xs',
} as const;

/** In full: Tailwind only makes the classes that it reads in the code. */
const TONES = {
	ink: 'text-ink',
	'ink-soft': 'text-ink-soft',
	'ink-muted': 'text-ink-muted',
	'ink-faint': 'text-ink-faint',
	primary: 'text-primary',
	'on-primary': 'text-on-primary',
	'danger-ink': 'text-danger-ink',
} as const;

export type TextTone = keyof typeof TONES;

type AppTextProps = TextProps & {
	variant?: keyof typeof VARIANTS;
	tone?: TextTone;
	/** For its place on the screen only: its look comes from the other two. */
	className?: string;
};

export function AppText({
	variant = 'small',
	tone = 'ink',
	className = '',
	...props
}: AppTextProps) {
	return (
		<Text
			{...props}
			className={`${VARIANTS[variant]} ${TONES[tone]} ${className}`.trim()}
		/>
	);
}
