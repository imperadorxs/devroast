"use client";

import { Switch } from "@base-ui/react";
import { twMerge } from "tailwind-merge";

type ToggleProps = Omit<React.ComponentProps<typeof Switch.Root>, "className"> & {
	label?: string;
	className?: string;
};

export function Toggle({ label, id, className, ...props }: ToggleProps) {
	return (
		<div className="inline-flex items-center gap-3">
			<Switch.Root
				id={id}
				{...props}
				className={twMerge(
					"relative inline-flex h-[22px] w-10 shrink-0 cursor-pointer items-center rounded-full p-[3px]",
					"bg-zinc-800 transition-colors duration-150",
					"data-[checked]:bg-emerald-500",
					"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950",
					"disabled:cursor-not-allowed disabled:opacity-50",
					className
				)}
			>
				<Switch.Thumb
					className={twMerge(
						"size-4 rounded-full transition-all duration-150",
						"bg-zinc-500",
						"data-[checked]:translate-x-[18px] data-[checked]:bg-zinc-950"
					)}
				/>
			</Switch.Root>

			{label && (
				<label htmlFor={id} className="cursor-pointer font-mono text-xs text-zinc-500">
					{label}
				</label>
			)}
		</div>
	);
}
