"use client";

import { ScrollArea, Select } from "@base-ui/react";
import { ChevronDown } from "lucide-react";
import { type KeyboardEventHandler, useCallback, useEffect, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { detectLanguage, getLanguageLabel, SUPPORTED_LANGUAGES } from "@/lib/detect-language";
import { highlight } from "@/lib/shiki-singleton";

// ─── keyboard helpers (baseado no ray.so) ────────────────────────────────────

function getLineAt(textarea: HTMLTextAreaElement): string {
	const before = textarea.value.slice(0, textarea.selectionStart);
	const lineStart = before.lastIndexOf("\n") + 1;
	return textarea.value.slice(lineStart).split("\n")[0] ?? "";
}

function handleTab(textarea: HTMLTextAreaElement, shift: boolean) {
	const { value, selectionStart: start, selectionEnd: end } = textarea;
	const before = value.slice(0, start);

	if (start === end) {
		if (shift) {
			const lineStart = before.lastIndexOf("\n") + 1;
			textarea.setSelectionRange(lineStart, end);
			const line = value.slice(lineStart, end);
			document.execCommand("insertText", false, line.replace(/^ {1,2}/, ""));
		} else {
			document.execCommand("insertText", false, "  ");
		}
	} else {
		const lineStart = value.slice(0, start).lastIndexOf("\n") + 1;
		textarea.setSelectionRange(lineStart, end);
		const selected = value.slice(lineStart, end);
		if (shift) {
			document.execCommand(
				"insertText",
				false,
				selected
					.split("\n")
					.map((l) => l.replace(/^ {1,2}/, ""))
					.join("\n")
			);
		} else {
			document.execCommand(
				"insertText",
				false,
				selected
					.split("\n")
					.map((l) => `  ${l}`)
					.join("\n")
			);
		}
	}
}

function handleEnter(textarea: HTMLTextAreaElement) {
	const line = getLineAt(textarea);
	const indentMatch = line.match(/^(\s+)/);
	let indent = indentMatch ? indentMatch[1] : "";
	if (/([{([:<>])\s*$/.test(line)) indent += "  ";
	document.execCommand("insertText", false, `\n${indent}`);
}

function handleBraceClose(textarea: HTMLTextAreaElement) {
	const line = getLineAt(textarea);
	if (/^\s{2,}$/.test(line)) {
		const { selectionStart } = textarea;
		textarea.setSelectionRange(selectionStart - 2, selectionStart);
	}
	document.execCommand("insertText", false, "}");
}

// ─── Language Selector ────────────────────────────────────────────────────────

type LangSelectorProps = {
	value: string;
	isAuto: boolean;
	isLoading: boolean;
	onChange: (lang: string) => void;
	onResetToAuto: () => void;
};

function LanguageSelector({
	value,
	isAuto,
	isLoading,
	onChange,
	onResetToAuto,
}: LangSelectorProps) {
	const label = getLanguageLabel(value);
	const suffix = isLoading ? "⟳" : isAuto ? "auto" : "manual";

	return (
		<Select.Root
			value={value}
			onValueChange={(v) => {
				if (v) onChange(v);
			}}
		>
			<Select.Trigger
				className={twMerge(
					"flex cursor-pointer items-center gap-1.5 rounded px-2 py-1",
					"font-mono text-xs text-zinc-500 transition-colors",
					"hover:bg-zinc-800 hover:text-zinc-300",
					"focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500",
					isLoading && "opacity-50"
				)}
			>
				<Select.Value>
					<span>
						{label}
						<span className="ml-1 text-zinc-600">• {suffix}</span>
					</span>
				</Select.Value>
				<Select.Icon>
					<ChevronDown className="size-3 text-zinc-600" />
				</Select.Icon>
			</Select.Trigger>

			<Select.Portal>
				<Select.Positioner sideOffset={6} align="end">
					<Select.Popup className="z-50 min-w-[160px] overflow-hidden rounded border border-border bg-bg-input py-1 shadow-lg">
						<button
							type="button"
							onClick={onResetToAuto}
							className={twMerge(
								"flex w-full cursor-pointer items-center gap-2 px-3 py-1.5",
								"font-mono text-xs text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300",
								isAuto && "text-emerald-500"
							)}
						>
							auto-detect
						</button>

						<div className="my-1 h-px bg-border" />

						{SUPPORTED_LANGUAGES.map((lang) => (
							<Select.Item
								key={lang.id}
								value={lang.id}
								className={twMerge(
									"flex cursor-pointer items-center gap-2 px-3 py-1.5",
									"font-mono text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100",
									"data-[highlighted]:bg-zinc-800 data-[highlighted]:text-zinc-100",
									"focus-visible:outline-none",
									value === lang.id && !isAuto && "text-emerald-500"
								)}
							>
								<Select.ItemText>{lang.label}</Select.ItemText>
							</Select.Item>
						))}
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	);
}

// ─── CodeEditor ───────────────────────────────────────────────────────────────

type CodeEditorProps = {
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	className?: string;
};

export function CodeEditor({ value, onChange, placeholder, className }: CodeEditorProps) {
	const [highlightedHtml, setHighlightedHtml] = useState("");
	const [detectedLang, setDetectedLang] = useState("javascript");
	const [manualLang, setManualLang] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const highlightRef = useRef<HTMLDivElement>(null);
	const lineNumbersRef = useRef<HTMLDivElement>(null);
	const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const activeLang = manualLang ?? detectedLang;

	// Sync highlight layer + line numbers scroll with textarea
	const syncScroll = useCallback(() => {
		const ta = textareaRef.current;
		if (!ta) return;
		if (highlightRef.current) {
			highlightRef.current.scrollTop = ta.scrollTop;
			highlightRef.current.scrollLeft = ta.scrollLeft;
		}
		if (lineNumbersRef.current) {
			lineNumbersRef.current.scrollTop = ta.scrollTop;
		}
	}, []);

	const runHighlight = useCallback(async (code: string, lang: string) => {
		if (!code.trim()) {
			setHighlightedHtml("");
			return;
		}
		setIsLoading(true);
		const html = await highlight(code, lang);
		setHighlightedHtml(html);
		setIsLoading(false);
	}, []);

	// Debounce: 0ms no primeiro highlight, 300ms para edições subsequentes
	useEffect(() => {
		const lang = manualLang ?? detectLanguage(value);
		if (!manualLang) setDetectedLang(lang);

		if (debounceRef.current) clearTimeout(debounceRef.current);
		const delay = highlightedHtml ? 300 : 0;
		debounceRef.current = setTimeout(() => {
			runHighlight(value, lang);
		}, delay);

		return () => {
			if (debounceRef.current) clearTimeout(debounceRef.current);
		};
	}, [value, manualLang, runHighlight, highlightedHtml]);

	// Re-highlight imediatamente ao trocar a linguagem manualmente
	useEffect(() => {
		if (manualLang) runHighlight(value, manualLang);
	}, [manualLang, value, runHighlight]);

	const handleKeyDown = useCallback<KeyboardEventHandler<HTMLTextAreaElement>>((e) => {
		const textarea = textareaRef.current;
		if (!textarea) return;

		switch (e.key) {
			case "Tab":
				e.preventDefault();
				handleTab(textarea, e.shiftKey);
				break;
			case "Enter":
				e.preventDefault();
				handleEnter(textarea);
				break;
			case "}":
				e.preventDefault();
				handleBraceClose(textarea);
				break;
			case "Escape":
				textarea.blur();
				break;
		}
	}, []);

	const lineCount = value === "" ? 1 : value.split("\n").length;
	const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1);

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
				<span className="flex-1" />
				<LanguageSelector
					value={activeLang}
					isAuto={manualLang === null}
					isLoading={isLoading}
					onChange={(lang) => setManualLang(lang)}
					onResetToAuto={() => setManualLang(null)}
				/>
			</div>

			{/* Editor body */}
			<div className="flex min-h-0 flex-1">
				{/* Line numbers — scroll sincronizado via syncScroll */}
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

				{/* ScrollArea wraps the overlay editor area */}
				<ScrollArea.Root className="relative flex-1 overflow-hidden">
					<ScrollArea.Viewport className="size-full">
						{/* Conteúdo precisa de tamanho mínimo para o scroll funcionar */}
						<div className="relative min-h-full">
							{/* Highlight layer — behind */}
							<div
								ref={highlightRef}
								aria-hidden
								className={twMerge(
									"pointer-events-none absolute inset-0 p-4",
									"font-mono text-xs leading-6",
									"select-none whitespace-pre",
									"[&>pre]:m-0 [&>pre]:bg-transparent! [&>pre]:p-0 [&>pre]:font-[inherit] [&>pre]:text-[inherit] [&>pre]:leading-[inherit]",
									"[&>pre>code]:font-[inherit] [&>pre>code]:text-[inherit] [&>pre>code]:leading-[inherit]"
								)}
								// biome-ignore lint/security/noDangerouslySetInnerHtml: shiki output is trusted
								dangerouslySetInnerHTML={{ __html: highlightedHtml }}
							/>

							{/* Textarea layer — on top, transparent text */}
							<textarea
								ref={textareaRef}
								value={value}
								onChange={(e) => onChange(e.target.value)}
								onKeyDown={handleKeyDown}
								onScroll={syncScroll}
								placeholder={placeholder}
								spellCheck={false}
								autoComplete="off"
								autoCapitalize="off"
								autoCorrect="off"
								data-enable-grammarly="false"
								className="absolute inset-0 w-full resize-none bg-transparent p-4 font-mono text-xs leading-6 outline-none placeholder:text-zinc-700"
								style={{
									color: highlightedHtml ? "transparent" : "var(--color-zinc-100)",
									caretColor: "var(--color-zinc-100)",
									whiteSpace: "pre",
									tabSize: 2,
								}}
							/>
						</div>
					</ScrollArea.Viewport>

					{/* Vertical scrollbar */}
					<ScrollArea.Scrollbar
						orientation="vertical"
						className="flex w-2 touch-none select-none p-px transition-opacity duration-150 hover:w-2.5 data-[hovering]:opacity-100 data-[orientation=vertical]:flex-col"
					>
						<ScrollArea.Thumb className="relative flex-1 rounded-full bg-zinc-700 hover:bg-zinc-500" />
					</ScrollArea.Scrollbar>

					{/* Horizontal scrollbar */}
					<ScrollArea.Scrollbar
						orientation="horizontal"
						className="flex h-2 touch-none select-none p-px transition-opacity duration-150 hover:h-2.5 data-[hovering]:opacity-100 data-[orientation=horizontal]:flex-row"
					>
						<ScrollArea.Thumb className="relative flex-1 rounded-full bg-zinc-700 hover:bg-zinc-500" />
					</ScrollArea.Scrollbar>

					<ScrollArea.Corner className="bg-bg-subtle" />
				</ScrollArea.Root>
			</div>
		</div>
	);
}
