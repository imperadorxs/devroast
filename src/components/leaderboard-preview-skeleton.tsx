export function LeaderboardPreviewSkeleton() {
	return (
		<div className="flex flex-col gap-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-2">
					<span className="font-mono text-sm font-bold text-emerald-500">{"//"}</span>
					<span className="font-mono text-sm font-bold text-zinc-50">{"shame_leaderboard"}</span>
				</div>
				<span className="font-mono text-xs text-gray-500">$ view_all &gt;&gt;</span>
			</div>

			{/* Subtitle */}
			<p className="font-mono text-xs text-gray-600">
				{"// the worst code on the internet, ranked by shame"}
			</p>

			{/* Table */}
			<div className="overflow-hidden rounded border border-border">
				{/* Table header */}
				<div className="flex h-10 items-center border-b border-border bg-bg-subtle px-5">
					<span className="w-[50px] font-mono text-xs font-medium text-gray-600">#</span>
					<span className="w-[70px] font-mono text-xs font-medium text-gray-600">score</span>
					<span className="flex-1 font-mono text-xs font-medium text-gray-600">code</span>
					<span className="w-[100px] font-mono text-xs font-medium text-gray-600">lang</span>
				</div>

				{/* Skeleton rows */}
				{[0, 1, 2].map((i) => (
					<div
						key={i}
						className={`flex items-start px-5 py-4 ${i < 2 ? "border-b border-border" : ""}`}
					>
						<span className="w-[50px]">
							<span className="inline-block h-3 w-4 animate-pulse rounded bg-gray-700" />
						</span>
						<span className="w-[70px]">
							<span className="inline-block h-3 w-8 animate-pulse rounded bg-gray-700" />
						</span>
						<div className="flex flex-1 flex-col gap-1.5">
							<span className="inline-block h-3 w-3/4 animate-pulse rounded bg-gray-700" />
							<span className="inline-block h-3 w-1/2 animate-pulse rounded bg-gray-700" />
						</div>
						<span className="w-[100px]">
							<span className="inline-block h-3 w-16 animate-pulse rounded bg-gray-700" />
						</span>
					</div>
				))}
			</div>

			{/* Footer */}
			<p className="py-2 text-center font-mono text-xs text-gray-600">
				<span className="inline-block h-3 w-48 animate-pulse rounded bg-gray-700 align-middle" />
			</p>
		</div>
	);
}
