import { type ComponentProps, createElement, type ElementType } from 'react';

import type { StyleProp, TextStyle } from 'react-native';

import Entypo from '@expo/vector-icons/Entypo';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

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
	back: glyph(Ionicons, 'arrow-back'),
	bug: glyph(Ionicons, 'bug-outline'),
	collapse: glyph(MaterialIcons, 'keyboard-arrow-up'),
	currency: glyph(Ionicons, 'cash-outline'),
	delete: glyph(MaterialIcons, 'delete'),
	'delete-account': glyph(Ionicons, 'trash-outline'),
	document: glyph(Ionicons, 'document-text-outline'),
	expand: glyph(MaterialIcons, 'keyboard-arrow-down'),
	hide: glyph(Ionicons, 'eye-off'),
	heart: glyph(Ionicons, 'heart-outline'),
	language: glyph(Ionicons, 'language-outline'),
	leave: glyph(Ionicons, 'exit-outline'),
	'log-in': glyph(Ionicons, 'log-in-outline'),
	'log-out': glyph(Ionicons, 'log-out-outline'),
	mail: glyph(Ionicons, 'mail-outline'),
	news: glyph(Ionicons, 'sparkles'),
	notifications: glyph(Ionicons, 'notifications-outline'),
	'open-page': glyph(Entypo, 'chevron-small-right'),
	people: glyph(Ionicons, 'people-outline'),
	picture: glyph(MaterialIcons, 'image'),
	scan: glyph(Ionicons, 'barcode-outline'),
	share: glyph(Ionicons, 'share-social-outline'),
	show: glyph(Ionicons, 'eye'),
	size: glyph(Ionicons, 'resize-outline'),
	sneaker: glyph(MaterialCommunityIcons, 'shoe-sneaker'),
} as const;

export type IconName = keyof typeof ICONS;

type IconProps = {
	name: IconName;
	size?: number;
	tone?: ColorName;
	style?: StyleProp<TextStyle>;
	testID?: string;
};

export function Icon({ name, size = 24, tone = 'ink', ...props }: IconProps) {
	const Glyph = ICONS[name];
	return <Glyph size={size} color={useColors()[tone]} {...props} />;
}
