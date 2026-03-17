import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

const analysisCardRoot = tv({
	base: "flex flex-col gap-3 rounded border border-border p-5",
});

function AnalysisCardRoot({ className, ...props }: ComponentProps<"div">) {
	return <div {...props} className={analysisCardRoot({ className })} />;
}

function AnalysisCardHeader({ className, ...props }: ComponentProps<"div">) {
	return <div {...props} className={tv({ base: "flex items-center gap-2" })({ className })} />;
}

function AnalysisCardTitle({ className, ...props }: ComponentProps<"p">) {
	return (
		<p {...props} className={tv({ base: "font-mono text-[13px] text-zinc-100" })({ className })} />
	);
}

function AnalysisCardDescription({ className, ...props }: ComponentProps<"p">) {
	return (
		<p
			{...props}
			className={tv({ base: "font-mono text-xs leading-relaxed text-zinc-500" })({ className })}
		/>
	);
}

export const AnalysisCard = {
	Root: AnalysisCardRoot,
	Header: AnalysisCardHeader,
	Title: AnalysisCardTitle,
	Description: AnalysisCardDescription,
};
