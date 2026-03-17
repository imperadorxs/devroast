# Spec — tRPC + TanStack Query

## Context

DevRoast needs an API layer to connect the frontend to the database (Drizzle/Postgres) and to the AI. We'll use tRPC v11 with the new TanStack React Query client, which is closer to native TanStack Query and replaces the classic `@trpc/react-query` client.

The integration follows the **Server Components + prefetch** pattern: routers are called directly on the server via `caller`, and prefetched data is hydrated to the client via `HydrationBoundary`.

References: [setup](https://trpc.io/docs/client/tanstack-react-query/setup) · [server components](https://trpc.io/docs/client/tanstack-react-query/server-components)

---

## File architecture

```
src/
  trpc/
    init.ts              # initTRPC, context, base helpers
    query-client.ts      # makeQueryClient — QueryClient factory
    server.ts            # caller, trpc proxy and helpers for Server Components
    client.tsx           # TRPCReactProvider, useTRPC — "use client"
    routers/
      _app.ts            # root appRouter (aggregates sub-routers)
      submissions.ts     # submission + leaderboard procedures
  app/
    api/
      trpc/
        [trpc]/
          route.ts       # fetch handler — tRPC HTTP endpoint
    layout.tsx           # mounts TRPCReactProvider here
```

---

## Context layer (`src/trpc/init.ts`)

The context injects the Drizzle client into all procedures, avoiding direct `db` imports in each router.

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

> React's `cache()` ensures the context is created only once per request, even if `createTRPCContext` is called in multiple places during the same render.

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

> The extended `shouldDehydrateQuery` to include `pending` queries allows starting the prefetch on the server without `await`, letting RSC streaming complete the delivery to the client.

---

## Helpers for Server Components (`src/trpc/server.ts`)

```ts
import "server-only";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { cache } from "react";
import { createCallerFactory, createTRPCContext } from "./init";
import { makeQueryClient } from "./query-client";
import { appRouter } from "./routers/_app";
import type { AppRouter } from "./routers/_app";

// Stable QueryClient per request (React cache)
export const getQueryClient = cache(makeQueryClient);

// Typed proxy for prefetch in Server Components
export const trpc = createTRPCOptionsProxy({
  ctx: createTRPCContext,
  router: appRouter,
  queryClient: getQueryClient,
});

// Direct caller — for when the Server Component needs the data without hydrating
const createCaller = createCallerFactory(appRouter);
export const caller = createCaller(createTRPCContext);

// Convenience wrappers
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
> - `caller.submissions.list()` → data available server-side only, no hydration
> - `prefetch(trpc.submissions.list.queryOptions(...))` → data prefetched and hydrated via `HydrateClient` for use in Client Components

---

## Provider for Client Components (`src/trpc/client.tsx`)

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

> `browserQueryClient` as a module singleton avoids recreating the `QueryClient` if React suspends during the initial client render.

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

Procedures mapped to the reference queries from `specs/drizzle.md`:

| Procedure | Type | Input | Description |
|---|---|---|---|
| `submissions.roast` | `mutation` | `{ code, lang, roastMode }` | Calls AI, persists submission + issues, returns full result |
| `submissions.getById` | `query` | `{ id: string }` | Returns a submission + its issues |
| `submissions.leaderboard` | `query` | `{ limit?: number }` | Top public submissions sorted by score ASC |
| `submissions.stats` | `query` | — | Total submissions and average score |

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
      // call AI → persist → return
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

## Usage patterns in pages

### Server Component with prefetch (leaderboard)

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

### Client Component consuming a prefetched query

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
  // data is already available — no loading state thanks to prefetch
}
```

### Mutation on the homepage

```tsx
// src/app/page.tsx — "use client"
import { useMutation } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

const trpc = useTRPC();
const roast = useMutation(trpc.submissions.roast.mutationOptions());

// roast.mutate({ code, lang, roastMode })
// roast.data → full result (submission + issues)
```

---

## Mounting the provider in `layout.tsx`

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

## Decisions made

| Question | Decision | Rationale |
|---|---|---|
| tRPC client | `@trpc/tanstack-react-query` (v11 new) | Closer to native TanStack Query, replaces the classic client |
| Context | `createTRPCContext` with `cache()` | One instance per request; injects `db` into all procedures |
| Transformer | None (no `superjson`) | Schema types are primitives (string, number, boolean, Date) — no need |
| SSR / prefetch | `prefetch()` + `HydrateClient` (no `await`) | Starts the query on the server and streams; page doesn't block waiting for data |
| Server-only data | Direct `caller` | For cases where data doesn't need to be hydrated to the client |
| Batching | `httpBatchLink` | Multiple queries on the same page become a single HTTP request |
| Validation | `zod` | tRPC ecosystem standard; automatic type inference in procedures |
| Router organization | `routers/submissions.ts` + `routers/_app.ts` | Scalable: each domain has its own router, `_app.ts` only aggregates |

---

## Implementation to-dos

### Dependencies

- [ ] Install `@trpc/server`, `@trpc/client`, `@trpc/tanstack-react-query`, `@tanstack/react-query`, `zod`, `server-only`, `client-only`

```bash
npm install @trpc/server @trpc/client @trpc/tanstack-react-query @tanstack/react-query zod server-only client-only
```

### tRPC setup

- [ ] Create `src/trpc/init.ts` with `createTRPCContext` (injects `db`), `baseProcedure`, `createTRPCRouter`, `createCallerFactory`
- [ ] Create `src/trpc/query-client.ts` with `makeQueryClient`
- [ ] Create `src/trpc/server.ts` with `getQueryClient`, `trpc` proxy, `caller`, `HydrateClient`, `prefetch`
- [ ] Create `src/trpc/client.tsx` with `TRPCReactProvider` and export `useTRPC`

### Routers

- [ ] Create `src/trpc/routers/_app.ts` with `appRouter` and `AppRouter` type
- [ ] Create `src/trpc/routers/submissions.ts` with procedures: `roast`, `getById`, `leaderboard`, `stats`

### HTTP endpoint

- [ ] Create `src/app/api/trpc/[trpc]/route.ts` with fetch handler (GET + POST)

### Page integration

- [ ] Mount `TRPCReactProvider` in `src/app/layout.tsx`
- [ ] Connect the "roast_my_code" button in `src/app/page.tsx` to the `submissions.roast` mutation
- [ ] Implement `src/app/roast/[id]/page.tsx` with `submissions.getById` prefetch
- [ ] Implement `src/app/leaderboard/page.tsx` with `submissions.leaderboard` + `submissions.stats` prefetch
- [ ] Create Client Components that consume prefetched queries via `useSuspenseQuery`
