import { twMerge } from "tailwind-merge";

type ScoreRingProps = {
	score: number;
	size?: number;
	strokeWidth?: number;
	className?: string;
};

export function ScoreRing({ score, size = 180, strokeWidth = 4, className }: ScoreRingProps) {
	const clampedScore = Math.min(10, Math.max(0, score));
	const radius = (size - strokeWidth) / 2;
	const circumference = 2 * Math.PI * radius;
	const progress = clampedScore / 10;
	const dashArray = circumference;
	const dashOffset = circumference * (1 - progress);

	const gradientId = `score-ring-gradient-${size}`;

	return (
		<div
			className={twMerge("relative inline-flex items-center justify-center", className)}
			style={{ width: size, height: size }}
		>
			<svg
				width={size}
				height={size}
				viewBox={`0 0 ${size} ${size}`}
				className="-rotate-90"
				role="img"
				aria-label={`Score: ${clampedScore} out of 10`}
			>
				<defs>
					<linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
						<stop offset="0%" stopColor="var(--color-emerald-500)" />
						<stop offset="100%" stopColor="var(--color-amber-500)" />
					</linearGradient>
				</defs>

				{/* Track */}
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="none"
					stroke="var(--color-border)"
					strokeWidth={strokeWidth}
				/>

				{/* Progress arc */}
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="none"
					stroke={`url(#${gradientId})`}
					strokeWidth={strokeWidth}
					strokeLinecap="round"
					strokeDasharray={dashArray}
					strokeDashoffset={dashOffset}
					style={{ transition: "stroke-dashoffset 0.4s ease" }}
				/>
			</svg>

			{/* Center label */}
			<div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
				<span className="font-mono text-5xl font-bold leading-none text-zinc-100">
					{clampedScore % 1 === 0 ? clampedScore : clampedScore.toFixed(1)}
				</span>
				<span className="font-mono text-base text-zinc-500">/10</span>
			</div>
		</div>
	);
}
