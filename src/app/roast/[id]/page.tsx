import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CodeBlock } from "@/components/code-block";
import { ShareButton } from "@/components/share-button";
import { AnalysisCard } from "@/components/ui/analysis-card";
import type { BadgeSeverity } from "@/components/ui/badge";
import { Badge } from "@/components/ui/badge";
import { DiffLine } from "@/components/ui/diff-line";
import { ScoreRing } from "@/components/ui/score-ring";
import { db } from "@/db";
import { issues, submissions } from "@/db/schema";
import { computeDiff } from "@/lib/compute-diff";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type PageProps = {
	params: Promise<{ id: string }>;
};

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const { id } = await params;

	const [submission] = await db
		.select({
			score: submissions.score,
			verdict: submissions.verdict,
			roastQuote: submissions.roastQuote,
		})
		.from(submissions)
		.where(eq(submissions.id, id));

	if (!submission) return {};

	const score = Number(submission.score);
	const title = `${score}/10 — ${submission.verdict.replace(/_/g, " ")} · devroast`;
	const description = submission.roastQuote;
	const imageUrl = `/api/og/roast/${id}`;

	return {
		title,
		description,
		openGraph: {
			title,
			description,
			images: [{ url: imageUrl, width: 1200, height: 630, type: "image/webp" }],
		},
		twitter: {
			card: "summary_large_image",
			title,
			description,
			images: [imageUrl],
		},
	};
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const VERDICT_LABELS: Record<string, string> = {
	legendary_disaster: "legendary_disaster",
	needs_serious_help: "needs_serious_help",
	mediocre: "mediocre",
	not_bad: "not_bad",
	actually_decent: "actually_decent",
};

function SectionTitle({ title }: { title: string }) {
	return (
		<div className="flex items-center gap-2">
			<span className="font-mono text-sm font-bold text-emerald-500">{"//"}</span>
			<span className="font-mono text-sm font-bold text-zinc-50">{title}</span>
		</div>
	);
}

function Divider() {
	return <div className="h-px w-full bg-border" />;
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function RoastResultPage({ params }: PageProps) {
	const { id } = await params;

	// Fetch submission
	const [submission] = await db.select().from(submissions).where(eq(submissions.id, id));

	if (!submission) notFound();

	// Build absolute share URL
	const headersList = await headers();
	const host = headersList.get("host") ?? "localhost:3000";
	const protocol = host.startsWith("localhost") ? "http" : "https";
	const shareUrl = `${protocol}://${host}/roast/${id}`;

	// Fetch issues ordered by order column
	const submissionIssues = await db
		.select()
		.from(issues)
		.where(eq(issues.submissionId, id))
		.orderBy(asc(issues.order));

	const score = Number(submission.score);

	// Compute diff if suggestedFix is available
	const diffLines = submission.suggestedFix
		? computeDiff(submission.code, submission.suggestedFix)
		: null;

	return (
		<main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-10 pb-16 pt-14">
			{/* Score hero */}
			<div className="flex items-center gap-12">
				<ScoreRing score={score} size={180} strokeWidth={4} />

				<div className="flex flex-1 flex-col gap-4">
					{/* Verdict badge */}
					<Badge
						severity={score <= 4 ? "critical" : score <= 7 ? "warning" : "good"}
						label={`verdict: ${VERDICT_LABELS[submission.verdict]}`}
					/>

					{/* Roast quote */}
					<p className="font-mono text-xl leading-relaxed text-zinc-50">{submission.roastQuote}</p>

					{/* Meta + share */}
					<div className="flex items-center gap-4">
						<div className="flex items-center gap-4 font-mono text-xs text-gray-400">
							<span>lang: {submission.lang}</span>
							<span>·</span>
							<span>{submission.lineCount} lines</span>
							{submission.roastMode && (
								<>
									<span>·</span>
									<span className="text-emerald-600">roast mode</span>
								</>
							)}
						</div>
						<ShareButton url={shareUrl} />
					</div>
				</div>
			</div>

			<Divider />

			{/* Submitted code */}
			<div className="flex flex-col gap-4">
				<SectionTitle title="your_submission" />
				<CodeBlock.Root>
					<CodeBlock.Header />
					<CodeBlock.Content code={submission.code} lang={submission.lang} />
				</CodeBlock.Root>
			</div>

			<Divider />

			{/* Detailed analysis */}
			{submissionIssues.length > 0 && (
				<div className="flex flex-col gap-6">
					<SectionTitle title="detailed_analysis" />
					<div className="grid grid-cols-2 gap-5">
						{submissionIssues.map((issue) => (
							<AnalysisCard.Root key={issue.id}>
								<AnalysisCard.Header>
									<Badge severity={issue.severity as BadgeSeverity} label={issue.severity} />
								</AnalysisCard.Header>
								<AnalysisCard.Title>{issue.title}</AnalysisCard.Title>
								<AnalysisCard.Description>{issue.description}</AnalysisCard.Description>
							</AnalysisCard.Root>
						))}
					</div>
				</div>
			)}

			{/* Suggested fix — diff */}
			{diffLines && (
				<>
					<Divider />
					<div className="flex flex-col gap-6">
						<SectionTitle title="suggested_fix" />
						<div className="overflow-hidden rounded border border-border bg-bg-input">
							{/* Diff header */}
							<div className="flex h-10 items-center border-b border-border px-4">
								<span className="font-mono text-xs text-gray-400">original → suggested fix</span>
							</div>
							{/* Diff lines */}
							<div className="py-1">
								{diffLines.map((line, i) => (
									<DiffLine.Root
										// biome-ignore lint/suspicious/noArrayIndexKey: stable list, no reorder
										key={i}
										type={line.type}
									>
										<DiffLine.Prefix type={line.type} />
										<DiffLine.Code type={line.type}>{line.code}</DiffLine.Code>
									</DiffLine.Root>
								))}
							</div>
						</div>
					</div>
				</>
			)}

			{/* Submission ID footer */}
			<p className="text-center font-mono text-xs text-gray-500">roast id: {id}</p>
		</main>
	);
}
