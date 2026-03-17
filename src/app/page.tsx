import { Suspense } from "react";

export const dynamic = "force-dynamic";

import { HomepageStats } from "@/components/homepage-stats";
import { LeaderboardPreview } from "@/components/leaderboard-preview";
import { LeaderboardPreviewSkeleton } from "@/components/leaderboard-preview-skeleton";
import { RoastForm } from "@/components/roast-form";
import { StatsSkeleton } from "@/components/stats-skeleton";

export default function HomePage() {
	return (
		<main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-10 pb-16 pt-20">
			{/* Hero */}
			<div className="flex flex-col items-center gap-3 text-center">
				<h1 className="font-mono text-4xl font-bold">
					<span className="text-emerald-500">$ </span>
					<span className="text-zinc-50">paste your code. get roasted.</span>
				</h1>
				<p className="font-mono text-sm text-gray-500">
					{"// drop your code below and we'll rate it — brutally honest or full roast mode"}
				</p>
			</div>

			<RoastForm
				statsSlot={
					<Suspense fallback={<StatsSkeleton />}>
						<HomepageStats />
					</Suspense>
				}
				leaderboardSlot={
					<Suspense fallback={<LeaderboardPreviewSkeleton />}>
						<LeaderboardPreview />
					</Suspense>
				}
			/>
		</main>
	);
}
