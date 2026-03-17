import { getStats } from "@/db/queries";
import { StatsDisplay } from "./stats-display";

export async function HomepageStats() {
	const stats = await getStats();

	return <StatsDisplay total={stats.total} avgScore={stats.avgScore} />;
}
