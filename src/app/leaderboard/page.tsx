import { twMerge } from "tailwind-merge";
import { CodeBlock } from "@/components/code-block";

// ─── Static data ─────────────────────────────────────────────────────────────

type Entry = {
	rank: number;
	score: number;
	lang: string;
	lineCount: number;
	code: string;
};

const ENTRIES: Entry[] = [
	{
		rank: 1,
		score: 1.2,
		lang: "javascript",
		lineCount: 3,
		code: 'eval(prompt("enter code"))\ndocument.write(response)\n// trust the user lol',
	},
	{
		rank: 2,
		score: 1.8,
		lang: "typescript",
		lineCount: 3,
		code: "if (x == true) { return true; }\nelse if (x == false) { return false; }\nelse { return !false; }",
	},
	{
		rank: 3,
		score: 2.1,
		lang: "sql",
		lineCount: 2,
		code: "SELECT * FROM users WHERE 1=1\n-- TODO: add authentication",
	},
	{
		rank: 4,
		score: 2.3,
		lang: "go",
		lineCount: 3,
		code: 'err := doSomething()\n// it\'s fine\nfmt.Println("done")',
	},
	{
		rank: 5,
		score: 2.6,
		lang: "javascript",
		lineCount: 3,
		code: "const data = fetch(url)\nconsole.log(data.json())\n// why isn't this working",
	},
];

// ─── Score color ─────────────────────────────────────────────────────────────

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
	return "text-gray-500";
}

// ─── Entry component ─────────────────────────────────────────────────────────

async function LeaderboardEntry({ entry }: { entry: Entry }) {
	return (
		<div className="overflow-hidden rounded border border-border">
			{/* Meta row */}
			<div className="flex h-12 items-center justify-between border-b border-border px-5">
				<div className="flex items-center gap-4">
					{/* Rank */}
					<div className="flex items-center gap-1.5">
						<span className="font-mono text-xs text-gray-600">#</span>
						<span className={twMerge("font-mono text-sm font-bold", rankColor(entry.rank))}>
							{entry.rank}
						</span>
					</div>

					{/* Score */}
					<div className="flex items-center gap-1.5">
						<span className="font-mono text-xs text-gray-600">score:</span>
						<span className={twMerge("font-mono text-sm font-bold", scoreColor(entry.score))}>
							{entry.score.toFixed(1)}
						</span>
					</div>
				</div>

				<div className="flex items-center gap-3">
					<span className="font-mono text-xs text-gray-500">{entry.lang}</span>
					<span className="font-mono text-xs text-gray-600">{entry.lineCount} lines</span>
				</div>
			</div>

			{/* Code block — no header, just the code */}
			<CodeBlock.Root className="rounded-none border-0">
				<CodeBlock.Content code={entry.code} lang={entry.lang} />
			</CodeBlock.Root>
		</div>
	);
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default async function LeaderboardPage() {
	return (
		<main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-10 pb-16 pt-14">
			{/* Hero */}
			<div className="flex flex-col gap-4">
				<h1 className="font-mono text-3xl font-bold">
					<span className="text-emerald-500">&gt; </span>
					<span className="text-zinc-50">shame_leaderboard</span>
				</h1>
				<p className="font-mono text-sm text-gray-500">
					{"// the most roasted code on the internet"}
				</p>
				<div className="flex items-center gap-2 font-mono text-xs text-gray-600">
					<span>2,847 submissions</span>
					<span>·</span>
					<span>avg score: 4.2/10</span>
				</div>
			</div>

			{/* Entries */}
			<div className="flex flex-col gap-5">
				{ENTRIES.map((entry) => (
					<LeaderboardEntry key={entry.rank} entry={entry} />
				))}
			</div>
		</main>
	);
}
