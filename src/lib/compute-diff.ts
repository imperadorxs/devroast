import { diffLines } from "diff";

export type DiffLine = {
	type: "context" | "added" | "removed";
	code: string;
};

export function computeDiff(original: string, fixed: string): DiffLine[] {
	const changes = diffLines(original, fixed);
	const lines: DiffLine[] = [];

	for (const change of changes) {
		const type = change.added ? "added" : change.removed ? "removed" : "context";
		const rawLines = (change.value ?? "").split("\n");

		// diffLines includes a trailing empty string when value ends with \n
		const trimmed = rawLines[rawLines.length - 1] === "" ? rawLines.slice(0, -1) : rawLines;

		for (const line of trimmed) {
			lines.push({ type, code: line });
		}
	}

	return lines;
}
