import { asc, avg, count, eq } from "drizzle-orm";
import { cacheLife } from "next/cache";
import { twMerge } from "tailwind-merge";
import { CodeBlock } from "@/components/code-block";
import { LeaderboardRowExpander } from "@/components/leaderboard-row-expander";
import { db } from "@/db";
import { submissions } from "@/db/schema";

function scoreColor(score: number): string {
	if (score <= 2.0) return "text-red-500";
	if (score <= 4.0) return "text-orange-500";
	if (score <= 6.0) return "text-amber-500";
	return "text-emerald-500";
}

function rankColor(rank: number): string {
	if (rank === 1) return "text-amber-500";
	if (rank === 2) return "text-zinc-300";
	if (rank === 3) return "text-amber-700";
	return "text-gray-400";
}

type Entry = {
	id: string;
	code: string;
	lang: string;
	score: number;
	lineCount: number;
};

async function LeaderboardEntry({ entry, rank }: { entry: Entry; rank: number }) {
	const lineCount = entry.code.split("\n").filter((l) => l.trim().length > 0).length;

	return (
		<div className="overflow-hidden rounded border border-border">
			{/* Meta row */}
			<div className="flex h-12 items-center justify-between border-b border-border px-5">
				<div className="flex items-center gap-4">
					{/* Rank */}
					<div className="flex items-center gap-1.5">
						<span className="font-mono text-xs text-gray-400">#</span>
						<span className={twMerge("font-mono text-sm font-bold", rankColor(rank))}>{rank}</span>
					</div>

					{/* Score */}
					<div className="flex items-center gap-1.5">
						<span className="font-mono text-xs text-gray-400">score:</span>
						<span className={twMerge("font-mono text-sm font-bold", scoreColor(entry.score))}>
							{entry.score.toFixed(1)}
						</span>
					</div>
				</div>

				<div className="flex items-center gap-3">
					<span className="font-mono text-xs text-gray-400">{entry.lang}</span>
					<span className="font-mono text-xs text-gray-400">{entry.lineCount} lines</span>
				</div>
			</div>

			{/* Code block — collapsible */}
			<CodeBlock.Root className="rounded-none border-0">
				<LeaderboardRowExpander
					lineCount={lineCount}
					codeSlot={<CodeBlock.Content code={entry.code} lang={entry.lang} />}
				/>
			</CodeBlock.Root>
		</div>
	);
}

async function fetchLeaderboard() {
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
			.limit(20),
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

export async function LeaderboardContent() {
	try {
		const { entries, stats } = await fetchLeaderboard();

		return (
			<div className="flex flex-col gap-10">
				{/* Hero */}
				<div className="flex flex-col gap-4">
					<h1 className="font-mono text-3xl font-bold">
						<span className="text-emerald-500">&gt; </span>
						<span className="text-zinc-50">shame_leaderboard</span>
					</h1>
					<p className="font-mono text-sm text-gray-400">
						{"// the most roasted code on the internet"}
					</p>
					<div className="flex items-center gap-2 font-mono text-xs text-gray-400">
						<span>{stats.total.toLocaleString()} submissions</span>
						<span>·</span>
						<span>avg score: {stats.avgScore.toFixed(1)}/10</span>
					</div>
				</div>

				{/* Entries */}
				<div className="flex flex-col gap-5">
					{
						await Promise.all(
							entries.map((entry, i) => (
								<LeaderboardEntry key={entry.id} entry={entry} rank={i + 1} />
							))
						)
					}
				</div>
			</div>
		);
	} catch {
		return null;
	}
}
