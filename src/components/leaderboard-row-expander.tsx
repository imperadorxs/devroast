"use client";

import type React from "react";
import { useState } from "react";

// Max lines visible in collapsed state.
// Matches max-height: 96px with leading-5 (20px/line).
const COLLAPSED_LINE_LIMIT = 4;

type LeaderboardRowExpanderProps = {
	codeSlot: React.ReactNode;
	lineCount: number;
};

export function LeaderboardRowExpander({ codeSlot, lineCount }: LeaderboardRowExpanderProps) {
	const [expanded, setExpanded] = useState(false);
	const collapsible = lineCount > COLLAPSED_LINE_LIMIT;

	return (
		<div className="flex flex-col">
			<div
				className="overflow-hidden transition-[max-height] duration-300 ease-in-out"
				style={{ maxHeight: collapsible && !expanded ? "96px" : "600px" }}
			>
				{codeSlot}
			</div>
			{collapsible && (
				<button
					type="button"
					onClick={() => setExpanded((v) => !v)}
					className="self-start pt-1.5 font-mono text-xs text-gray-400 transition-colors hover:text-zinc-200"
				>
					{expanded ? "// collapse" : "// show more"}
				</button>
			)}
		</div>
	);
}
