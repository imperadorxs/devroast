# UI Components — Padrões de criação

Este arquivo documenta os padrões obrigatórios para criação de componentes dentro de `src/components/ui`. Todo componente novo deve seguir estes padrões.

---

## Convenção de nomenclatura de arquivos AGENTS.md

- Todo arquivo de instruções para agentes deve ser nomeado **`AGENTS.md`** (letras maiúsculas).
- Isso se aplica a qualquer pasta do projeto: `src/`, `src/components/`, `src/components/ui/`, etc.
- Nunca crie `agents.md`, `Agents.md` ou qualquer outra variação com letras minúsculas.

---

## Regras gerais

- **Nunca use `default export`.** Sempre use named exports.
- **Nunca importe `twMerge` diretamente.** O `tailwind-variants` já faz o merge internamente — passe `className` como propriedade da chamada `tv()`.
- **Sempre estenda as props nativas do elemento HTML** correspondente via `ComponentProps<"elemento">`.
- **Sempre use `tailwind-variants` (`tv`)** para definir variantes de estilo.

---

## Estrutura de um componente

```tsx
import type { ComponentProps } from "react";
import { tv, type VariantProps } from "tailwind-variants";

// 1. Defina o recipe com tv()
const component = tv({
  base: [
    // classes base que se aplicam sempre
  ],
  variants: {
    variant: {
      primary: [...],
      secondary: [...],
    },
    size: {
      sm: "...",
      md: "...",
      lg: "...",
    },
  },
  defaultVariants: {
    variant: "primary",
    size: "md",
  },
});

// 2. Derive o tipo combinando ComponentProps com VariantProps
type ComponentProps = ComponentProps<"elemento"> & VariantProps<typeof component>;

// 3. Desestruture variant, size e className — passe o resto via spread
export function Component({ variant, size, className, ...props }: ComponentProps) {
  // 4. Passe className dentro da chamada tv() — não use twMerge
  return <elemento {...props} className={component({ variant, size, className })} />;
}
```

---

## Por que não usar `twMerge` explicitamente

O `tailwind-variants` já integra `tailwind-merge` internamente. Quando você passa `className` diretamente na chamada do recipe — `tv({ variant, size, className })` — ele garante que conflitos de classes Tailwind sejam resolvidos corretamente sem necessidade de uma chamada extra a `twMerge`.

Usar `twMerge(tv(...), className)` é redundante e deve ser evitado.

---

## Nomenclatura

| Item | Convenção |
|---|---|
| Arquivo | `kebab-case.tsx` (ex: `button.tsx`, `icon-button.tsx`) |
| Recipe `tv()` | `camelCase` igual ao nome do componente em minúsculo (ex: `button`, `iconButton`) |
| Tipo de props | `PascalCase` + sufixo `Props` (ex: `ButtonProps`) |
| Componente exportado | `PascalCase` (ex: `Button`) |

---

## Exemplo de referência

`src/components/ui/button.tsx`

```tsx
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
      primary: ["bg-emerald-500 text-[#0A0A0A]", "hover:bg-emerald-400", "active:bg-emerald-600"],
      secondary: ["bg-zinc-800 text-zinc-100", "hover:bg-zinc-700", "active:bg-zinc-900"],
      outline: ["border border-emerald-500 bg-transparent text-emerald-500", "hover:bg-emerald-500/10"],
      ghost: ["bg-transparent text-zinc-300", "hover:bg-zinc-800 hover:text-zinc-100"],
      danger: ["bg-red-600 text-white", "hover:bg-red-500", "active:bg-red-700"],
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
```
