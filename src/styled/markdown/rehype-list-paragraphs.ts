import type { Element, ElementContent, Root } from "hast";

const BLOCKS = new Set(["p", "ul", "ol", "pre", "blockquote", "table", "div", "hr", "h1", "h2", "h3", "h4", "h5", "h6"]);

const isInline = (node: ElementContent) => node.type !== "element" || !BLOCKS.has(node.tagName);

/**
 * Put the text of every list item in a `<p>`, as Markdown does only for a
 * loose list (one with blank lines in it).
 *
 * Whether a list is loose is known only once a later line arrives. Without
 * this, that line would rebuild every item above it in front of the reader.
 * `li > p` has no margin, so the two look the same.
 */
export function rehypeListParagraphs() {
	return (tree: Root) => walk(tree);
}

function walk(node: Root | Element): void {
	for (const child of node.children) if (child.type === "element") walk(child);
	if (node.type !== "element" || node.tagName !== "li") return;
	const next: ElementContent[] = [];
	let run: ElementContent[] = [];
	const close = () => {
		// Newlines between blocks are not text.
		if (run.some((child) => child.type !== "text" || /\S/.test(child.value))) {
			next.push({ type: "element", tagName: "p", properties: {}, children: run });
		} else next.push(...run);
		run = [];
	};
	for (const child of node.children) {
		if (isInline(child)) run.push(child);
		else {
			close();
			next.push(child);
		}
	}
	close();
	node.children = next;
}
