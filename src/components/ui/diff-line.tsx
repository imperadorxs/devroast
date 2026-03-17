import type { ComponentProps } from "react";
import { tv, type VariantProps } from "tailwind-variants";

const diffLineVariants = tv({
	slots: {
		root: "flex gap-2 px-4 py-2 font-mono text-xs",
		prefix: "w-3 shrink-0 select-none",
		code: "",
	},
	variants: {
		type: {
			added: {
				root: "bg-emerald-950/40",
				prefix: "text-emerald-500",
				code: "text-zinc-100",
			},
			removed: {
				root: "bg-red-950/40",
				prefix: "text-red-500",
				code: "text-zinc-500",
			},
			context: {
				root: "bg-transparent",
				prefix: "text-zinc-600",
				code: "text-zinc-500",
			},
		},
	},
	defaultVariants: {
		type: "context",
	},
});

type DiffLineType = NonNullable<VariantProps<typeof diffLineVariants>["type"]>;

type DiffLineRootProps = ComponentProps<"div"> & { type?: DiffLineType };

function DiffLineRoot({ type, className, ...props }: DiffLineRootProps) {
	const { root } = diffLineVariants({ type });
	return <div {...props} className={root({ className })} />;
}

type DiffLinePrefixProps = ComponentProps<"span"> & { type?: DiffLineType };

const prefixChar: Record<DiffLineType, string> = {
	added: "+",
	removed: "-",
	context: " ",
};

function DiffLinePrefix({ type = "context", className, ...props }: DiffLinePrefixProps) {
	const { prefix } = diffLineVariants({ type });
	return (
		<span {...props} className={prefix({ className })}>
			{props.children ?? prefixChar[type]}
		</span>
	);
}

type DiffLineCodeProps = ComponentProps<"span"> & { type?: DiffLineType };

function DiffLineCode({ type, className, ...props }: DiffLineCodeProps) {
	const { code } = diffLineVariants({ type });
	return <span {...props} className={code({ className })} />;
}

export const DiffLine = {
	Root: DiffLineRoot,
	Prefix: DiffLinePrefix,
	Code: DiffLineCode,
};
