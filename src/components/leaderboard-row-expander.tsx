"use client";

import type React from "react";
import { useState } from "react";

type LeaderboardRowExpanderProps = {
	codeSlot: React.ReactNode;
};

export function LeaderboardRowExpander({ codeSlot }: LeaderboardRowExpanderProps) {
	const [expanded, setExpanded] = useState(false);

	return (
		<div className="flex flex-col">
			<div
				className="overflow-hidden transition-[max-height] duration-300 ease-in-out"
				style={{ maxHeight: expanded ? "600px" : "96px" }}
			>
				{codeSlot}
			</div>
			<button
				type="button"
				onClick={() => setExpanded((v) => !v)}
				className="self-start pt-1.5 font-mono text-xs text-gray-600 transition-colors hover:text-zinc-300"
			>
				{expanded ? "// collapse" : "// show more"}
			</button>
		</div>
	);
}
