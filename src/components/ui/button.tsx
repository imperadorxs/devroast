import type { ComponentProps } from "react";
import { tv, type VariantProps } from "tailwind-variants";

const button = tv({
	base: [
		"inline-flex items-center justify-center gap-2",
		"font-mono text-[13px] font-medium",
		"transition-colors duration-150",
		"cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
		"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
	],
	variants: {
		variant: {
			primary: [
				"bg-emerald-500 text-text-on-accent",
				"hover:bg-emerald-400",
				"active:bg-emerald-600",
				"focus-visible:ring-emerald-500",
			],
			secondary: [
				"bg-zinc-800 text-zinc-100",
				"hover:bg-zinc-700",
				"active:bg-zinc-900",
				"focus-visible:ring-zinc-500",
			],
			outline: [
				"border border-emerald-500 bg-transparent text-emerald-500",
				"hover:bg-emerald-500/10",
				"active:bg-emerald-500/20",
				"focus-visible:ring-emerald-500",
			],
			ghost: [
				"bg-transparent text-zinc-300",
				"hover:bg-zinc-800 hover:text-zinc-100",
				"active:bg-zinc-900",
				"focus-visible:ring-zinc-500",
			],
			danger: [
				"bg-red-600 text-white",
				"hover:bg-red-500",
				"active:bg-red-700",
				"focus-visible:ring-red-500",
			],
		},
		size: {
			sm: "px-3 py-1.5 text-xs rounded",
			md: "px-6 py-2.5 rounded",
			lg: "px-8 py-3 text-sm rounded-md",
		},
	},
	defaultVariants: {
		variant: "primary",
		size: "md",
	},
});

type ButtonProps = ComponentProps<"button"> & VariantProps<typeof button>;

export function Button({ variant, size, className, ...props }: ButtonProps) {
	return <button {...props} className={button({ variant, size, className })} />;
}
