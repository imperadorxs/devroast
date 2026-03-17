# Spec — Code Editor com Syntax Highlight

## Contexto

O input de código da homepage precisa sair de um `<textarea>` simples para um editor com syntax highlight em tempo real, semelhante ao [ray.so](https://ray.so). O usuário cola ou digita código e vê as cores imediatamente, sem precisar submeter.

---

## Pesquisa de abordagens

### Como o ray.so faz

O ray.so usa a técnica clássica de **textarea transparente sobreposta a HTML destacado**:

1. Um `<textarea>` invisível (ou com texto transparente) recebe o input do usuário
2. Um `<div>` atrás renderiza o mesmo texto com syntax highlight via **Shiki**
3. O Shiki é inicializado no cliente via `createHighlighter()` (singleton async), com lazy loading por linguagem
4. A detecção automática de linguagem **não é feita pelo Shiki** — o ray.so usa um seletor manual

**Stack do ray.so:** Shiki + `createHighlighter` (client-side) + Jotai (state) + seletor manual de linguagem

### Opção A — Abordagem do ray.so (Shiki client-side)

**Como funciona:** `<textarea>` transparente + `<div>` com HTML do Shiki embaixo, alinhados pixel a pixel via CSS.

**Prós:**
- Já usamos Shiki no projeto (server-side para o `CodeBlock`)
- Tema `vesper` já configurado — consistência visual total
- 332 linguagens disponíveis com lazy loading por demanda
- Output HTML perfeito, idêntico ao `CodeBlock` estático

**Contras:**
- Shiki foi projetado para server-side; no cliente requer `createHighlighter()` async (singleton)
- Alinhamento `<textarea>` + `<div>` exige CSS muito preciso (font, line-height, padding idênticos)
- Sem autodetect nativo — precisa de biblioteca externa

**Bundle impact:** Shiki core (~300kb) + linguagens on-demand (lazy)

---

### Opção B — CodeMirror 6

**Como funciona:** Editor completo com DOM próprio. Não usa `<textarea>`.

**Prós:**
- Autodetect via `@codemirror/language-data`
- Edição avançada: bracket matching, auto-indent, undo/redo nativo
- Altamente customizável via extensões
- Acessível por padrão

**Contras:**
- Bundle pesado (~500kb+ com extensões)
- Tema customizado requer trabalho extra para bater com o `vesper` do Shiki
- Inconsistência visual entre o editor (CodeMirror) e o resultado (Shiki)
- API complexa orientada a extensões

---

### Opção C — highlight.js com autodetect

**Como funciona:** Mesmo padrão de overlay, mas usando `highlight.js` para highlight e `highlightAuto()` para detecção.

**Prós:**
- `highlightAuto()` nativo, sem biblioteca extra
- Bundle menor que CodeMirror

**Contras:**
- Qualidade de highlight inferior ao Shiki (especialmente para TypeScript/JSX/TSX)
- Inconsistência com o `CodeBlock` já implementado (que usa Shiki/vesper)
- Dois sistemas de highlight no projeto

---

## Autodetect de linguagem

O Shiki **não possui autodetect**. As opções para detectar automaticamente a linguagem são:

### `highlight.js` — `highlightAuto()`
- Executa heurísticas em ~30 linguagens comuns
- Rápido, funciona bem para JS/TS/Python/SQL/Bash
- Já amplamente usado em produção
- Pode ser importado **apenas para detecção** (`highlight.js/lib/core`) sem o CSS

### `@vscode/vscode-languagedetection`
- Modelo de ML treinado nos dados do VS Code
- Alta precisão (~99.9% para 90 linguagens)
- Baseado em WASM (~4mb) — pesado demais para este caso

### Heurísticas manuais (custom)
- Detectar por padrões: `SELECT` → sql, `def `+`:` → python, `fn `+`{` → rust, `<html` → html, etc.
- Muito leve, zero dependências
- Precisão razoável para as linguagens mais comuns (top 10-15)
- O ray.so **não faz autodetect** — deixa o usuário selecionar

---

## Recomendação

**Usar a Opção A (Shiki client-side)** pelo seguinte raciocínio:

1. Shiki já é dependência do projeto e o tema `vesper` já está configurado
2. A experiência visual será idêntica entre o editor (input) e o resultado (CodeBlock)
3. O padrão textarea-overlay é simples de implementar e mantém o controle total sobre o estilo
4. Para autodetect, usar **heurísticas manuais** cobrindo as 15 linguagens mais comuns + `highlight.js` como fallback de segurança — sem peso extra de WASM

---

## Especificação de implementação

### Arquitetura

```
src/
  components/
    code-editor.tsx          # Client component — editor principal
  lib/
    detect-language.ts       # Heurísticas de detecção de linguagem
    shiki-singleton.ts       # Singleton do highlighter client-side
```

### `shiki-singleton.ts`

Cria e cacheia o highlighter Shiki no cliente (uma única instância por sessão):

```ts
import { createHighlighter } from "shiki";

let highlighterPromise: ReturnType<typeof createHighlighter> | null = null;

export function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["vesper"],
      langs: [], // lazy load por demanda
    });
  }
  return highlighterPromise;
}
```

### `detect-language.ts`

Heurísticas simples por ordem de prioridade:

| Padrão | Linguagem |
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

Fallback final: `javascript` (a linguagem mais comum, e o Shiki lida bem com ela).

### `code-editor.tsx`

**Técnica:** Overlay — `<textarea>` transparente sobre `<div>` com highlight.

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
  language?: string;           // override manual
  onLanguageDetected?: (lang: string) => void;
  className?: string;
};
```

**Estado interno:**
- `detectedLang: string` — linguagem detectada automaticamente
- `manualLang: string | null` — override manual do usuário
- `highlightedHtml: string` — output do Shiki
- `isLoading: boolean` — enquanto carrega a linguagem no highlighter

**Comportamento:**
1. Usuário digita/cola código
2. Debounce de ~300ms após parar de digitar
3. `detectLanguage(code)` determina a linguagem automaticamente
4. Se `manualLang` estiver setado, usa ele em vez do detectado
5. `getHighlighter()` carrega a linguagem se necessário
6. `highlighter.codeToHtml(code, { lang, theme: "vesper" })` gera o HTML
7. Renderiza o HTML no `<div>` overlay

**CSS crítico para o overlay funcionar:**
- `<textarea>` e `<div>` devem ter exatamente: `font-family`, `font-size`, `line-height`, `padding`, `letter-spacing` iguais
- `<textarea>` fica com `color: transparent` e `caret-color: <cor normal>`
- `<div>` fica com `pointer-events: none` e `user-select: none`
- Ambos com `white-space: pre`, `word-break: break-all`, `overflow-wrap: break-word`

### Language selector no header

Um dropdown estilizado usando **`@base-ui/react` Select** (consistente com o Toggle já implementado), exibindo:
- A linguagem detectada automaticamente (ex: `javascript • auto`)
- Opção de override manual com as ~20 linguagens mais comuns
- Quando o usuário seleciona manualmente, o badge muda para `typescript • manual`
- Quando está carregando a gramática: badge com opacidade reduzida + spinner sutil

**Linguagens suportadas no seletor (top 20):**
`javascript`, `typescript`, `tsx`, `jsx`, `python`, `rust`, `go`, `java`, `cpp`, `php`, `sql`, `html`, `css`, `bash`, `json`, `yaml`, `markdown`, `ruby`, `swift`, `kotlin`

---

## Decisões tomadas

| Questão | Decisão |
|---|---|
| Language selector UI | Dropdown estilizado com `@base-ui/react` Select |
| Comportamento de edição | Inteligente: Tab indenta, Enter preserva recuo |
| Loading state | Badge com opacidade reduzida enquanto carrega |

---

## To-dos de implementação

- [ ] Criar `src/lib/shiki-singleton.ts` — singleton do highlighter client-side
- [ ] Criar `src/lib/detect-language.ts` — heurísticas de detecção + mapa de linguagens
- [ ] Criar `src/components/code-editor.tsx` — client component com overlay textarea+div
- [ ] Implementar Tab/Enter/bracket inteligentes (baseado no ray.so)
- [ ] Implementar debounce de 300ms no highlight
- [ ] Criar language selector com `@base-ui/react` Select no header do editor
- [ ] Implementar loading state sutil no badge de linguagem
- [ ] Substituir `<CodeInput>` na homepage pelo `<CodeEditor>`
- [ ] Garantir alinhamento pixel-perfect entre textarea e div de highlight
- [ ] Testar com paste de código real: JS, TS, Python, SQL, Rust, Go, Bash, JSON

---

## Referências

- [ray.so — Editor.tsx](https://github.com/raycast/ray-so/blob/main/app/(navigation)/(code)/components/Editor.tsx)
- [ray.so — HighlightedCode.tsx](https://github.com/raycast/ray-so/blob/main/app/(navigation)/(code)/components/HighlightedCode.tsx)
- [ray.so — languages.ts](https://github.com/raycast/ray-so/blob/main/app/(navigation)/(code)/util/languages.ts)
- [Shiki docs](https://shiki.style)
- [CodeMirror 6](https://codemirror.net)
