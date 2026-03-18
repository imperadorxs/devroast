"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";

type StatsDisplayProps = {
	total: number;
	avgScore: number;
};

export function StatsDisplay({ total, avgScore }: StatsDisplayProps) {
	const [displayTotal, setDisplayTotal] = useState(0);
	const [displayAvg, setDisplayAvg] = useState(0);

	useEffect(() => {
		setDisplayTotal(total);
		setDisplayAvg(avgScore);
	}, [total, avgScore]);

	return (
		<p className="text-center font-mono text-xs text-gray-400">
			<NumberFlow value={displayTotal} format={{ useGrouping: true }} />
			{" codes roasted"}
			&nbsp;&nbsp;·&nbsp;&nbsp;
			{"avg score: "}
			<NumberFlow
				value={displayAvg}
				format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
			/>
			{"/10"}
		</p>
	);
}
