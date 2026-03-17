# src/components — Padrões de componentes

Componentes genéricos reutilizáveis ficam em `ui/` (ver `ui/AGENTS.md`). Este arquivo cobre os componentes específicos do app em `src/components/*.tsx`.

---

## Server vs Client

**Padrão é Server Component.** Adicionar `"use client"` apenas quando o componente precisa de estado, efeitos, eventos ou bibliotecas client-only.

Quando uma página ou componente pai é Server Component mas parte da UI precisa de interatividade, extrair **apenas** a parte interativa para um Client Component filho:

```
page.tsx (Server)
  ├─ <StaticHeader />        ← Server, sem necessidade de client
  ├─ <InteractiveForm />     ← "use client", extrai só a interatividade
  └─ <Suspense>
       └─ <AsyncData />      ← Server async, await direto
            └─ <Display />   ← "use client", só para animação/UI
```

---

## Slots — Server dentro de Client

Nunca importar Server Components dentro de Client Components. Quando um Client Component precisa renderizar conteúdo que vem do servidor, receber via prop (`slot`):

```tsx
// page.tsx (Server) — passa o server content como prop
<RoastForm
  statsSlot={
    <Suspense fallback={<StatsSkeleton />}>
      <HomepageStats />   {/* Server Component */}
    </Suspense>
  }
/>

// roast-form.tsx ("use client") — renderiza o slot sem conhecer sua origem
type RoastFormProps = { statsSlot: React.ReactNode };
export function RoastForm({ statsSlot }: RoastFormProps) {
  return <>{statsSlot}</>;
}
```

---

## Suspense + Skeleton

Todo Server Component async que faz I/O (banco, API) deve ser envolto em `<Suspense>` pelo componente pai, com um skeleton de fallback:

```tsx
// pai (Server ou Client)
<Suspense fallback={<StatsSkeleton />}>
  <HomepageStats />
</Suspense>
```

Skeletons ficam em arquivos `*-skeleton.tsx` ao lado do componente que substituem. Devem usar `animate-pulse` do Tailwind e replicar grosseiramente o layout real.

---

## Animações de números com NumberFlow

Usar `@number-flow/react` (`<NumberFlow>`) para animar transições numéricas.

**Para animar de 0→N no mount** (ex: dados carregados do servidor), o componente precisa ser `"use client"` e usar o padrão de state + `useEffect`:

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

> **Por quê `useEffect`?** `NumberFlow` anima quando o prop `value` *muda*. Se o componente montar diretamente com `value=94`, não há mudança e não há animação. Iniciar em `0` e setar o real no efeito garante a transição.

---

## Nomenclatura de arquivos

| Tipo | Convenção |
|---|---|
| Componente de app | `kebab-case.tsx` (ex: `roast-form.tsx`) |
| Skeleton | `nome-skeleton.tsx` (ex: `stats-skeleton.tsx`) |
| Display client de dado server | `nome-display.tsx` (ex: `stats-display.tsx`) |
| Server Component de fetch | `nome-stats.tsx`, `nome-list.tsx` etc. |
