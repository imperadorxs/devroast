# Spec — Code Editor with Syntax Highlighting

## Context

The homepage code input needs to move from a plain `<textarea>` to an editor with real-time syntax highlighting, similar to [ray.so](https://ray.so). The user pastes or types code and sees colors immediately, without submitting.

---

## Approach research

### How ray.so does it

ray.so uses the classic **transparent textarea overlaid on highlighted HTML** technique:

1. An invisible `<textarea>` (or with transparent text) receives user input
2. A `<div>` behind it renders the same text with syntax highlighting via **Shiki**
3. Shiki is initialized on the client via `createHighlighter()` (async singleton), with lazy loading per language
4. Automatic language detection **is not done by Shiki** — ray.so uses a manual selector

**ray.so stack:** Shiki + `createHighlighter` (client-side) + Jotai (state) + manual language selector

### Option A — ray.so approach (Shiki client-side)

**How it works:** transparent `<textarea>` + `<div>` with Shiki HTML underneath, aligned pixel-perfectly via CSS.

**Pros:**
- We already use Shiki in the project (server-side for `CodeBlock`)
- `vesper` theme already configured — total visual consistency
- 332 languages available with lazy loading on demand
- Perfect HTML output, identical to the static `CodeBlock`

**Cons:**
- Shiki was designed for server-side; on the client it requires async `createHighlighter()` (singleton)
- `<textarea>` + `<div>` alignment requires very precise CSS (identical font, line-height, padding)
- No native autodetect — requires an external library

**Bundle impact:** Shiki core (~300kb) + languages on-demand (lazy)

---

### Option B — CodeMirror 6

**How it works:** Full editor with its own DOM. Does not use `<textarea>`.

**Pros:**
- Autodetect via `@codemirror/language-data`
- Advanced editing: bracket matching, auto-indent, native undo/redo
- Highly customizable via extensions
- Accessible by default

**Cons:**
- Heavy bundle (~500kb+ with extensions)
- Custom theme requires extra work to match Shiki's `vesper`
- Visual inconsistency between the editor (CodeMirror) and the result (Shiki)
- Complex extension-oriented API

---

### Option C — highlight.js with autodetect

**How it works:** Same overlay pattern, but using `highlight.js` for highlighting and `highlightAuto()` for detection.

**Pros:**
- Native `highlightAuto()`, no extra library
- Smaller bundle than CodeMirror

**Cons:**
- Inferior highlight quality compared to Shiki (especially for TypeScript/JSX/TSX)
- Inconsistency with the already-implemented `CodeBlock` (which uses Shiki/vesper)
- Two highlighting systems in the project

---

## Language autodetection

Shiki **does not have autodetect**. Options to detect language automatically:

### `highlight.js` — `highlightAuto()`
- Runs heuristics on ~30 common languages
- Fast, works well for JS/TS/Python/SQL/Bash
- Already widely used in production
- Can be imported **only for detection** (`highlight.js/lib/core`) without the CSS

### `@vscode/vscode-languagedetection`
- ML model trained on VS Code data
- High accuracy (~99.9% for 90 languages)
- WASM-based (~4mb) — too heavy for this use case

### Manual heuristics (custom)
- Detect by patterns: `SELECT` → sql, `def `+`:` → python, `fn `+`{` → rust, `<html` → html, etc.
- Very lightweight, zero dependencies
- Reasonable accuracy for the most common languages (top 10-15)
- ray.so **does not autodetect** — it lets the user select

---

## Recommendation

**Use Option A (Shiki client-side)** for the following reasons:

1. Shiki is already a project dependency and the `vesper` theme is already configured
2. The visual experience will be identical between the editor (input) and the result (CodeBlock)
3. The textarea-overlay pattern is simple to implement and keeps full control over styling
4. For autodetect, use **manual heuristics** covering the 15 most common languages + `highlight.js` as a safety fallback — no WASM overhead

---

## Implementation specification

### Architecture

```
src/
  components/
    code-editor.tsx          # Client component — main editor
  lib/
    detect-language.ts       # Language detection heuristics
    shiki-singleton.ts       # Client-side highlighter singleton
```

### `shiki-singleton.ts`

Creates and caches the Shiki highlighter on the client (one instance per session):

```ts
import { createHighlighter } from "shiki";

let highlighterPromise: ReturnType<typeof createHighlighter> | null = null;

export function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["vesper"],
      langs: [], // lazy load on demand
    });
  }
  return highlighterPromise;
}
```

### `detect-language.ts`

Simple heuristics in priority order:

| Pattern | Language |
|---|---|
| `SELECT`, `INSERT`, `CREATE TABLE`, `WHERE` | `sql` |
| `<html`, `<!DOCTYPE`, `<div`, `<head` | `html` |
| `import React`, `jsx`, `.tsx`, `<Component` | `tsx` |
| `interface `, `type `, `: string`, `: number` | `typescript` |
| `def `, `import `, `elif `, `__name__` | `python` |
| `fn `, `let mut`, `impl `, `use std` | `rust` |
| `func `, `package main`, `:= ` | `go` |
| `#include`, `int main`, `std::`, `->` | `cpp` |
| `<?php`, `->`, `$_POST`, `$_GET` | `php` |
| `class `, `void `, `public static` | `java` |
| `@Component`, `@Injectable` | `typescript` |
| `#!/bin/bash`, `#!/usr/bin/env`, `echo ` | `bash` |
| `{`, `}`, `"key":` (JSON structure) | `json` |
| Fallback | `javascript` |

Final fallback: `javascript` (the most common language, and Shiki handles it well).

### `code-editor.tsx`

**Technique:** Overlay — transparent `<textarea>` over `<div>` with highlighting.

```
┌──────────────────────────────────┐
│ Window Header (dots + lang badge)│
├────────────┬─────────────────────┤
│ Line Nums  │  ← div (highlighted)│
│            │  ← textarea (on top)│
└────────────┴─────────────────────┘
```

**Props:**
```ts
type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
  language?: string;           // manual override
  onLanguageDetected?: (lang: string) => void;
  className?: string;
};
```

**Internal state:**
- `detectedLang: string` — automatically detected language
- `manualLang: string | null` — manual user override
- `highlightedHtml: string` — Shiki output
- `isLoading: boolean` — while loading the language in the highlighter

**Behavior:**
1. User types/pastes code
2. ~300ms debounce after stopping
3. `detectLanguage(code)` determines the language automatically
4. If `manualLang` is set, use it instead of the detected one
5. `getHighlighter()` loads the language if necessary
6. `highlighter.codeToHtml(code, { lang, theme: "vesper" })` generates the HTML
7. Renders the HTML in the overlay `<div>`

**Critical CSS for the overlay to work:**
- `<textarea>` and `<div>` must have identical: `font-family`, `font-size`, `line-height`, `padding`, `letter-spacing`
- `<textarea>` has `color: transparent` and `caret-color: <normal color>`
- `<div>` has `pointer-events: none` and `user-select: none`
- Both with `white-space: pre`, `word-break: break-all`, `overflow-wrap: break-word`

### Language selector in the header

A styled dropdown using **`@base-ui/react` Select** (consistent with the already-implemented Toggle), showing:
- The automatically detected language (e.g. `javascript • auto`)
- Manual override option with the ~20 most common languages
- When the user selects manually, the badge changes to `typescript • manual`
- While loading the grammar: badge with reduced opacity + subtle spinner

**Supported languages in the selector (top 20):**
`javascript`, `typescript`, `tsx`, `jsx`, `python`, `rust`, `go`, `java`, `cpp`, `php`, `sql`, `html`, `css`, `bash`, `json`, `yaml`, `markdown`, `ruby`, `swift`, `kotlin`

---

## Decisions made

| Question | Decision |
|---|---|
| Language selector UI | Styled dropdown with `@base-ui/react` Select |
| Editing behavior | Smart: Tab indents, Enter preserves indentation |
| Loading state | Badge with reduced opacity while loading |

---

## Implementation to-dos

- [ ] Create `src/lib/shiki-singleton.ts` — client-side highlighter singleton
- [ ] Create `src/lib/detect-language.ts` — detection heuristics + language map
- [ ] Create `src/components/code-editor.tsx` — client component with textarea+div overlay
- [ ] Implement smart Tab/Enter/bracket handling (based on ray.so)
- [ ] Implement 300ms debounce on highlight
- [ ] Create language selector with `@base-ui/react` Select in the editor header
- [ ] Implement subtle loading state on the language badge
- [ ] Replace `<CodeInput>` on the homepage with `<CodeEditor>`
- [ ] Ensure pixel-perfect alignment between textarea and highlight div
- [ ] Test with real code paste: JS, TS, Python, SQL, Rust, Go, Bash, JSON

---

## References

- [ray.so — Editor.tsx](https://github.com/raycast/ray-so/blob/main/app/(navigation)/(code)/components/Editor.tsx)
- [ray.so — HighlightedCode.tsx](https://github.com/raycast/ray-so/blob/main/app/(navigation)/(code)/components/HighlightedCode.tsx)
- [ray.so — languages.ts](https://github.com/raycast/ray-so/blob/main/app/(navigation)/(code)/util/languages.ts)
- [Shiki docs](https://shiki.style)
- [CodeMirror 6](https://codemirror.net)
