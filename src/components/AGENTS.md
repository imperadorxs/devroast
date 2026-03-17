# src/components — Component patterns

Generic reusable components live in `ui/` (see `ui/AGENTS.md`). This file covers app-specific components in `src/components/*.tsx`.

---

## Server vs Client

**Default is Server Component.** Add `"use client"` only when the component needs state, effects, events, or client-only libraries.

When a page or parent component is a Server Component but part of the UI needs interactivity, extract **only** the interactive part into a child Client Component:

```
page.tsx (Server)
  ├─ <StaticHeader />        ← Server, no need for client
  ├─ <InteractiveForm />     ← "use client", extracts only the interactivity
  └─ <Suspense>
       └─ <AsyncData />      ← Server async, direct await
            └─ <Display />   ← "use client", only for animation/UI
```

---

## Slots — Server inside Client

Never import Server Components inside Client Components. When a Client Component needs to render content that comes from the server, receive it via prop (`slot`):

```tsx
// page.tsx (Server) — passes server content as prop
<RoastForm
  statsSlot={
    <Suspense fallback={<StatsSkeleton />}>
      <HomepageStats />   {/* Server Component */}
    </Suspense>
  }
/>

// roast-form.tsx ("use client") — renders the slot without knowing its origin
type RoastFormProps = { statsSlot: React.ReactNode };
export function RoastForm({ statsSlot }: RoastFormProps) {
  return <>{statsSlot}</>;
}
```

---

## Suspense + Skeleton

Every async Server Component that does I/O (database, API) must be wrapped in `<Suspense>` by its parent, with a skeleton fallback:

```tsx
// parent (Server or Client)
<Suspense fallback={<StatsSkeleton />}>
  <HomepageStats />
</Suspense>
```

Skeletons live in `*-skeleton.tsx` files next to the component they replace. They should use Tailwind's `animate-pulse` and roughly replicate the real layout.

---

## Number animations with NumberFlow

Use `@number-flow/react` (`<NumberFlow>`) to animate numeric transitions.

**To animate from 0→N on mount** (e.g. data loaded from the server), the component must be `"use client"` and use the state + `useEffect` pattern:

```tsx
"use client";
import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";

export function StatsDisplay({ total }: { total: number }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    setValue(total);
  }, [total]);

  return <NumberFlow value={value} />;
}
```

> **Why `useEffect`?** `NumberFlow` animates when the `value` prop *changes*. If the component mounts directly with `value=94`, there's no change and no animation. Starting at `0` and setting the real value in the effect guarantees the transition.

---

## File naming

| Type | Convention |
|---|---|
| App component | `kebab-case.tsx` (e.g. `roast-form.tsx`) |
| Skeleton | `name-skeleton.tsx` (e.g. `stats-skeleton.tsx`) |
| Client display of server data | `name-display.tsx` (e.g. `stats-display.tsx`) |
| Server fetch component | `name-stats.tsx`, `name-list.tsx` etc. |
