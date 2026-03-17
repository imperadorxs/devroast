import { Suspense } from "react";
import { LeaderboardContent } from "@/components/leaderboard-content";
import { LeaderboardSkeleton } from "@/components/leaderboard-skeleton";

export const dynamic = "force-dynamic";

export default function LeaderboardPage() {
	return (
		<main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-10 pb-16 pt-14">
			<Suspense fallback={<LeaderboardSkeleton />}>
				<LeaderboardContent />
			</Suspense>
		</main>
	);
}
