/** What a step does, as its picture shows it. */
export type StepKind = "search" | "web" | "chart" | "table" | "list" | "doc" | "image" | "write" | "tool";

/** In order: the first that matches a word of the tool's name wins. */
const KINDS: readonly [StepKind, RegExp][] = [
	["image", /^(images?|videos?|media|photos?|logos?)$/],
	["web", /^(web|urls?|pages?|sites?|website|crawl|scrape|browse|browser)$/],
	["search", /^(search|find|grep|lookup|research|inspect|check|discover)$/],
	["chart", /^(performance|metrics?|reports?|insights?|analytics|analysis|charts?|visualization|budgets?|compare|trends?|visibility|impact|overview|stats)$/],
	["table", /^(tables?|rows?|columns?|sheets?|csv|spreadsheet|query|sql)$/],
	["doc", /^(files?|docs?|documents?|pdf|artifacts?|guidelines?|skills?|memory|notes?|read|history|support|capabilities|spec|schema)$/],
	["list", /^(list|accounts?|assets?)$/],
];

/** The picture for a tool, from its name: a tool the package has never heard of still gets one. */
export function stepKind(toolName: string | undefined, writes = false): StepKind {
	const words = (toolName ?? "")
		.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
		.toLowerCase()
		.split(/[^a-z0-9]+/);
	for (const [kind, pattern] of KINDS) {
		// A change is a change whatever it touches; only making pictures looks like itself.
		if (writes && kind !== "image") break;
		if (words.some((word) => pattern.test(word))) return kind;
	}
	return writes ? "write" : "tool";
}
