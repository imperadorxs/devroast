import { asc, avg, count, eq } from "drizzle-orm";
import { z } from "zod";
import { submissions } from "@/db/schema";
import { baseProcedure, createTRPCRouter } from "../init";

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
});
