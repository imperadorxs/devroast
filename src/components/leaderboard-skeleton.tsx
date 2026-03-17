export function LeaderboardSkeleton() {
	return (
		<div className="flex flex-col gap-10">
			{/* Hero skeleton */}
			<div className="flex flex-col gap-4">
				<div className="h-8 w-64 animate-pulse rounded bg-gray-700" />
				<div className="h-4 w-48 animate-pulse rounded bg-gray-700" />
				<div className="h-3 w-56 animate-pulse rounded bg-gray-700" />
			</div>

			{/* Entry skeletons */}
			<div className="flex flex-col gap-5">
				{[0, 1, 2, 3].map((i) => (
					<div key={i} className="overflow-hidden rounded border border-border">
						{/* Meta row */}
						<div className="flex h-12 items-center justify-between border-b border-border px-5">
							<div className="flex items-center gap-4">
								<div className="h-4 w-10 animate-pulse rounded bg-gray-700" />
								<div className="h-4 w-20 animate-pulse rounded bg-gray-700" />
							</div>
							<div className="flex items-center gap-3">
								<div className="h-3 w-16 animate-pulse rounded bg-gray-700" />
								<div className="h-3 w-12 animate-pulse rounded bg-gray-700" />
							</div>
						</div>
						{/* Code block skeleton */}
						<div className="flex flex-col gap-2 p-4">
							<div className="h-3 w-3/4 animate-pulse rounded bg-gray-700" />
							<div className="h-3 w-1/2 animate-pulse rounded bg-gray-700" />
							<div className="h-3 w-2/3 animate-pulse rounded bg-gray-700" />
							<div className="h-3 w-2/5 animate-pulse rounded bg-gray-700" />
						</div>
					</div>
				))}
			</div>
		</div>
	);
}
