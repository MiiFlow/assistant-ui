import remend from "remend";

const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})/;

const cells = (row: string) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|");

/**
 * Leave out a table's first lines until they are a table.
 *
 * Until the `|---|` line is there, Markdown says the header is a paragraph full
 * of pipes, which a reader would see turn into a table a moment later.
 */
function holdTable(block: string): string {
	const lines = block.split("\n");
	let first = lines.length;
	while (first > 0 && (lines[first - 1]!.trimStart().startsWith("|") || (first === lines.length && !lines[first - 1]!.trim()))) first--;
	const rows = lines.slice(first).filter((line) => line.trim());
	if (rows.length === 0 || rows.length > 2) return block;
	if (rows.length === 2) {
		const [header, rule] = rows as [string, string];
		// Not a rule: these lines only happen to start with a pipe.
		if (!/^[\s|:-]*$/.test(rule)) return block;
		const columns = cells(rule);
		if (columns.length >= cells(header).length && columns.every((cell) => cell.includes("-"))) return block;
	}
	return lines.slice(0, first).join("\n");
}

/** Stands in for `$`; private use, so no text has it. */
const MONEY = "\uE000";
/** A picture not yet written to its end. Drawn, it is a broken one. */
const IMAGE_START = /!\[[^\]]*(?:\](?:\([^)]*)?)?$/;
/** Emphasis that can only be opening here: a closing mark never follows a space. */
const EMPHASIS_START = /(^|[\s([{"'|])(?:\*{1,3}|_{1,3}|~~)$/;
/** A link or marker of which only the bracket is there. */
const BRACKET = /(^|[\s([{"'|*_])\[$/;
/** A last line that is only the sign of a list item, a task, a heading, a quote or a rule. */
const LINE_START = /(^|\n)[ \t]*(?:>[ \t]*)*(?:[-+*](?:[ \t]+\[[ xX]?\]?)?|--|#{1,6}|>)[ \t]*$/;
/**
 * The same for a number. In a sentence broken over two lines "2024." is a year:
 * only 1 starts a list there.
 */
const NUMBER_START = /(?:^[ \t]*(?:>[ \t]*)*\d{1,9}|\n[ \t]*(?:>[ \t]*)*1|\n[ \t]{2,}\d{1,9})[.)][ \t]*$/;
/** A last line that may be the next number of a list, its dot still to come. */
const LAST_NUMBER = /^[ \t]*(\d{1,9})[.)][ \t][\s\S]*(\n(\d{1,9}))$/;

/**
 * Leave out signs that open something with nothing in it yet.
 *
 * `remend` closes what has content. Before that there is nothing to style, and
 * the bare sign (`**`, a backtick, `-`) would show as a character. Empty when
 * the block is no more than such signs.
 */
function holdOpenings(block: string): string {
	let text = block;
	// Each turn takes off one sign (`> - **`); real text never nests more.
	for (let depth = 0; depth < 8; depth++) {
		const inCode = (text.match(/`+/g)?.length ?? 0) % 2 === 1;
		let held = text;
		if (inCode) held = text.replace(/`+$/, "");
		else {
			held = text.replace(IMAGE_START, "").replace(BRACKET, "$1").replace(EMPHASIS_START, "$1")
				.replace(LINE_START, "").replace(NUMBER_START, "");
			// Any other number is what the item says.
			const next = LAST_NUMBER.exec(held);
			if (next && Number(next[3]) === Number(next[1]) + 1) held = held.slice(0, -next[2]!.length);
			// Opened inside a word: an odd one out has nothing to close.
			if (held.endsWith("**") && (held.replace(/\d\*\*(?=\d)/g, "").match(/\*\*/g)!.length % 2) === 1) held = held.slice(0, -2);
		}
		if (held === text) break;
		text = held;
	}
	return text.trim() ? text : "";
}

/**
 * Repair the unterminated tail of a block that is still being streamed.
 *
 * A model writes `**bold` a few tokens before it writes the closing `**`.
 * Rendered as-is, the asterisks show literally and then the whole run
 * re-lays-out as bold when the close arrives. `remend` closes the open
 * syntax so the styled form appears from the first token and nothing
 * changes shape later.
 *
 * Fenced code is handled here rather than by remend: an open fence swallows
 * the rest of the document as code (that is what CommonMark says an
 * unterminated fence means), so the right preview is a code block that grows.
 * Appending the closing fence keeps it one, and lets the language badge and
 * highlighter apply from the first line instead of after the close.
 *
 * Returns an empty string when nothing in the block can be drawn yet.
 *
 * Only ever applied to the LAST block of a streaming document; every earlier
 * block is complete by construction.
 */
export function repairTail(block: string): string {
	const open = FENCE_OPEN.exec(block);
	if (open) {
		const fence = open[1];
		const closed = block
			.trimEnd()
			.split("\n")
			.slice(1)
			.some((line) => line.trimStart().startsWith(fence));
		if (closed) return block;
		// Without the first of the signs that close it, if they are being written.
		return `${block.replace(/\n {0,3}[`~]{1,2}$/, "").replace(/\n?$/, "\n")}${fence}`;
	}
	// `singleTilde: false` matches the remark-gfm configuration: a lone `~`
	// is "approximately", never strikethrough, so there is nothing to escape.
	// To remend a `$` opens a formula, in which it closes nothing. Here it is money.
	const text = holdOpenings(holdTable(block)).replaceAll("$", MONEY);
	return remend(text, { singleTilde: false }).replaceAll(MONEY, "$$");
}
