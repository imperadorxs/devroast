import { caller } from "@/trpc/server";
import { StatsDisplay } from "./stats-display";

export async function HomepageStats() {
	const stats = await caller.submissions.stats();

	return <StatsDisplay total={stats.total} avgScore={stats.avgScore} />;
}
