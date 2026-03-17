export type Language = {
	id: string;
	label: string;
};

export const SUPPORTED_LANGUAGES: Language[] = [
	{ id: "javascript", label: "JavaScript" },
	{ id: "typescript", label: "TypeScript" },
	{ id: "tsx", label: "TSX" },
	{ id: "jsx", label: "JSX" },
	{ id: "python", label: "Python" },
	{ id: "rust", label: "Rust" },
	{ id: "go", label: "Go" },
	{ id: "java", label: "Java" },
	{ id: "cpp", label: "C++" },
	{ id: "php", label: "PHP" },
	{ id: "sql", label: "SQL" },
	{ id: "html", label: "HTML" },
	{ id: "css", label: "CSS" },
	{ id: "bash", label: "Bash" },
	{ id: "json", label: "JSON" },
	{ id: "yaml", label: "YAML" },
	{ id: "markdown", label: "Markdown" },
	{ id: "ruby", label: "Ruby" },
	{ id: "swift", label: "Swift" },
	{ id: "kotlin", label: "Kotlin" },
];

type Rule = {
	lang: string;
	test: (code: string) => boolean;
};

const rules: Rule[] = [
	// JSON — deve vir antes de JS/TS para não confundir objetos
	{
		lang: "json",
		test: (c) => /^\s*[[{]/.test(c) && /^\s*[{[][\s\S]*"[^"]+"\s*:/.test(c),
	},

	// SQL
	{
		lang: "sql",
		test: (c) =>
			/\b(SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE|DROP\s+TABLE|ALTER\s+TABLE|WHERE|FROM\s+\w)\b/i.test(
				c
			),
	},

	// HTML
	{
		lang: "html",
		test: (c) => /<!DOCTYPE\s+html|<html[\s>]|<\/html>|<head[\s>]|<body[\s>]/i.test(c),
	},

	// TSX — React com TypeScript (antes de TS puro)
	{
		lang: "tsx",
		test: (c) =>
			/(import\s+React|from\s+['"]react['"])\s/.test(c) &&
			(/<[A-Z][a-zA-Z]*[\s/>]/.test(c) || /:\s*(string|number|boolean|React\.)/.test(c)),
	},

	// JSX — React com JS
	{
		lang: "jsx",
		test: (c) =>
			/(import\s+React|from\s+['"]react['"])\s/.test(c) && /<[A-Z][a-zA-Z]*[\s/>]/.test(c),
	},

	// TypeScript
	{
		lang: "typescript",
		test: (c) =>
			/\binterface\s+\w|type\s+\w+\s*(<[^>]*>)?\s*=|\bEnum\s+\w|\bas\s+\w|\w+:\s*(string|number|boolean|void|never|unknown|any)\b/.test(
				c
			),
	},

	// Python
	{
		lang: "python",
		test: (c) => /\bdef\s+\w+\s*\(|\belif\b|__name__\s*==|import\s+\w+\s*$|\bself\.\w/m.test(c),
	},

	// Rust
	{
		lang: "rust",
		test: (c) =>
			/\bfn\s+\w+\s*(<[^>]*>)?\s*\(|\blet\s+mut\s+|\bimpl\s+\w|\buse\s+std::|\bpub\s+(fn|struct|enum|mod)\b/.test(
				c
			),
	},

	// Go
	{
		lang: "go",
		test: (c) => /\bfunc\s+\w+\s*\(|\bpackage\s+\w+|\w+\s*:=\s*/.test(c),
	},

	// C++
	{
		lang: "cpp",
		test: (c) => /#include\s*<\w+>|int\s+main\s*\(|std::\w+|::\w+\(|cout\s*<</.test(c),
	},

	// PHP
	{
		lang: "php",
		test: (c) => /<\?php|\$_POST|\$_GET|\$_SERVER|\$_SESSION|\becho\s+/.test(c),
	},

	// Java/Kotlin (Kotlin vem depois)
	{
		lang: "java",
		test: (c) =>
			/\bpublic\s+class\s+\w|\bSystem\.out\.print|\bimport\s+java\.|\bvoid\s+main\s*\(/.test(c),
	},

	// Kotlin
	{
		lang: "kotlin",
		test: (c) =>
			/\bfun\s+\w+\s*\(|\bval\s+\w+\s*=|\bvar\s+\w+\s*:|\bdata\s+class\b|\bwhen\s*\(/.test(c),
	},

	// Swift
	{
		lang: "swift",
		test: (c) =>
			/\bfunc\s+\w+.*->|\bvar\s+\w+\s*:\s*\w|\blet\s+\w+\s*=|\bguard\s+let\b|\bif\s+let\b/.test(c),
	},

	// Bash/Shell
	{
		lang: "bash",
		test: (c) =>
			/^#!.*\/(bash|sh|zsh|fish)/m.test(c) ||
			/^\s*(echo|export|source|cd|ls|grep|awk|sed)\s+/m.test(c),
	},

	// CSS/SCSS
	{
		lang: "css",
		test: (c) => /[a-z-]+\s*:\s*[\w#"'(].*;\s*$/.test(c) && /\{[\s\S]*\}/.test(c) && !/<\w/.test(c),
	},

	// YAML
	{
		lang: "yaml",
		test: (c) => /^[a-z_][\w-]*:\s+\S/m.test(c) && !/{/.test(c),
	},

	// Markdown
	{
		lang: "markdown",
		test: (c) => /^#{1,6}\s+\w/m.test(c) || /^\*\*\w|\[.+\]\(.+\)/.test(c),
	},

	// Ruby
	{
		lang: "ruby",
		test: (c) => /\bdef\s+\w+|\bend\b.*\n|\bdo\s*\||\bputs\s+|require\s+['"]/.test(c),
	},
];

export function detectLanguage(code: string): string {
	const trimmed = code.trim();
	if (trimmed.length < 10) return "javascript";

	for (const rule of rules) {
		if (rule.test(trimmed)) {
			return rule.lang;
		}
	}

	return "javascript";
}

export function getLanguageLabel(id: string): string {
	return SUPPORTED_LANGUAGES.find((l) => l.id === id)?.label ?? id;
}
