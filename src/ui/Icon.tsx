import { type ComponentProps, createElement, type ElementType } from 'react';

import type { StyleProp, TextStyle } from 'react-native';

import Entypo from '@expo/vector-icons/Entypo';
import Feather from '@expo/vector-icons/Feather';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import SimpleLineIcons from '@expo/vector-icons/SimpleLineIcons';

import { type ColorName, useColors } from './theme/use-colors';

type GlyphProps = {
	size?: number;
	color?: string;
	style?: StyleProp<TextStyle>;
	testID?: string;
};

const glyph =
	<Family extends ElementType>(
		family: Family,
		name: ComponentProps<Family>['name']
	) =>
	(props: GlyphProps) =>
		createElement(family, { name, ...props } as ComponentProps<Family>);

/** By what they mean, so that the set of icons can be changed here alone. */
const ICONS = {
	account: glyph(Ionicons, 'person-outline'),
	'add-photo': glyph(MaterialIcons, 'add-a-photo'),
	apple: glyph(Ionicons, 'logo-apple'),
	back: glyph(Ionicons, 'arrow-back'),
	bug: glyph(Ionicons, 'bug-outline'),
	cards: glyph(Ionicons, 'grid'),
	close: glyph(Ionicons, 'close'),
	collapse: glyph(MaterialIcons, 'keyboard-arrow-up'),
	collector: glyph(Feather, 'user'),
	collectors: glyph(Feather, 'users'),
	currency: glyph(Ionicons, 'cash-outline'),
	'dark-theme': glyph(Ionicons, 'moon'),
	delete: glyph(MaterialIcons, 'delete'),
	'delete-account': glyph(Ionicons, 'trash-outline'),
	document: glyph(Ionicons, 'document-text-outline'),
	edit: glyph(MaterialIcons, 'edit'),
	'edit-item': glyph(Feather, 'edit'),
	expand: glyph(MaterialIcons, 'keyboard-arrow-down'),
	filter: glyph(Ionicons, 'filter'),
	'find-collectors': glyph(Feather, 'search'),
	follow: glyph(Feather, 'user-check'),
	google: glyph(Ionicons, 'logo-google'),
	heart: glyph(Ionicons, 'heart-outline'),
	hide: glyph(Ionicons, 'eye-off'),
	home: glyph(Ionicons, 'home-outline'),
	info: glyph(Ionicons, 'information-circle'),
	instagram: glyph(Ionicons, 'logo-instagram'),
	language: glyph(Ionicons, 'language-outline'),
	leave: glyph(Ionicons, 'exit-outline'),
	'light-theme': glyph(Ionicons, 'sunny'),
	list: glyph(Ionicons, 'list'),
	'load-failed': glyph(Feather, 'alert-circle'),
	'log-in': glyph(Ionicons, 'log-in-outline'),
	mail: glyph(Ionicons, 'mail-outline'),
	news: glyph(Ionicons, 'sparkles'),
	next: glyph(Ionicons, 'arrow-forward'),
	notifications: glyph(Ionicons, 'notifications-outline'),
	'open-collector': glyph(Feather, 'chevron-right'),
	'open-page': glyph(Entypo, 'chevron-small-right'),
	'original-box': glyph(FontAwesome6, 'box-archive'),
	people: glyph(Ionicons, 'people-outline'),
	picture: glyph(MaterialIcons, 'image'),
	remove: glyph(Feather, 'trash-2'),
	scan: glyph(Ionicons, 'barcode-outline'),
	search: glyph(Ionicons, 'search'),
	settings: glyph(SimpleLineIcons, 'settings'),
	share: glyph(Ionicons, 'share-social-outline'),
	'share-collection': glyph(Feather, 'share'),
	show: glyph(Ionicons, 'eye'),
	size: glyph(Ionicons, 'resize-outline'),
	sneaker: glyph(MaterialCommunityIcons, 'shoe-sneaker'),
	'sort-down': glyph(Ionicons, 'chevron-down'),
	'sort-up': glyph(Ionicons, 'chevron-up'),
	theme: glyph(Ionicons, 'contrast-outline'),
	tip: glyph(FontAwesome6, 'lightbulb'),
	unfollow: glyph(Feather, 'user-x'),
	view: glyph(Entypo, 'eye'),
	wish: glyph(Feather, 'heart'),
} as const;

export type IconName = keyof typeof ICONS;

type IconProps = {
	name: IconName;
	size?: number;
	tone?: ColorName;
	/** Only for one that a navigator has already chosen. */
	color?: string;
	style?: StyleProp<TextStyle>;
	testID?: string;
};

export function Icon({
	name,
	size = 24,
	tone = 'ink',
	color,
	...props
}: IconProps) {
	const Glyph = ICONS[name];
	const colors = useColors();
	return <Glyph size={size} color={color ?? colors[tone]} {...props} />;
}
