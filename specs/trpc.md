# Spec — tRPC + TanStack Query

## Contexto

O DevRoast precisa de uma camada de API para conectar o frontend ao banco (Drizzle/Postgres) e à IA. Vamos usar o tRPC v11 com o novo cliente TanStack React Query, que é mais próximo do TanStack Query nativo e substitui o cliente clássico `@trpc/react-query`.

A integração segue o padrão de **Server Components + prefetch**: routers são chamados diretamente no servidor via `caller`, e dados prefetchados são hidratados para o cliente via `HydrationBoundary`.

Referências: [setup](https://trpc.io/docs/client/tanstack-react-query/setup) · [server components](https://trpc.io/docs/client/tanstack-react-query/server-components)

---

## Arquitetura de arquivos

```
src/
  trpc/
    init.ts              # initTRPC, contexto, helpers base
    query-client.ts      # makeQueryClient — factory do QueryClient
    server.ts            # caller, trpc proxy e helpers p/ Server Components
    client.tsx           # TRPCReactProvider, useTRPC — "use client"
    routers/
      _app.ts            # appRouter raiz (agrega sub-routers)
      submissions.ts     # procedures de submissions + leaderboard
  app/
    api/
      trpc/
        [trpc]/
          route.ts       # fetch handler — endpoint HTTP do tRPC
    layout.tsx           # monta TRPCReactProvider aqui
```

---

## Camada de contexto (`src/trpc/init.ts`)

O contexto injeta o cliente Drizzle em todas as procedures, evitando importar `db` diretamente em cada router.

```ts
import { initTRPC } from "@trpc/server";
import { cache } from "react";
import { db } from "@/db";

export const createTRPCContext = cache(async () => {
  return { db };
});

const t = initTRPC.context<typeof createTRPCContext>().create();

export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const baseProcedure = t.procedure;
```

> `cache()` do React garante que o contexto é criado apenas uma vez por request, mesmo que `createTRPCContext` seja chamado em múltiplos lugares no mesmo render.

---

## Query Client factory (`src/trpc/query-client.ts`)

```ts
import { defaultShouldDehydrateQuery, QueryClient } from "@tanstack/react-query";

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30 * 1000 },
      dehydrate: {
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
      },
    },
  });
}
```

> `shouldDehydrateQuery` extendido para incluir queries `pending` permite iniciar o prefetch no servidor sem `await`, deixando o streaming do RSC completar a entrega ao cliente.

---

## Helpers para Server Components (`src/trpc/server.ts`)

```ts
import "server-only";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { cache } from "react";
import { createCallerFactory, createTRPCContext } from "./init";
import { makeQueryClient } from "./query-client";
import { appRouter } from "./routers/_app";
import type { AppRouter } from "./routers/_app";

// QueryClient estável por request (cache do React)
export const getQueryClient = cache(makeQueryClient);

// Proxy tipado para prefetch em Server Components
export const trpc = createTRPCOptionsProxy({
  ctx: createTRPCContext,
  router: appRouter,
  queryClient: getQueryClient,
});

// Caller direto — para quando o Server Component precisa do dado sem hidratar
const createCaller = createCallerFactory(appRouter);
export const caller = createCaller(createTRPCContext);

// Wrappers de conveniência
export function HydrateClient({ children }: { children: React.ReactNode }) {
  return (
    <HydrationBoundary state={dehydrate(getQueryClient())}>
      {children}
    </HydrationBoundary>
  );
}

export function prefetch<T extends Parameters<typeof getQueryClient>["length"] extends 0
  ? ReturnType<typeof trpc[keyof typeof trpc]["queryOptions"]>
  : never>(queryOptions: T) {
  void getQueryClient().prefetchQuery(queryOptions as any);
}
```

> **`caller` vs `trpc` (proxy):**
> - `caller.submissions.list()` → dado disponível só no servidor, sem hidratação
> - `prefetch(trpc.submissions.list.queryOptions(...))` → dado prefetchado e hidratado via `HydrateClient` para uso em Client Components

---

## Provider para Client Components (`src/trpc/client.tsx`)

```tsx
"use client";

import type { QueryClient } from "@tanstack/react-query";
import { QueryClientProvider } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCContext } from "@trpc/tanstack-react-query";
import { useState } from "react";
import { makeQueryClient } from "./query-client";
import type { AppRouter } from "./routers/_app";

export const { TRPCProvider, useTRPC } = createTRPCContext<AppRouter>();

let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  if (typeof window === "undefined") return makeQueryClient();
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}

function getBaseUrl() {
  if (typeof window !== "undefined") return "";
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export function TRPCReactProvider({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  const [trpcClient] = useState(() =>
    createTRPCClient<AppRouter>({
      links: [httpBatchLink({ url: `${getBaseUrl()}/api/trpc` })],
    }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        {children}
      </TRPCProvider>
    </QueryClientProvider>
  );
}
```

> `browserQueryClient` como singleton de módulo evita recriar o `QueryClient` se React suspender durante o render inicial no cliente.

---

## HTTP Handler (`src/app/api/trpc/[trpc]/route.ts`)

```ts
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { createTRPCContext } from "@/trpc/init";
import { appRouter } from "@/trpc/routers/_app";

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: createTRPCContext,
  });

export { handler as GET, handler as POST };
```

---

## Routers

### `src/trpc/routers/_app.ts`

```ts
import { createTRPCRouter } from "../init";
import { submissionsRouter } from "./submissions";

export const appRouter = createTRPCRouter({
  submissions: submissionsRouter,
});

export type AppRouter = typeof appRouter;
```

### `src/trpc/routers/submissions.ts`

Procedures mapeadas para as queries de referência do `specs/drizzle.md`:

| Procedure | Tipo | Input | Descrição |
|---|---|---|---|
| `submissions.roast` | `mutation` | `{ code, lang, roastMode }` | Chama IA, persiste submission + issues, retorna resultado completo |
| `submissions.getById` | `query` | `{ id: string }` | Retorna uma submission + seus issues |
| `submissions.leaderboard` | `query` | `{ limit?: number }` | Top submissions públicas ordenadas por score ASC |
| `submissions.stats` | `query` | — | Total de submissions e score médio |

```ts
import { z } from "zod";
import { asc, avg, count, eq } from "drizzle-orm";
import { baseProcedure, createTRPCRouter } from "../init";
import { issues, submissions } from "@/db/schema";

export const submissionsRouter = createTRPCRouter({
  roast: baseProcedure
    .input(z.object({
      code: z.string().min(1).max(10000),
      lang: z.string(),
      roastMode: z.boolean().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      // chama IA → persiste → retorna
    }),

  getById: baseProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const [submission] = await ctx.db
        .select()
        .from(submissions)
        .where(eq(submissions.id, input.id));

      const submissionIssues = await ctx.db
        .select()
        .from(issues)
        .where(eq(issues.submissionId, input.id))
        .orderBy(asc(issues.order));

      return { submission, issues: submissionIssues };
    }),

  leaderboard: baseProcedure
    .input(z.object({ limit: z.number().int().min(1).max(100).default(50) }))
    .query(async ({ ctx, input }) => {
      return ctx.db
        .select()
        .from(submissions)
        .where(eq(submissions.isPublic, true))
        .orderBy(asc(submissions.score))
        .limit(input.limit);
    }),

  stats: baseProcedure.query(async ({ ctx }) => {
    const [result] = await ctx.db
      .select({ total: count(), avgScore: avg(submissions.score) })
      .from(submissions)
      .where(eq(submissions.isPublic, true));

    return result;
  }),
});
```

---

## Padrões de uso nas páginas

### Server Component com prefetch (leaderboard)

```tsx
// src/app/leaderboard/page.tsx
import { HydrateClient, prefetch, trpc } from "@/trpc/server";
import { LeaderboardTable } from "@/components/leaderboard-table"; // "use client"

export default function LeaderboardPage() {
  prefetch(trpc.submissions.leaderboard.queryOptions({ limit: 50 }));
  prefetch(trpc.submissions.stats.queryOptions());

  return (
    <HydrateClient>
      <LeaderboardTable />
    </HydrateClient>
  );
}
```

### Client Component consumindo query prefetchada

```tsx
// src/components/leaderboard-table.tsx
"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export function LeaderboardTable() {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(
    trpc.submissions.leaderboard.queryOptions({ limit: 50 })
  );
  // data já está disponível — sem loading state graças ao prefetch
}
```

### Mutation na homepage

```tsx
// src/app/page.tsx — "use client"
import { useMutation } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

const trpc = useTRPC();
const roast = useMutation(trpc.submissions.roast.mutationOptions());

// roast.mutate({ code, lang, roastMode })
// roast.data → resultado completo (submission + issues)
```

---

## Montagem do provider em `layout.tsx`

```tsx
// src/app/layout.tsx
import { TRPCReactProvider } from "@/trpc/client";

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <TRPCReactProvider>
          <Navbar />
          {children}
        </TRPCReactProvider>
      </body>
    </html>
  );
}
```

---

## Decisões tomadas

| Questão | Decisão | Justificativa |
|---|---|---|
| Cliente tRPC | `@trpc/tanstack-react-query` (v11 novo) | Mais próximo do TanStack Query nativo, substitui o cliente clássico |
| Contexto | `createTRPCContext` com `cache()` | Uma instância por request; injeta `db` em todas as procedures |
| Transformer | Nenhum (sem `superjson`) | Tipos do schema são primitivos (string, number, boolean, Date) — não há necessidade |
| SSR / prefetch | `prefetch()` + `HydrateClient` (sem `await`) | Inicia a query no servidor e faz streaming; página não bloqueia esperando dados |
| Dado só no servidor | `caller` direto | Para casos onde o dado não precisa ser hidratado ao cliente |
| Batching | `httpBatchLink` | Múltiplas queries na mesma página viram um único request HTTP |
| Validação | `zod` | Padrão do ecossistema tRPC; inferência de tipos automática nas procedures |
| Organização dos routers | `routers/submissions.ts` + `routers/_app.ts` | Escalável: cada domínio tem seu próprio router, `_app.ts` só agrega |

---

## To-dos de implementação

### Dependências

- [ ] Instalar `@trpc/server`, `@trpc/client`, `@trpc/tanstack-react-query`, `@tanstack/react-query`, `zod`, `server-only`, `client-only`

```bash
npm install @trpc/server @trpc/client @trpc/tanstack-react-query @tanstack/react-query zod server-only client-only
```

### Setup do tRPC

- [ ] Criar `src/trpc/init.ts` com `createTRPCContext` (injeta `db`), `baseProcedure`, `createTRPCRouter`, `createCallerFactory`
- [ ] Criar `src/trpc/query-client.ts` com `makeQueryClient`
- [ ] Criar `src/trpc/server.ts` com `getQueryClient`, `trpc` proxy, `caller`, `HydrateClient`, `prefetch`
- [ ] Criar `src/trpc/client.tsx` com `TRPCReactProvider` e exportar `useTRPC`

### Routers

- [ ] Criar `src/trpc/routers/_app.ts` com `appRouter` e `AppRouter` type
- [ ] Criar `src/trpc/routers/submissions.ts` com procedures: `roast`, `getById`, `leaderboard`, `stats`

### HTTP endpoint

- [ ] Criar `src/app/api/trpc/[trpc]/route.ts` com fetch handler (GET + POST)

### Integração nas páginas

- [ ] Montar `TRPCReactProvider` em `src/app/layout.tsx`
- [ ] Conectar botão "roast_my_code" em `src/app/page.tsx` à mutation `submissions.roast`
- [ ] Implementar `src/app/roast/[id]/page.tsx` com prefetch de `submissions.getById`
- [ ] Implementar `src/app/leaderboard/page.tsx` com prefetch de `submissions.leaderboard` + `submissions.stats`
- [ ] Criar Client Components que consomem as queries prefetchadas via `useSuspenseQuery`
