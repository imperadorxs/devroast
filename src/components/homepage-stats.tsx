import { avg, count, eq } from "drizzle-orm";
import { cacheLife } from "next/cache";
import { db } from "@/db";
import { submissions } from "@/db/schema";
import { StatsDisplay } from "./stats-display";

async function fetchStats() {
	"use cache";
	cacheLife("hours");

	const [result] = await db
		.select({ total: count(), avgScore: avg(submissions.score) })
		.from(submissions)
		.where(eq(submissions.isPublic, true));

	return {
		total: result.total,
		avgScore: Number(result.avgScore ?? 0),
	};
}

export async function HomepageStats() {
	try {
		const stats = await fetchStats();
		return <StatsDisplay total={stats.total} avgScore={stats.avgScore} />;
	} catch {
		return null;
	}
}
