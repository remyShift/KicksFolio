import type { Reference } from '@/modules/catalog/domain/reference';
import type {
	SharedCollection,
	SharedGarment,
	SharedItem,
	SharedOwner,
} from '@/modules/sharing/domain/shared-collection';

import { type Html, html } from '../../../../http/html';
import type { Language } from '../../../../http/language';
import { OTHER_BRAND_ID } from '../../../catalog';

const TEXTS = {
	en: {
		title: (name: string) => `${name}’s collection`,
		pairs: (count: number) => (count === 1 ? '1 pair' : `${count} pairs`),
		garments: (count: number) =>
			count === 1 ? '1 garment' : `${count} garments`,
		open: 'Open in the app',
		types: {
			top: 'Top',
			outerwear: 'Outerwear',
			bottom: 'Bottoms',
			one_piece: 'One-piece',
			accessory: 'Accessory',
		},
		size: 'Size',
		oneSize: 'One size',
		condition: 'Condition',
		boxed: 'Original box',
		empty: 'There is nothing in this collection yet.',
		missing: 'This link does not work',
		missingHint:
			'It may have expired or be incomplete, or its owner may have closed their account.',
	},
	fr: {
		title: (name: string) => `La collection de ${name}`,
		pairs: (count: number) =>
			count > 1 ? `${count} paires` : `${count} paire`,
		garments: (count: number) =>
			count > 1 ? `${count} vêtements` : `${count} vêtement`,
		open: 'Ouvrir dans l’app',
		types: {
			top: 'Haut',
			outerwear: 'Veste ou manteau',
			bottom: 'Bas',
			one_piece: 'Pièce entière',
			accessory: 'Accessoire',
		},
		size: 'Taille',
		oneSize: 'Taille unique',
		condition: 'État',
		boxed: 'Boîte d’origine',
		empty: 'Il n’y a encore rien dans cette collection.',
		missing: 'Ce lien ne marche pas',
		missingHint:
			'Il a peut-être expiré ou est incomplet, ou son propriétaire a fermé son compte.',
	},
};

const STATUSES: Record<SharedItem['status'], string> = {
	rocking: 'Rocking',
	selling: 'Selling',
	stocking: 'Stocking',
};

// The light colours of src/ui/theme/tokens.ts, copied, with an orange that stays readable under white text.
const STYLE = html`<style>
	* {
		box-sizing: border-box;
		margin: 0;
	}
	body {
		background: #ffeee3;
		color: #1c1917;
		font:
			16px/1.4 system-ui,
			sans-serif;
	}
	main {
		max-width: 1040px;
		margin: 0 auto;
		padding: 24px 16px 64px;
	}
	.brand {
		color: #b8450a;
		font-weight: 800;
	}
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 16px;
		margin: 24px 0 32px;
	}
	header img {
		width: 72px;
		height: 72px;
		border-radius: 50%;
		object-fit: cover;
	}
	header div {
		flex: 1 1 200px;
		min-width: 0;
	}
	h1 {
		font-size: 28px;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}
	header p {
		margin-top: 4px;
		color: #57534e;
	}
	a {
		color: #b8450a;
	}
	.open {
		padding: 12px 20px;
		border-radius: 8px;
		background: #b8450a;
		color: #fff;
		font-weight: 700;
		text-decoration: none;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(156px, 1fr));
		gap: 20px;
		padding: 0;
		list-style: none;
	}
	li {
		overflow: hidden;
		border-radius: 8px;
		background: #fff;
		box-shadow: 4px 6px 0 #f27329;
	}
	.picture {
		display: block;
		width: 100%;
		aspect-ratio: 1;
		object-fit: contain;
		background: #fff;
	}
	.photo {
		object-fit: cover;
	}
	.text {
		padding: 12px;
		font-size: 14px;
	}
	h2 {
		font-size: 16px;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.text p {
		margin-top: 4px;
		color: #57534e;
	}
</style>`;

const page = (language: Language, title: string, body: Html) =>
	html`<!doctype html>
		<html lang="${language}">
			<head>
				<meta charset="utf-8" />
				<meta
					name="viewport"
					content="width=device-width, initial-scale=1"
				/>
				<title>${title} · KicksFolio</title>
				<meta property="og:site_name" content="KicksFolio" />
				<meta property="og:title" content="${title}" />
				${STYLE}
			</head>
			<body>
				<main>
					<p class="brand">KicksFolio</p>
					${body}
				</main>
			</body>
		</html>`.text;

