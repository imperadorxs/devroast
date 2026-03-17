"use client";

import { useCallback, useRef } from "react";
import { twMerge } from "tailwind-merge";

type CodeInputProps = {
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	className?: string;
};

export function CodeInput({ value, onChange, placeholder, className }: CodeInputProps) {
	const lineCount = value === "" ? 1 : value.split("\n").length;
	const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1);

	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const lineNumbersRef = useRef<HTMLDivElement>(null);

	const syncScroll = useCallback(() => {
		if (textareaRef.current && lineNumbersRef.current) {
			lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
		}
	}, []);

	return (
		<div
			className={twMerge(
				"flex flex-col overflow-hidden rounded border border-border bg-bg-input",
				className
			)}
		>
			{/* Window header */}
			<div className="flex h-10 shrink-0 items-center gap-2 border-b border-border px-4">
				<span className="size-3 rounded-full bg-red-500" />
				<span className="size-3 rounded-full bg-amber-500" />
				<span className="size-3 rounded-full bg-emerald-500" />
			</div>

			{/* Editor body */}
			<div className="flex min-h-0 flex-1">
				{/* Line numbers */}
				<div
					ref={lineNumbersRef}
					className="w-12 shrink-0 select-none overflow-hidden border-r border-border bg-bg-subtle py-4 text-right"
					aria-hidden
				>
					{lineNumbers.map((n) => (
						<div key={n} className="px-3 font-mono text-xs leading-6 text-zinc-600">
							{n}
						</div>
					))}
				</div>

				{/* Textarea */}
				<textarea
					ref={textareaRef}
					value={value}
					onChange={(e) => onChange(e.target.value)}
					onScroll={syncScroll}
					placeholder={placeholder}
					spellCheck={false}
					autoCapitalize="off"
					autoCorrect="off"
					className="w-full flex-1 resize-none bg-transparent p-4 font-mono text-xs leading-6 text-zinc-100 outline-none placeholder:text-zinc-700"
				/>
			</div>
		</div>
	);
}
