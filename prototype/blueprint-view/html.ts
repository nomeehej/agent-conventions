// ----------------------------------------------------------------------------------------
// 이스케이프하는 HTML 템플릿
//
// 끼워 넣은 문자열은 이스케이프하고 Html 값은 그대로 둔다.
// 배열은 이어 붙이고 false, null, undefined는 빈 글자다.
// ----------------------------------------------------------------------------------------
export interface Html {
	readonly html: string;
}

export type Hole = Html | string | number | false | null | undefined | Hole[];

const escapes: Record<string, string> = {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"};

export const esc = (text: string): string => text.replace(/[&<>"']/g, (char) => escapes[char] ?? char);

export const raw = (text: string): Html => ({html: text});

const flatten = (hole: Hole): string => {
	if (hole === false || hole === null || hole === undefined) return "";
	if (Array.isArray(hole)) return hole.map(flatten).join("");
	if (typeof hole === "object") return hole.html;

	return esc(String(hole));
};

export const html = (strings: TemplateStringsArray, ...holes: Hole[]): Html => ({
	html: strings.reduce((out, chunk, index) => out + chunk + flatten(holes[index]), ""),
});

export const join = (items: Hole[], separator: string): Html => ({html: items.map(flatten).join(separator)});