/** What a link shows in a browser, in one document without any script. */
export function sharePage(
	{ owner, items, clothes }: SharedCollection,
	{ token, language }: { token: string; language: Language }
) {
	const texts = TEXTS[language];
	const cards = [
		...items.map((item) => itemCard(item, language)),
		...clothes.map((garment) => garmentCard(garment, language)),
	];
	const header = ownerHeader(owner, {
		count: countOf({ items, clothes }, language),
		token,
		language,
	});
	return page(
		language,
		texts.title(owner.username),
		cards.length === 0
			? html`${header}
					<p>${texts.empty}</p>`
			: html`${header}
					<ul>
						${cards}
					</ul>`
	);
}

/** "0 pairs" when there is nothing at all. */
function countOf(
	{ items, clothes }: Pick<SharedCollection, 'items' | 'clothes'>,
	language: Language
) {
	const { pairs, garments } = TEXTS[language];
	return listed(
		(items.length > 0 || clothes.length === 0) && pairs(items.length),
		clothes.length > 0 && garments(clothes.length)
	);
}

function itemCard(
	{ condition, status, photos, details }: SharedItem,
	language: Language
) {
	const texts = TEXTS[language];
	const { reference, size, hasOriginalBox, isDeadstock } = details;
	return card({
		name: nameOf(reference),
		// The one of the catalogue first, like the app.
		picture: reference.imageUrl,
		photo: photos[0]?.url,
		lines: [
			`${size.EU} EU · ${size.US} US`,
			listed(
				STATUSES[status],
				isDeadstock
					? 'Deadstock'
					: `${texts.condition} ${condition}/10`,
				hasOriginalBox && texts.boxed
			),
		],
	});
}

function garmentCard(
	{
		type,
		name,
		brand,
		size,
		hasTags,
		condition,
		status,
		photos,
	}: SharedGarment,
	language: Language
) {
	const texts = TEXTS[language];
	const wear = hasTags
		? 'DSWT'
		: condition && `${texts.condition} ${condition}/10`;

	return card({
		name: name
			? withBrand(brand?.name, name)
			: listed(brand?.name, texts.types[type]),
		photo: photos[0]?.url,
		lines: [
			size === 'ONE SIZE'
				? texts.oneSize
				: size && `${texts.size} ${size}`,
			listed(status && STATUSES[status], wear),
		],
	});
}

/** `picture` is the one of the catalogue, shown before the `photo` of the owner. */
function card({
	name,
	picture,
	photo,
	lines,
}: {
	name: string;
	picture?: string | null;
	photo: string | undefined;
	lines: (string | null)[];
}) {
	const url = picture ?? photo;
	return html`<li>
		${
			url
				? html`<img
						class="picture${picture ? '' : ' photo'}"
						src="${url}"
						alt="${name}"
						loading="lazy"
					/>`
				: html`<div class="picture"></div>`
		}
		<div class="text">
			<h2>${name}</h2>
			${lines.filter(Boolean).map((line) => html`<p>${line}</p>`)}
		</div>
	</li>`;
}

/** What is known, side by side. */
const listed = (...facts: (string | number | false | null | undefined)[]) =>
	facts.filter(Boolean).join(' · ');

const nameOf = ({ brand, model }: Reference) =>
	withBrand(brand?.id === OTHER_BRAND_ID ? undefined : brand?.name, model);

/** Names the brand unless it is unknown, or the name already does, as in "Air Jordan 1". */
function withBrand(brand: string | undefined, name: string) {
	const isNamed = !brand || inWords(name).includes(inWords(brand));
	return isNamed ? name : `${brand} ${name}`;
}

/** Its words between spaces, so that "On" is not found in "Cotton", and "Nike" is in "(Nike)". */
const inWords = (text: string) =>
	` ${text
		.toLowerCase()
		.split(/[^\p{L}\p{N}]+/u)
		.filter(Boolean)
		.join(' ')} `;

function ownerHeader(
	{ username, pictureUrl, instagram }: SharedOwner,
	{
		count,
		token,
		language,
	}: { count: string; token: string; language: Language }
) {
	const texts = TEXTS[language];
	return html`<header>
		${pictureUrl && html`<img src="${pictureUrl}" alt="" />`}
		<div>
			<h1>${texts.title(username)}</h1>
			<p>
				${count}${
					instagram &&
					html` ·
						<a
							href="https://www.instagram.com/${encodeURIComponent(instagram)}/"
							rel="noopener"
							>@${instagram}</a
						>`
				}
			</p>
		</div>
		<a
			class="open"
			href="kicksfolio://share-collection/${encodeURIComponent(token)}"
			>${texts.open}</a
		>
	</header>`;
}

export function missingSharePage(language: Language) {
	const { missing, missingHint } = TEXTS[language];
	return page(
		language,
		missing,
		html`<header>
			<div>
				<h1>${missing}</h1>
				<p>${missingHint}</p>
			</div>
		</header>`
	);
}
