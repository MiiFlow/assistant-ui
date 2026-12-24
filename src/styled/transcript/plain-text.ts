import { stripCitationMarkers } from "../../utils/citations";

/** Markdown as it is read aloud: no link targets, markers or code blocks. */
export function plainText(markdown: string): string {
	return stripCitationMarkers(markdown)
		.replace(/```[\s\S]*?(?:```|$)/g, "\n")
		// A line of dashes: a table's rule, or a break between parts.
		.replace(/^[ \t|:-]*-{3,}[ \t|:-]*$/gm, "")
		.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/\[(?:VIZ|MEDIA|ARTIFACT|SA):[^\]]*\]|[*`#|>]/g, "");
}

/** The sentences of plain text. One still being written is left out unless `over`. */
export function sentences(text: string, over: boolean): string[] {
	const found: string[] = [];
	let from = 0;
	for (const match of text.matchAll(/[.!?…](?=\s)|[。！？]|\n/g)) {
		found.push(text.slice(from, match.index + 1).trim());
		from = match.index + 1;
	}
	if (over) found.push(text.slice(from).trim());
	return found.filter(Boolean);
}
