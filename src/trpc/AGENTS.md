# src/trpc — Padrões da camada tRPC

## Stack

tRPC v11 · `@trpc/tanstack-react-query` · TanStack Query v5

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `init.ts` | `initTRPC`, contexto (`db`), `baseProcedure`, `createTRPCRouter`, `createCallerFactory` |
| `query-client.ts` | `makeQueryClient` — factory do QueryClient com config de dehydrate para RSC streaming |
| `server.tsx` | `caller`, proxy `trpc`, `HydrateClient` — importável apenas em Server Components (`server-only`) |
| `client.tsx` | `TRPCReactProvider`, `useTRPC` — `"use client"`, montado no `layout.tsx` |
| `routers/_app.ts` | `appRouter` raiz — apenas agrega sub-routers |
| `routers/*.ts` | Um arquivo por domínio (ex: `submissions.ts`) |

---

## Contexto

O contexto injeta o cliente `db` em todas as procedures via `cache()` do React — uma instância por request:

```ts
export const createTRPCContext = cache(async () => ({ db }));
```

**Nunca importar `db` diretamente dentro de um router.** Usar sempre `ctx.db`.

---

## Routers

- Um arquivo por domínio em `routers/` — ex: `submissions.ts`, `users.ts`
- `routers/_app.ts` apenas importa e agrega — sem procedures próprias
- Validação de input com `zod` em todas as procedures que recebem dados externos
- O tipo `AppRouter` é exportado de `_app.ts` e é o único tipo importado pelo cliente

```ts
// routers/_app.ts
export const appRouter = createTRPCRouter({
  submissions: submissionsRouter,
});
export type AppRouter = typeof appRouter;
```

---

## `caller` vs `trpc` proxy — quando usar cada um

### `caller` — dado apenas no servidor, sem hidratação ao cliente

Usar quando o Server Component precisa do dado para renderizar, mas esse dado **não precisa** estar disponível em Client Components:

```ts
// src/components/homepage-stats.tsx (Server Component)
import { caller } from "@/trpc/server";

const stats = await caller.submissions.stats();
// passa como props para um Client Component filho
```

### `trpc` proxy + `prefetch` + `HydrateClient` — dado hidratado ao cliente

Usar quando um Client Component também precisa consumir ou revalidar o dado:

```ts
// Server Component (page)
import { HydrateClient, prefetch, trpc } from "@/trpc/server";

prefetch(trpc.submissions.leaderboard.queryOptions({ limit: 50 }));
return <HydrateClient><LeaderboardTable /></HydrateClient>;

// Client Component
const { data } = useSuspenseQuery(trpc.submissions.leaderboard.queryOptions({ limit: 50 }));
```

> **Regra prática:** se o dado só alimenta a renderização inicial do servidor, use `caller`. Se o Client Component também precisa do dado (revalidar, reagir a mudanças), use `prefetch` + `HydrateClient`.

---

## Sem transformer

O projeto **não usa `superjson`** nem outro transformer. Os tipos do schema são primitivos (string, number, boolean, Date) — não há necessidade. Não adicionar `transformer` sem motivo explícito.

---

## Sem `db.query.*`

Mesma regra do `src/db/AGENTS.md` — as queries dentro das procedures usam `ctx.db.select()` explícito, nunca `ctx.db.query.*` com relações nativas.
