import { textOf } from './push';

it.each([
	['item_added', 'en', 'New from ada', 'ada added to their collection.'],
	[
		'item_added',
		'fr',
		'Du nouveau chez ada',
		'ada a complété sa collection.',
	],
	['user_followed', 'en', 'New follower', 'ada started following you.'],
	['user_followed', 'fr', 'Nouvel abonné', 'ada a commencé à vous suivre.'],
] as const)('says %s in %s', (type, language, title, body) => {
	expect(textOf(type, language, 'ada')).toEqual({ title, body });
});
