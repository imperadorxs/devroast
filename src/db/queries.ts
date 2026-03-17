import { asc, avg, count, eq } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { db } from "@/db";
import { submissions } from "@/db/schema";

const REVALIDATE_SECONDS = 3600; // 1 hour

export const getStats = unstable_cache(
	async () => {
		const [result] = await db
			.select({ total: count(), avgScore: avg(submissions.score) })
			.from(submissions)
			.where(eq(submissions.isPublic, true));

		return {
			total: result.total,
			avgScore: Number(result.avgScore ?? 0),
		};
	},
	["submissions-stats"],
	{ revalidate: REVALIDATE_SECONDS }
);

export const getLeaderboard = unstable_cache(
	async (limit: number) => {
		const rows = await db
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
			.limit(limit);

		return rows.map((row) => ({
			...row,
			score: Number(row.score),
		}));
	},
	["submissions-leaderboard"],
	{ revalidate: REVALIDATE_SECONDS }
);
