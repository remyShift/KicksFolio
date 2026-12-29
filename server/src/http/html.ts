/** Text that is already safe to send as HTML. Only `html` makes one. */
class Html {
	constructor(readonly text: string) {}
}

export type { Html };

const ENTITIES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;',
};

type Value = Html | Html[] | string | number | null;

/** Escapes every value, in the text and between quotes. A null shows nothing. */
export function html(parts: TemplateStringsArray, ...values: Value[]): Html {
	return new Html(String.raw({ raw: parts }, ...values.map(toText)));
}

function toText(value: Value): string {
	if (value === null) return '';
	if (Array.isArray(value)) return value.map(toText).join('');
	if (value instanceof Html) return value.text;
	return String(value).replace(/[&<>"']/g, (sign) => ENTITIES[sign]!);
}
