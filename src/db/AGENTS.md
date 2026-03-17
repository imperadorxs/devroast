# src/db — Padrões do banco de dados

## Stack

Drizzle ORM · PostgreSQL 16 · `node-postgres` (`pg`) · drizzle-kit

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `schema.ts` | Enums e tabelas — única fonte de verdade do schema |
| `index.ts` | Singleton do cliente Drizzle — importar `db` a partir daqui |
| `migrations/` | SQL gerado pelo drizzle-kit — nunca editar manualmente |
| `seed.ts` | Inserts manuais com faker-js para popular o banco em dev |

---

## Schema

### Casing

O projeto usa `casing: "snake_case"` tanto no `drizzle.config.ts` quanto no cliente (`drizzle(pool, { casing: "snake_case" })`). Isso significa:

- **Nunca passar o nome da coluna como string** nas definições de tabela — o Drizzle infere automaticamente do camelCase
- `lineCount` no TypeScript → `line_count` no SQL, sem nenhuma declaração extra

```ts
// correto
lineCount: integer().notNull()

// errado — redundante com casing: "snake_case"
lineCount: integer("line_count").notNull()
```

### Sem relações nativas

**Não usar `relations()` do Drizzle.** Escrever joins e queries múltiplas explicitamente com `db.select()`. Isso mantém o SQL visível e previsível.

```ts
// correto — duas queries explícitas
const [submission] = await db.select().from(submissions).where(eq(submissions.id, id));
const submissionIssues = await db.select().from(issues).where(eq(issues.submissionId, id));

// errado — não usar
const result = await db.query.submissions.findFirst({ with: { issues: true } });
```

### Índices

Criar índices **apenas onde houver query real de alta frequência em colunas não-PK**. O Postgres já indexa PKs automaticamente — não criar índice em PK ou FK.

```ts
// correto — composto para a query do leaderboard
(t) => [index("idx_submissions_leaderboard").on(t.isPublic, t.score, t.createdAt)]

// errado — FK não precisa de índice neste projeto
index("idx_issues_submission_id").on(issues.submissionId)
```

### Tipos de coluna

- IDs: `uuid().primaryKey().defaultRandom()` — nunca `serial` ou `integer` para PKs
- Scores: `numeric({ precision: 3, scale: 1 })` — o driver `pg` retorna `string`; parsear com `Number()` antes de usar
- Timestamps: `timestamp().notNull().defaultNow()`

---

## Queries

Usar sempre `db.select()` com filtros e ordenações explícitos:

```ts
// leaderboard
const leaderboard = await db
  .select()
  .from(submissions)
  .where(eq(submissions.isPublic, true))
  .orderBy(asc(submissions.score))
  .limit(50);

// stats
const [stats] = await db
  .select({ total: count(), avgScore: avg(submissions.score) })
  .from(submissions)
  .where(eq(submissions.isPublic, true));
```

**`avg()` retorna `string | null`** — sempre converter: `Number(result.avgScore ?? 0)`.

---

## Seed

- Arquivo: `src/db/seed.ts`
- Usa `@faker-js/faker` para dados fictícios e inserts manuais — sem `drizzle-seed`
- Limpa o banco antes de inserir (`DELETE` em cascade order: issues → submissions)
- Rodar com: `npm run db:seed` (usa `tsx --env-file=.env`)

> O script requer que o banco esteja rodando e o `.env` com `DATABASE_URL` exista.

---

## Comandos

```bash
npm run db:generate   # gera migration a partir do schema
npm run db:migrate    # aplica migrations pendentes
npm run db:push       # aplica schema direto (dev sem migration)
npm run db:studio     # abre Drizzle Studio no browser
npm run db:seed       # popula o banco com dados de desenvolvimento
```

## Subir o banco localmente

```bash
docker compose up -d   # sobe Postgres 16 na porta 5432
cp .env.example .env   # cria o .env com DATABASE_URL
npm run db:migrate     # aplica o schema
npm run db:seed        # popula com dados
```
