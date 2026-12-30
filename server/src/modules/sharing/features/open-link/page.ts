import type { Reference } from '@/modules/catalog/domain/reference';
import type {
	SharedCollection,
	SharedItem,
	SharedOwner,
} from '@/modules/sharing/domain/shared-collection';

import { type Html, html } from '../../../../http/html';
import type { Language } from '../../../../http/language';
import { OTHER_BRAND_ID } from '../../../catalog';

const TEXTS = {
	en: {
		title: (name: string) => `${name}’s collection`,
		count: (items: number) => (items === 1 ? '1 pair' : `${items} pairs`),
		open: 'Open in the app',
		condition: 'Condition',
		boxed: 'Original box',
		empty: 'There is nothing in this collection yet.',
		missing: 'This link does not work',
		missingHint:
			'It may have expired or be incomplete, or its owner may have closed their account.',
	},
	fr: {
		title: (name: string) => `La collection de ${name}`,
		count: (items: number) =>
			items > 1 ? `${items} paires` : `${items} paire`,
		open: 'Ouvrir dans l’app',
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
	{ owner, items }: SharedCollection,
	{ token, language }: { token: string; language: Language }
) {
	const texts = TEXTS[language];
	const header = ownerHeader(owner, { count: items.length, token, language });
	return page(
		language,
		texts.title(owner.username),
		items.length === 0
			? html`${header}
					<p>${texts.empty}</p>`
			: html`${header}
					<ul>
						${items.map((item) => itemCard(item, language))}
					</ul>`
	);
}

function itemCard(
	{ condition, status, photos, details }: SharedItem,
	language: Language
) {
	const texts = TEXTS[language];
	const { reference, size, hasOriginalBox, isDeadstock } = details;
	const name = nameOf(reference);
	// The one of the catalogue first, like the app.
	const url = reference.imageUrl ?? photos[0]?.url;
	const facts = [
		STATUSES[status],
		isDeadstock ? 'Deadstock' : `${texts.condition} ${condition}/10`,
		...(hasOriginalBox ? [texts.boxed] : []),
	];

	return html`<li>
		${
			url
				? html`<img
						class="picture${reference.imageUrl ? '' : ' photo'}"
						src="${url}"
						alt="${name}"
						loading="lazy"
					/>`
				: html`<div class="picture"></div>`
		}
		<div class="text">
			<h2>${name}</h2>
			<p>${size.EU} EU · ${size.US} US</p>
			<p>${facts.join(' · ')}</p>
		</div>
	</li>`;
}

/** Names the brand unless it is unknown, or the model already does, as in "Air Jordan 1". */
function nameOf({ brand, model }: Reference) {
	const isNamed =
		!brand ||
		brand.id === OTHER_BRAND_ID ||
		model.toLowerCase().includes(brand.name.toLowerCase());
	return isNamed ? model : `${brand.name} ${model}`;
}

function ownerHeader(
	{ username, pictureUrl, instagram }: SharedOwner,
	{
		count,
		token,
		language,
	}: { count: number; token: string; language: Language }
) {
	const texts = TEXTS[language];
	return html`<header>
		${pictureUrl && html`<img src="${pictureUrl}" alt="" />`}
		<div>
			<h1>${texts.title(username)}</h1>
			<p>
				${texts.count(count)}${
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
