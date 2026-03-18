import { cacheLife } from "next/cache";
import type { ComponentProps } from "react";
import { codeToHtml } from "shiki";
import { twMerge } from "tailwind-merge";

function CodeBlockRoot({ className, ...props }: ComponentProps<"div">) {
	return (
		<div
			{...props}
			className={twMerge(
				"overflow-hidden rounded border border-border bg-bg-input font-mono text-xs",
				className
			)}
		/>
	);
}

function CodeBlockHeader({ className, children, ...props }: ComponentProps<"div">) {
	return (
		<div
			{...props}
			className={twMerge(
				"flex h-10 shrink-0 items-center gap-2 border-b border-border px-4",
				className
			)}
		>
			<span className="size-2.5 rounded-full bg-red-500" />
			<span className="size-2.5 rounded-full bg-amber-500" />
			<span className="size-2.5 rounded-full bg-emerald-500" />
			<span className="flex-1" />
			{children}
		</div>
	);
}

function CodeBlockFilename({ className, ...props }: ComponentProps<"span">) {
	return <span {...props} className={twMerge("text-xs text-zinc-400", className)} />;
}

async function CodeBlockContent({
	code,
	lang,
	className,
}: {
	code: string;
	lang: string;
	className?: string;
}) {
	"use cache";
	cacheLife("max");

	const html = await codeToHtml(code, { lang, theme: "vesper" });

	return (
		<div
			className={twMerge("[&>pre]:overflow-x-auto [&>pre]:p-4 [&>pre]:leading-6", className)}
			// biome-ignore lint/security/noDangerouslySetInnerHtml: shiki output is trusted static HTML
			dangerouslySetInnerHTML={{ __html: html }}
		/>
	);
}

export const CodeBlock = {
	Root: CodeBlockRoot,
	Header: CodeBlockHeader,
	Filename: CodeBlockFilename,
	Content: CodeBlockContent,
};
