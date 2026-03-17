import { TRPCError } from "@trpc/server";
import { asc, avg, count, eq } from "drizzle-orm";
import { z } from "zod";
import { type codeLangEnum, issues, submissions } from "@/db/schema";
import { detectLanguage } from "@/lib/detect-language";
import { analyzeCode } from "@/lib/gemini";
import { baseProcedure, createTRPCRouter } from "../init";

type CodeLang = (typeof codeLangEnum.enumValues)[number];

export const submissionsRouter = createTRPCRouter({
	stats: baseProcedure.query(async ({ ctx }) => {
		const [result] = await ctx.db
			.select({ total: count(), avgScore: avg(submissions.score) })
			.from(submissions)
			.where(eq(submissions.isPublic, true));

		return {
			total: result.total,
			avgScore: Number(result.avgScore ?? 0),
		};
	}),

	leaderboard: baseProcedure
		.input(z.object({ limit: z.number().int().min(1).max(100).default(50) }))
		.query(async ({ ctx, input }) => {
			const rows = await ctx.db
				.select({
					id: submissions.id,
					code: submissions.code,
					lang: submissions.lang,
					score: submissions.score,
					verdict: submissions.verdict,
					lineCount: submissions.lineCount,
				})
				.from(submissions)
				.where(eq(submissions.isPublic, true))
				.orderBy(asc(submissions.score))
				.limit(input.limit);

			return rows.map((row) => ({
				...row,
				score: Number(row.score),
			}));
		}),

	roast: baseProcedure
		.input(
			z.object({
				code: z.string().min(10).max(10000),
				roastMode: z.boolean().default(false),
			})
		)
		.mutation(async ({ ctx, input }) => {
			const lang = detectLanguage(input.code) as CodeLang;
			const lineCount = input.code.split("\n").filter((l) => l.trim().length > 0).length;

			const analysis = await analyzeCode(input.code, lang, input.roastMode);

			const [submission] = await ctx.db
				.insert(submissions)
				.values({
					code: input.code,
					lang,
					lineCount,
					score: analysis.score.toFixed(1),
					verdict: analysis.verdict,
					roastQuote: analysis.roastQuote,
					roastMode: input.roastMode,
					suggestedFix: analysis.suggestedFix ?? null,
					isPublic: true,
				})
				.returning({ id: submissions.id });

			if (!submission) {
				throw new TRPCError({
					code: "INTERNAL_SERVER_ERROR",
					message: "Failed to save submission",
				});
			}

			if (analysis.issues.length > 0) {
				await ctx.db.insert(issues).values(
					analysis.issues.map((issue, order) => ({
						submissionId: submission.id,
						severity: issue.severity,
						title: issue.title,
						description: issue.description,
						order,
					}))
				);
			}

			return { id: submission.id };
		}),
});
