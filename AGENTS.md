# DevRoast — Instruções para Agentes

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Biome · Drizzle ORM · PostgreSQL · tRPC v11 · TanStack Query v5

## Estrutura

```
src/
  app/               # Rotas Next.js (App Router)
    api/trpc/[trpc]/ # HTTP handler do tRPC
  components/
    ui/              # Componentes genéricos e reutilizáveis (ver ui/AGENTS.md)
    *.tsx            # Componentes específicos do app
  db/
    schema.ts        # Enums + tabelas Drizzle
    index.ts         # Cliente Drizzle (singleton)
    migrations/      # SQL gerado pelo drizzle-kit
    seed.ts          # Seed manual com faker-js
  trpc/
    init.ts          # initTRPC + contexto (injeta db)
    client.tsx       # TRPCReactProvider + useTRPC ("use client")
    server.tsx       # caller, trpc proxy, HydrateClient (server-only)
    query-client.ts  # makeQueryClient factory
    routers/         # Um arquivo por domínio + _app.ts raiz
  lib/               # Utilitários puros (detect-language, shiki-singleton)
specs/               # Specs de feature (ver specs/AGENTS.md)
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

## Server vs Client Components

- **Padrão**: Server Component por padrão. `"use client"` apenas quando necessário (estado, efeitos, eventos, bibliotecas client-only)
- **Boundary de interatividade**: extrair a parte interativa para um Client Component filho; manter o pai como Server Component
- **Slots**: quando um Server Component precisa renderizar dentro de um Client Component, passar como prop `slot` (ex: `statsSlot`) — nunca importar Server Components dentro de Client Components
- **`export const dynamic = "force-dynamic"`**: obrigatório em páginas que fazem queries ao banco diretamente no render (evita falha de pre-renderização estática sem banco disponível)

## Animações de números

- Usar **`@number-flow/react`** (`<NumberFlow>`) para animar números
- `NumberFlow` anima quando `value` muda — para animar de 0→N no mount, inicializar state com `0` e setar o valor real em `useEffect`

## Linting e verificação

```bash
npm run check    # lint + format (biome)
npm run build    # type-check + build
```

Sempre rodar `npm run check` e `npm run build` após alterações.
