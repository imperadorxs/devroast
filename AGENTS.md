# DevRoast — Instruções para Agentes

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Biome

## Estrutura

```
src/
  app/               # Rotas Next.js (App Router)
  components/
    ui/              # Componentes genéricos e reutilizáveis
    *.tsx            # Componentes específicos do app (Navbar, CodeBlock, CodeInput)
```

## Padrões globais

- **Nunca usar `default export`** — sempre named exports
- **Sem valores de cor arbitrários** — usar classes Tailwind ou variáveis definidas no `@theme` do `globals.css`
- **Sem interpolação de string para classes** — usar `twMerge` para concatenação com `className` externo; usar `tv()` para variantes em componentes UI
- **Componentes UI** seguem o padrão do `src/components/ui/AGENTS.md`
- **Composição** — componentes com partes distintas usam o padrão `Component.Root / Component.Part` ao invés de props como `title`, `description`
- **`twMerge`** — usado em componentes fora de `ui/` ou quando o `className` vem de primitivos externos (ex: base-ui). Nunca usar junto com `tv()` para o mesmo elemento
- **Fontes** — `font-mono` (JetBrains Mono) para código e UI, `font-sans` (sistema) para texto corrido
- **Cores customizadas** definidas em `src/app/globals.css`: `bg-page`, `bg-input`, `bg-subtle`, `border`, `text-on-accent`, `code-comment`

## Linting

```bash
npm run check    # lint + format (biome)
npm run build    # type-check + build
```

Sempre rodar `npm run check` e `npm run build` após alterações.
