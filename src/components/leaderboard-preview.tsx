import { asc, avg, count, eq } from "drizzle-orm";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { twMerge } from "tailwind-merge";
import { CodeBlock } from "@/components/code-block";
import { LeaderboardRowExpander } from "@/components/leaderboard-row-expander";
import { db } from "@/db";
import { submissions } from "@/db/schema";

async function fetchLeaderboardPreview() {
	"use cache";
	cacheLife("hours");

	const [rawEntries, statsRows] = await Promise.all([
		db
			.select({
				id: submissions.id,
				code: submissions.code,
				lang: submissions.lang,
				score: submissions.score,
				lineCount: submissions.lineCount,
			})
			.from(submissions)
			.where(eq(submissions.isPublic, true))
			.orderBy(asc(submissions.score))
			.limit(3),
		db
			.select({ total: count(), avgScore: avg(submissions.score) })
			.from(submissions)
			.where(eq(submissions.isPublic, true)),
	]);

	return {
		entries: rawEntries.map((row) => ({ ...row, score: Number(row.score) })),
		stats: { total: statsRows[0].total, avgScore: Number(statsRows[0].avgScore ?? 0) },
	};
}

export async function LeaderboardPreview() {
	try {
		const { entries, stats } = await fetchLeaderboardPreview();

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
						className="font-mono text-xs text-gray-400 transition-colors hover:text-zinc-300"
					>
						$ view_all &gt;&gt;
					</Link>
				</div>

				{/* Subtitle */}
				<p className="font-mono text-xs text-gray-400">
					{"// the worst code on the internet, ranked by shame"}
				</p>

				{/* Table */}
				<div className="overflow-hidden rounded border border-border">
					{/* Table header */}
					<div className="flex h-10 items-center border-b border-border bg-bg-subtle px-5">
						<span className="w-[50px] font-mono text-xs font-medium text-gray-400">#</span>
						<span className="w-[70px] font-mono text-xs font-medium text-gray-400">score</span>
						<span className="flex-1 font-mono text-xs font-medium text-gray-400">code</span>
						<span className="w-[100px] font-mono text-xs font-medium text-gray-400">lang</span>
					</div>

					{/* Rows */}
					{
						await Promise.all(
							entries.map(async (entry, i) => (
								<div
									key={entry.id}
									className={twMerge(
										"flex items-start gap-4 px-5 py-4",
										i < entries.length - 1 && "border-b border-border"
									)}
								>
									{/* Rank */}
									<span
										className={twMerge(
											"w-[50px] shrink-0 font-mono text-xs",
											i === 0 ? "text-amber-500" : "text-gray-400"
										)}
									>
										{i + 1}
									</span>

									{/* Score */}
									<span className="w-[70px] shrink-0 font-mono text-xs font-bold text-red-500">
										{entry.score.toFixed(1)}
									</span>

									{/* Code — collapsible com syntax highlight */}
									<div className="min-w-0 flex-1">
										<LeaderboardRowExpander
											lineCount={entry.code.split("\n").filter((l) => l.trim().length > 0).length}
											codeSlot={
												<CodeBlock.Content
													code={entry.code}
													lang={entry.lang}
													className="[&>pre]:!bg-transparent [&>pre]:!p-0 [&>pre]:text-xs [&>pre]:leading-5"
												/>
											}
										/>
									</div>

									{/* Lang */}
									<span className="w-[100px] shrink-0 font-mono text-xs text-gray-400">
										{entry.lang}
									</span>
								</div>
							))
						)
					}
				</div>

				{/* Footer — total roasts */}
				<p className="py-2 text-center font-mono text-xs text-gray-400">
					showing top 3 of {stats.total.toLocaleString()}
					&nbsp;&nbsp;·&nbsp;&nbsp;
					<Link href="/leaderboard" className="transition-colors hover:text-zinc-300">
						view full leaderboard &gt;&gt;
					</Link>
				</p>
			</div>
		);
	} catch {
		return null;
	}
}
