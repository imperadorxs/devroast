import { avg, count, eq } from "drizzle-orm";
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
});
