"use client";

import Link from "next/link";
import { useState } from "react";
import { twMerge } from "tailwind-merge";
import { CodeEditor } from "@/components/code-editor";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";

const STATIC_LEADERBOARD = [
	{
		rank: 1,
		score: 1.2,
		lang: "javascript",
		lines: ['eval(prompt("enter code"))', "document.write(response)", "// trust the user lol"],
	},
	{
		rank: 2,
		score: 1.8,
		lang: "typescript",
		lines: [
			"if (x == true) { return true; }",
			"else if (x == false) { return false; }",
			"else { return !false; }",
		],
	},
	{
		rank: 3,
		score: 2.1,
		lang: "sql",
		lines: ["SELECT * FROM users WHERE 1=1", "-- TODO: add authentication"],
	},
] as const;

function SectionTitle({ slash, title }: { slash: string; title: string }) {
	return (
		<div className="flex items-center gap-2">
			<span className="font-mono text-sm font-bold text-emerald-500">{slash}</span>
			<span className="font-mono text-sm font-bold text-zinc-50">{title}</span>
		</div>
	);
}

function isComment(line: string) {
	return line.startsWith("//") || line.startsWith("--");
}

const MAX_CHARS = 2000;

export default function HomePage() {
	const [code, setCode] = useState("");
	const [roastMode, setRoastMode] = useState(true);

	const charCount = code.length;
	const isOverLimit = charCount > MAX_CHARS;
	const canSubmit = charCount > 0 && !isOverLimit;

	return (
		<main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-10 pb-16 pt-20">
			{/* Hero */}
			<div className="flex flex-col items-center gap-3 text-center">
				<h1 className="font-mono text-4xl font-bold">
					<span className="text-emerald-500">$ </span>
					<span className="text-zinc-50">paste your code. get roasted.</span>
				</h1>
				<p className="font-mono text-sm text-gray-500">
					{"// drop your code below and we'll rate it — brutally honest or full roast mode"}
				</p>
			</div>

			{/* Code editor + char counter */}
			<div className="flex flex-col gap-1.5">
				<CodeEditor
					value={code}
					onChange={setCode}
					placeholder={"// paste your code here...\nfunction example() {\n  // ...\n}"}
					className="h-[360px] w-full"
				/>
				<div className="flex justify-end">
					<span
						className={twMerge(
							"font-mono text-xs tabular-nums transition-colors",
							isOverLimit ? "text-red-500" : "text-gray-600"
						)}
					>
						{charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
					</span>
				</div>
			</div>

			{/* Actions bar */}
			<div className="flex w-full items-center justify-between">
				<div className="flex items-center gap-4">
					<Toggle
						id="roast-mode"
						label="roast mode"
						checked={roastMode}
						onCheckedChange={setRoastMode}
					/>
					<span className="font-mono text-xs text-gray-600">{"// maximum sarcasm enabled"}</span>
				</div>
				<Button variant="primary" disabled={!canSubmit}>
					$ roast_my_code
				</Button>
			</div>

			{/* Footer hint */}
			<p className="text-center font-mono text-xs text-gray-600">
				2,847 codes roasted&nbsp;&nbsp;·&nbsp;&nbsp;avg score: 4.2/10
			</p>

			{/* Spacer */}
			<div className="h-8" />

			{/* Leaderboard preview */}
			<div className="flex flex-col gap-6">
				{/* Header */}
				<div className="flex items-center justify-between">
					<SectionTitle slash="//" title="shame_leaderboard" />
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
					{STATIC_LEADERBOARD.map((entry, i) => (
						<div
							key={entry.rank}
							className={twMerge(
								"flex items-start px-5 py-4",
								i < STATIC_LEADERBOARD.length - 1 && "border-b border-border"
							)}
						>
							<span
								className={twMerge(
									"w-[50px] font-mono text-xs",
									entry.rank === 1 ? "text-amber-500" : "text-gray-500"
								)}
							>
								{entry.rank}
							</span>
							<span className="w-[70px] font-mono text-xs font-bold text-red-500">
								{entry.score.toFixed(1)}
							</span>
							<div className="flex flex-1 flex-col gap-0.5">
								{entry.lines.map((line) => (
									<span
										key={line}
										className={twMerge(
											"font-mono text-xs",
											isComment(line) ? "text-code-comment" : "text-zinc-50"
										)}
									>
										{line}
									</span>
								))}
							</div>
							<span className="w-[100px] font-mono text-xs text-gray-500">{entry.lang}</span>
						</div>
					))}
				</div>

				{/* Footer hint */}
				<p className="py-2 text-center font-mono text-xs text-gray-600">
					showing top 3 of 2,847&nbsp;&nbsp;·&nbsp;&nbsp;
					<Link href="/leaderboard" className="transition-colors hover:text-zinc-300">
						view full leaderboard &gt;&gt;
					</Link>
				</p>
			</div>
		</main>
	);
}
