import { CodeBlock } from "@/components/code-block";
import { AnalysisCard } from "@/components/ui/analysis-card";
import type { BadgeSeverity } from "@/components/ui/badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DiffLine } from "@/components/ui/diff-line";
import { ScoreRing } from "@/components/ui/score-ring";

// ─── Static data ─────────────────────────────────────────────────────────────

const STATIC_RESULT = {
	id: "3f2e1d0c-4b5a-6c7d-8e9f-0a1b2c3d4e5f",
	score: 3.5,
	verdict: "needs_serious_help" as const,
	roastQuote: '"this code looks like it was written during a power outage... in 2005."',
	lang: "javascript",
	lineCount: 16,
	roastMode: true,
	code: `function calculateTotal(items) {
  var total = 0;
  for (var i = 0; i < items.length; i++) {
    total = total + items[i].price;
  }

  if (total > 100) {
    console.log("discount applied");
    total = total * 0.9;
  }

  // TODO: handle tax calculation
  // TODO: handle currency conversion

  return total;
}`,
	issues: [
		{
			severity: "critical" as BadgeSeverity,
			title: "using var instead of const/let",
			description:
				"var is function-scoped and leads to hoisting bugs. use const by default, let when reassignment is needed.",
		},
		{
			severity: "warning" as BadgeSeverity,
			title: "imperative loop pattern",
			description:
				"for loops are verbose and error-prone. use .reduce() or .map() for cleaner, functional transformations.",
		},
		{
			severity: "good" as BadgeSeverity,
			title: "clear naming conventions",
			description:
				"calculateTotal and items are descriptive, self-documenting names that communicate intent without comments.",
		},
		{
			severity: "good" as BadgeSeverity,
			title: "single responsibility",
			description:
				"the function does one thing well — calculates a total. no side effects, no mixed concerns, no hidden complexity.",
		},
	],
	diff: {
		filename: "your_code.js → improved_code.js",
		lines: [
			{ type: "context" as const, code: "function calculateTotal(items) {" },
			{ type: "removed" as const, code: "  var total = 0;" },
			{ type: "removed" as const, code: "  for (var i = 0; i < items.length; i++) {" },
			{ type: "removed" as const, code: "    total = total + items[i].price;" },
			{ type: "removed" as const, code: "  }" },
			{ type: "removed" as const, code: "  return total;" },
			{
				type: "added" as const,
				code: "  return items.reduce((sum, item) => sum + item.price, 0);",
			},
			{ type: "context" as const, code: "}" },
		],
	},
};

const VERDICT_LABELS: Record<string, string> = {
	legendary_disaster: "legendary_disaster",
	needs_serious_help: "needs_serious_help",
	mediocre: "mediocre",
	not_bad: "not_bad",
	actually_decent: "actually_decent",
};

// ─── Section title ────────────────────────────────────────────────────────────

function SectionTitle({ title }: { title: string }) {
	return (
		<div className="flex items-center gap-2">
			<span className="font-mono text-sm font-bold text-emerald-500">{"//"}</span>
			<span className="font-mono text-sm font-bold text-zinc-50">{title}</span>
		</div>
	);
}

// ─── Divider ─────────────────────────────────────────────────────────────────

function Divider() {
	return <div className="h-px w-full bg-border" />;
}

// ─── Page ────────────────────────────────────────────────────────────────────

type PageProps = {
	params: Promise<{ id: string }>;
};

export default async function RoastResultPage({ params }: PageProps) {
	const { id } = await params;
	const result = STATIC_RESULT;

	return (
		<main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-10 pb-16 pt-14">
			{/* Score hero */}
			<div className="flex items-center gap-12">
				<ScoreRing score={result.score} size={180} strokeWidth={4} />

				<div className="flex flex-1 flex-col gap-4">
					{/* Verdict badge */}
					<Badge
						severity={result.score <= 4 ? "critical" : result.score <= 7 ? "warning" : "good"}
						label={`verdict: ${VERDICT_LABELS[result.verdict]}`}
					/>

					{/* Roast quote */}
					<p className="font-mono text-xl leading-relaxed text-zinc-50">{result.roastQuote}</p>

					{/* Meta */}
					<div className="flex items-center gap-4 font-mono text-xs text-gray-600">
						<span>lang: {result.lang}</span>
						<span>·</span>
						<span>{result.lineCount} lines</span>
						{result.roastMode && (
							<>
								<span>·</span>
								<span className="text-emerald-600">roast mode</span>
							</>
						)}
					</div>

					{/* Share */}
					<div className="pt-1">
						<Button variant="outline" size="sm">
							$ share_roast
						</Button>
					</div>
				</div>
			</div>

			<Divider />

			{/* Submitted code */}
			<div className="flex flex-col gap-4">
				<SectionTitle title="your_submission" />
				<CodeBlock.Root>
					<CodeBlock.Header />
					<CodeBlock.Content code={result.code} lang={result.lang} />
				</CodeBlock.Root>
			</div>

			<Divider />

			{/* Detailed analysis */}
			<div className="flex flex-col gap-6">
				<SectionTitle title="detailed_analysis" />
				<div className="grid grid-cols-2 gap-5">
					{result.issues.map((issue) => (
						<AnalysisCard.Root key={issue.title}>
							<AnalysisCard.Header>
								<Badge severity={issue.severity} label={issue.severity} />
							</AnalysisCard.Header>
							<AnalysisCard.Title>{issue.title}</AnalysisCard.Title>
							<AnalysisCard.Description>{issue.description}</AnalysisCard.Description>
						</AnalysisCard.Root>
					))}
				</div>
			</div>

			<Divider />

			{/* Suggested fix — diff */}
			<div className="flex flex-col gap-6">
				<SectionTitle title="suggested_fix" />
				<div className="overflow-hidden rounded border border-border bg-bg-input">
					{/* Diff header */}
					<div className="flex h-10 items-center border-b border-border px-4">
						<span className="font-mono text-xs text-gray-500">{result.diff.filename}</span>
					</div>
					{/* Diff lines */}
					<div className="py-1">
						{result.diff.lines.map((line) => (
							<DiffLine.Root key={`${line.type}-${line.code}`} type={line.type}>
								<DiffLine.Prefix type={line.type} />
								<DiffLine.Code type={line.type}>{line.code}</DiffLine.Code>
							</DiffLine.Root>
						))}
					</div>
				</div>
			</div>

			{/* Submission ID footer */}
			<p className="text-center font-mono text-xs text-gray-700">roast id: {id}</p>
		</main>
	);
}
