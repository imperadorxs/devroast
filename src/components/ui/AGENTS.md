# UI Components — Creation patterns

This file documents the mandatory patterns for creating components inside `src/components/ui`. Every new component must follow these patterns.

---

## AGENTS.md file naming convention

- Every agent instruction file must be named **`AGENTS.md`** (uppercase).
- This applies to any folder in the project: `src/`, `src/components/`, `src/components/ui/`, etc.
- Never create `agents.md`, `Agents.md`, or any other lowercase variation.

---

## General rules

- **Never use `default export`.** Always use named exports.
- **Never import `twMerge` directly.** `tailwind-variants` already does the merge internally — pass `className` as a property of the `tv()` call.
- **Always extend the native HTML element props** via `ComponentProps<"element">`.
- **Always use `tailwind-variants` (`tv`)** to define style variants.

---

## Component structure

```tsx
import type { ComponentProps } from "react";
import { tv, type VariantProps } from "tailwind-variants";

// 1. Define the recipe with tv()
const component = tv({
  base: [
    // base classes that always apply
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

// 2. Derive the type by combining ComponentProps with VariantProps
type ComponentProps = ComponentProps<"element"> & VariantProps<typeof component>;

// 3. Destructure variant, size and className — spread the rest
export function Component({ variant, size, className, ...props }: ComponentProps) {
  // 4. Pass className inside the tv() call — do not use twMerge
  return <element {...props} className={component({ variant, size, className })} />;
}
```

---

## Why not use `twMerge` explicitly

`tailwind-variants` already integrates `tailwind-merge` internally. When you pass `className` directly in the recipe call — `tv({ variant, size, className })` — it ensures Tailwind class conflicts are resolved correctly without needing an extra call to `twMerge`.

Using `twMerge(tv(...), className)` is redundant and should be avoided.

---

## Naming conventions

| Item | Convention |
|---|---|
| File | `kebab-case.tsx` (e.g. `button.tsx`, `icon-button.tsx`) |
| `tv()` recipe | `camelCase` matching the lowercase component name (e.g. `button`, `iconButton`) |
| Props type | `PascalCase` + `Props` suffix (e.g. `ButtonProps`) |
| Exported component | `PascalCase` (e.g. `Button`) |

---

## Reference example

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
