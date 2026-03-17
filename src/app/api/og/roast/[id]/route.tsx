import { ImageResponse } from "@takumi-rs/image-response";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { submissions } from "@/db/schema";

// ---------------------------------------------------------------------------
// Design tokens (from Figma "Screen 4 - OG Image")
// ---------------------------------------------------------------------------

const BG_PAGE = "#0A0A0A";
const TEXT_PRIMARY = "#FAFAFA";
const TEXT_TERTIARY = "#4B5563";
const ACCENT_GREEN = "#10B981";
const ACCENT_AMBER = "#F59E0B";
const ACCENT_RED = "#EF4444";

function getVerdictColor(score: number): string {
	if (score <= 4) return ACCENT_RED;
	if (score <= 7) return ACCENT_AMBER;
	return ACCENT_GREEN;
}

// ---------------------------------------------------------------------------
// OG Image Component
// ---------------------------------------------------------------------------

type OgImageProps = {
	score: number;
	verdict: string;
	lang: string;
	lineCount: number;
	roastQuote: string;
};

function RoastOgImage({ score, verdict, lang, lineCount, roastQuote }: OgImageProps) {
	const verdictColor = getVerdictColor(score);
	const scoreDisplay = score % 1 === 0 ? String(score) : score.toFixed(1);

	return (
		<div
			style={{
				width: "100%",
				height: "100%",
				backgroundColor: BG_PAGE,
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				gap: "28px",
				padding: "64px",
				fontFamily: "Geist, sans-serif",
			}}
		>
			{/* Logo row */}
			<div
				style={{
					display: "flex",
					flexDirection: "row",
					alignItems: "center",
					gap: "8px",
				}}
			>
				<span
					style={{
						color: ACCENT_GREEN,
						fontSize: "24px",
						fontWeight: 700,
						lineHeight: 1,
					}}
				>
					{">"}
				</span>
				<span
					style={{
						color: TEXT_PRIMARY,
						fontSize: "20px",
						fontWeight: 500,
						lineHeight: 1,
					}}
				>
					devroast
				</span>
			</div>

			{/* Score row */}
			<div
				style={{
					display: "flex",
					flexDirection: "row",
					alignItems: "flex-end",
					gap: "4px",
				}}
			>
				<span
					style={{
						color: ACCENT_AMBER,
						fontSize: "160px",
						fontWeight: 900,
						lineHeight: 1,
					}}
				>
					{scoreDisplay}
				</span>
				<span
					style={{
						color: TEXT_TERTIARY,
						fontSize: "56px",
						fontWeight: 400,
						lineHeight: 1,
						paddingBottom: "12px",
					}}
				>
					/10
				</span>
			</div>

			{/* Verdict row */}
			<div
				style={{
					display: "flex",
					flexDirection: "row",
					alignItems: "center",
					gap: "8px",
				}}
			>
				<div
					style={{
						width: "12px",
						height: "12px",
						borderRadius: "50%",
						backgroundColor: verdictColor,
						flexShrink: 0,
					}}
				/>
				<span
					style={{
						color: verdictColor,
						fontSize: "20px",
						fontWeight: 400,
					}}
				>
					{verdict}
				</span>
			</div>

			{/* Lang info */}
			<span
				style={{
					color: TEXT_TERTIARY,
					fontSize: "16px",
					fontWeight: 400,
				}}
			>
				{`lang: ${lang} · ${lineCount} lines`}
			</span>

			{/* Roast quote */}
			<span
				style={{
					color: TEXT_PRIMARY,
					fontSize: "22px",
					fontWeight: 400,
					lineHeight: 1.5,
					textAlign: "center",
					maxWidth: "900px",
				}}
			>
				{`"${roastQuote}"`}
			</span>
		</div>
	);
}

// ---------------------------------------------------------------------------
// Route Handler
// ---------------------------------------------------------------------------

type RouteProps = {
	params: Promise<{ id: string }>;
};

export async function GET(_req: Request, { params }: RouteProps) {
	const { id } = await params;

	const [submission] = await db
		.select({
			score: submissions.score,
			verdict: submissions.verdict,
			lang: submissions.lang,
			lineCount: submissions.lineCount,
			roastQuote: submissions.roastQuote,
		})
		.from(submissions)
		.where(eq(submissions.id, id));

	if (!submission) return notFound();

	const score = Number(submission.score);

	return new ImageResponse(
		<RoastOgImage
			score={score}
			verdict={submission.verdict}
			lang={submission.lang}
			lineCount={submission.lineCount}
			roastQuote={submission.roastQuote}
		/>,
		{
			width: 1200,
			height: 630,
			format: "webp",
			headers: {
				"Cache-Control": "public, immutable, max-age=31536000",
			},
		}
	);
}
