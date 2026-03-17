import type { Highlighter } from "shiki";
import { createHighlighter } from "shiki";

let highlighterPromise: Promise<Highlighter> | null = null;
const loadedLanguages = new Set<string>();

export function getHighlighter(): Promise<Highlighter> {
	if (!highlighterPromise) {
		highlighterPromise = createHighlighter({
			themes: ["vesper"],
			langs: [],
		});
	}
	return highlighterPromise;
}

export async function loadLanguage(lang: string): Promise<void> {
	if (loadedLanguages.has(lang)) return;

	const highlighter = await getHighlighter();
	const already = highlighter.getLoadedLanguages();
	if (already.includes(lang)) {
		loadedLanguages.add(lang);
		return;
	}

	try {
		// Lazy import da gramática por nome — shiki exporta cada linguagem individualmente
		const langModule = await import(`shiki/langs/${lang}.mjs`);
		await highlighter.loadLanguage(langModule.default ?? langModule);
		loadedLanguages.add(lang);
	} catch {
		// Linguagem não encontrada, fallback silencioso para javascript
		if (lang !== "javascript") {
			await loadLanguage("javascript");
		}
	}
}

// Pré-carrega javascript assim que o módulo é importado — linguagem mais comum
// garante que o primeiro paste seja praticamente instantâneo
getHighlighter().then(() => loadLanguage("javascript"));

export async function highlight(code: string, lang: string): Promise<string> {
	await loadLanguage(lang);
	const highlighter = await getHighlighter();

	try {
		return highlighter.codeToHtml(code, {
			lang,
			theme: "vesper",
		});
	} catch {
		// Se a linguagem falhar mesmo após load, usa texto sem highlight
		return `<pre><code>${code.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c)}</code></pre>`;
	}
}
