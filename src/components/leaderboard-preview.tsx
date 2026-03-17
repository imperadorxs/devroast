import Link from "next/link";
import { twMerge } from "tailwind-merge";
import { caller } from "@/trpc/server";

function isComment(line: string) {
	return line.startsWith("//") || line.startsWith("--") || line.startsWith("#");
}

// First 3 lines of code, trimmed to avoid huge cells
function getPreviewLines(code: string): string[] {
	return code
		.split("\n")
		.map((l) => l.trim())
		.filter((l) => l.length > 0)
		.slice(0, 3);
}

export async function LeaderboardPreview() {
	const [entries, stats] = await Promise.all([
		caller.submissions.leaderboard({ limit: 3 }),
		caller.submissions.stats(),
	]);

	return (
		<div className="flex flex-col gap-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-2">
					<span className="font-mono text-sm font-bold text-emerald-500">{"//"}</span>
					<span className="font-mono text-sm font-bold text-zinc-50">{"shame_leaderboard"}</span>
				</div>
				<Link
					href="/leaderboard"
					className="font-mono text-xs text-gray-500 transition-colors hover:text-zinc-300"
				>
					$ view_all &gt;&gt;
				</Link>
			</div>

			{/* Subtitle */}
			<p className="font-mono text-xs text-gray-600">
				{"// the worst code on the internet, ranked by shame"}
			</p>

			{/* Table */}
			<div className="overflow-hidden rounded border border-border">
				{/* Table header */}
				<div className="flex h-10 items-center border-b border-border bg-bg-subtle px-5">
					<span className="w-[50px] font-mono text-xs font-medium text-gray-600">#</span>
					<span className="w-[70px] font-mono text-xs font-medium text-gray-600">score</span>
					<span className="flex-1 font-mono text-xs font-medium text-gray-600">code</span>
					<span className="w-[100px] font-mono text-xs font-medium text-gray-600">lang</span>
				</div>

				{/* Rows */}
				{entries.map((entry, i) => {
					const lines = getPreviewLines(entry.code);

					return (
						<div
							key={entry.id}
							className={twMerge(
								"flex items-start px-5 py-4",
								i < entries.length - 1 && "border-b border-border"
							)}
						>
							<span
								className={twMerge(
									"w-[50px] font-mono text-xs",
									i === 0 ? "text-amber-500" : "text-gray-500"
								)}
							>
								{i + 1}
							</span>
							<span className="w-[70px] font-mono text-xs font-bold text-red-500">
								{entry.score.toFixed(1)}
							</span>
							<div className="flex flex-1 flex-col gap-0.5 overflow-hidden">
								{lines.map((line) => (
									<span
										key={line}
										className={twMerge(
											"truncate font-mono text-xs",
											isComment(line) ? "text-code-comment" : "text-zinc-50"
										)}
									>
										{line}
									</span>
								))}
							</div>
							<span className="w-[100px] font-mono text-xs text-gray-500">{entry.lang}</span>
						</div>
					);
				})}
			</div>

			{/* Footer — total roasts */}
			<p className="py-2 text-center font-mono text-xs text-gray-600">
				showing top 3 of {stats.total.toLocaleString()}
				&nbsp;&nbsp;·&nbsp;&nbsp;
				<Link href="/leaderboard" className="transition-colors hover:text-zinc-300">
					view full leaderboard &gt;&gt;
				</Link>
			</p>
		</div>
	);
}
