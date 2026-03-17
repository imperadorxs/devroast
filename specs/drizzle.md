# Spec — Drizzle ORM + PostgreSQL

## Contexto

O DevRoast é atualmente um projeto frontend-only, com dados estáticos e sem backend. Para viabilizar as features de **análise de código com IA**, **Shame Leaderboard** e **histórico de submissions**, precisamos de um banco de dados relacional. Esta spec cobre o esquema do banco, a configuração do Drizzle ORM e a infraestrutura com Docker Compose.

---

## Telas que guiam o modelo de dados

Com base no layout do Figma (devroast.txt), identificamos **4 telas**:

1. **Screen 1 — Code Input**: Usuário cola código, escolhe roast mode, submete
2. **Screen 2 — Roast Results**: Exibe score, verdict, análise por cards (critical/warning/good), diff sugerido, metadados (lang, linhas)
3. **Screen 3 — Shame Leaderboard**: Lista paginada de submissions públicas rankeadas por score (menor = mais roastado)
4. **Screen 4 — OG Image**: Card estático gerado por submission (score, verdict, quote, lang, linhas)

---

## Enums

```ts
// Severidade de cada issue identificado pela IA
export const issueSeverityEnum = pgEnum("issue_severity", [
  "critical",
  "warning",
  "good",
]);

// Veredito geral da análise (derivado do score)
export const verdictEnum = pgEnum("verdict", [
  "legendary_disaster",   // 0.0 – 2.0
  "needs_serious_help",   // 2.1 – 4.0
  "mediocre",             // 4.1 – 6.0
  "not_bad",              // 6.1 – 8.0
  "actually_decent",      // 8.1 – 10.0
]);

// Linguagem detectada no código submetido
export const codeLangEnum = pgEnum("code_lang", [
  "javascript",
  "typescript",
  "tsx",
  "jsx",
  "python",
  "rust",
  "go",
  "java",
  "cpp",
  "php",
  "sql",
  "html",
  "css",
  "bash",
  "json",
  "yaml",
  "markdown",
  "ruby",
  "swift",
  "kotlin",
  "unknown",
]);
```

---

## Tabelas

### `submissions`

Armazena cada código submetido e o resultado da análise da IA.

| Coluna | Tipo | Descrição |
|---|---|---|
| `id` | `uuid` PK | Identificador único da submission |
| `code` | `text` NOT NULL | Código-fonte submetido pelo usuário |
| `lang` | `code_lang` NOT NULL | Linguagem detectada (ou selecionada manualmente) |
| `line_count` | `integer` NOT NULL | Número de linhas do código submetido |
| `score` | `numeric(3,1)` NOT NULL | Score de 0.0 a 10.0 |
| `verdict` | `verdict` NOT NULL | Veredito derivado do score |
| `roast_quote` | `text` NOT NULL | Frase sarcástica gerada pela IA |
| `roast_mode` | `boolean` NOT NULL DEFAULT `false` | Se o modo roast máximo estava ativo |
| `suggested_fix` | `text` | Código corrigido sugerido pela IA (diff) |
| `is_public` | `boolean` NOT NULL DEFAULT `true` | Se aparece no leaderboard |
| `created_at` | `timestamp` NOT NULL DEFAULT `now()` | Data/hora da submissão |

Com `casing: "snake_case"` no config, os nomes das colunas são inferidos automaticamente a partir das chaves camelCase — sem necessidade de passar a string do nome da coluna manualmente.

```ts
export const submissions = pgTable("submissions", {
  id: uuid().primaryKey().defaultRandom(),
  code: text().notNull(),
  lang: codeLangEnum().notNull(),
  lineCount: integer().notNull(),
  score: numeric({ precision: 3, scale: 1 }).notNull(),
  verdict: verdictEnum().notNull(),
  roastQuote: text().notNull(),
  roastMode: boolean().notNull().default(false),
  suggestedFix: text(),
  isPublic: boolean().notNull().default(true),
  createdAt: timestamp().notNull().defaultNow(),
});
```

---

### `issues`

Cada análise pode retornar N issues identificados no código (cards de critical/warning/good).

| Coluna | Tipo | Descrição |
|---|---|---|
| `id` | `uuid` PK | Identificador único do issue |
| `submission_id` | `uuid` FK → `submissions.id` | Submission à qual este issue pertence |
| `severity` | `issue_severity` NOT NULL | Nível: critical, warning, good |
| `title` | `varchar(255)` NOT NULL | Título curto do issue (ex: "using var instead of const/let") |
| `description` | `text` NOT NULL | Explicação detalhada do problema |
| `order` | `integer` NOT NULL | Ordem de exibição dos cards |

```ts
export const issues = pgTable("issues", {
  id: uuid().primaryKey().defaultRandom(),
  submissionId: uuid()
    .notNull()
    .references(() => submissions.id, { onDelete: "cascade" }),
  severity: issueSeverityEnum().notNull(),
  title: varchar({ length: 255 }).notNull(),
  description: text().notNull(),
  order: integer().notNull(),
});
```

---

## Índices

Apenas o índice composto para a query do leaderboard, que filtra e ordena por colunas não-PK com alta frequência. Índices em PKs e FKs são omitidos — o Postgres já cria automaticamente para PKs, e a FK em `submission_id` não justifica índice dado o volume esperado.

```ts
export const submissionsLeaderboardIdx = index("idx_submissions_leaderboard").on(
  submissions.isPublic,
  submissions.score,
  submissions.createdAt,
);
```

---

## Estrutura de arquivos

```
src/
  db/
    index.ts          # Instância do cliente Drizzle (singleton)
    schema.ts         # Enums + tabelas + índices
    migrations/       # Arquivos SQL gerados pelo drizzle-kit
docker-compose.yml    # Postgres
drizzle.config.ts     # Configuração do drizzle-kit
.env.example          # Variáveis de ambiente necessárias
```

---

## Docker Compose

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:16-alpine
    container_name: devroast-postgres
    environment:
      POSTGRES_USER: devroast
      POSTGRES_PASSWORD: devroast
      POSTGRES_DB: devroast
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

### Variáveis de ambiente

```bash
# .env.example
DATABASE_URL="postgresql://devroast:devroast@localhost:5432/devroast"
```

---

## `drizzle.config.ts`

`casing: "snake_case"` instrui o drizzle-kit a converter automaticamente os campos camelCase do schema para snake_case no SQL gerado, sem necessidade de declarar o nome da coluna explicitamente.

```ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  casing: "snake_case",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
```

---

## `src/db/index.ts`

O mesmo `casing` deve ser passado ao cliente Drizzle em runtime para que o mapeamento camelCase ↔ snake_case funcione nas queries.

```ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, { casing: "snake_case" });
```

---

## Queries de referência

As queries usam `db.select()` com joins e filtros explícitos — sem `db.query.*` nem relações nativas do Drizzle.

### Leaderboard (Screen 3)

```ts
const leaderboard = await db
  .select()
  .from(submissions)
  .where(eq(submissions.isPublic, true))
  .orderBy(asc(submissions.score))
  .limit(50);
```

### Resultados de uma submission (Screen 2)

Duas queries separadas — submission e issues chegam como arrays distintos ao componente:

```ts
const [submission] = await db
  .select()
  .from(submissions)
  .where(eq(submissions.id, submissionId));

const submissionIssues = await db
  .select()
  .from(issues)
  .where(eq(issues.submissionId, submissionId))
  .orderBy(asc(issues.order));
```

### Estatísticas do leaderboard (header da Screen 3)

```ts
const [stats] = await db
  .select({ total: count(), avgScore: avg(submissions.score) })
  .from(submissions)
  .where(eq(submissions.isPublic, true));
```

---

## To-dos de implementação

### Infraestrutura

- [ ] Criar `docker-compose.yml` na raiz do projeto com serviço Postgres 16
- [ ] Criar `.env.example` com a variável `DATABASE_URL`
- [ ] Adicionar `.env` ao `.gitignore` (verificar se já está)

### Dependências

- [ ] Instalar `drizzle-orm` e `pg` como dependências de runtime
- [ ] Instalar `drizzle-kit` e `@types/pg` como devDependencies

```bash
npm install drizzle-orm pg
npm install -D drizzle-kit @types/pg
```

### Schema e configuração

- [ ] Criar `drizzle.config.ts` na raiz do projeto com `casing: "snake_case"`
- [ ] Criar `src/db/schema.ts` com os enums `issueSeverityEnum`, `verdictEnum`, `codeLangEnum`
- [ ] Criar a tabela `submissions` em `src/db/schema.ts`
- [ ] Criar a tabela `issues` em `src/db/schema.ts`
- [ ] Adicionar índice `submissionsLeaderboardIdx` em `src/db/schema.ts`
- [ ] Criar `src/db/index.ts` com o cliente Drizzle e `casing: "snake_case"`

### Migrations

- [ ] Rodar `npx drizzle-kit generate` para gerar a migration inicial
- [ ] Rodar `npx drizzle-kit migrate` (com o Postgres rodando via Docker) para aplicar

### Adicionar scripts ao `package.json`

```json
{
  "scripts": {
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:studio": "drizzle-kit studio",
    "db:push": "drizzle-kit push"
  }
}
```

### Integração com a aplicação

- [ ] Criar `src/app/api/roast/route.ts` — recebe o código, chama a IA, persiste submission + issues, retorna o resultado
- [ ] Criar `src/app/api/leaderboard/route.ts` — retorna as submissions públicas para a Screen 3
- [ ] Criar `src/app/leaderboard/page.tsx` (Server Component) que busca e exibe o leaderboard via Drizzle
- [ ] Conectar a homepage (`src/app/page.tsx`) para chamar `/api/roast` e redirecionar para os resultados
- [ ] Criar rota dinâmica `src/app/roast/[id]/page.tsx` para a Screen 2 (resultados)

---

## Decisões tomadas

| Questão | Decisão | Justificativa |
|---|---|---|
| ORM | Drizzle ORM | Type-safe, sem runtime overhead, SQL explícito |
| Banco | PostgreSQL 16 | Robusto, suporte a `uuid`, amplamente usado |
| Driver | `pg` (node-postgres) | Compatível com App Router do Next.js |
| Casing | `snake_case` no config e no cliente | Evita duplicar nomes de colunas no schema |
| Relações nativas | Não usar | Preferência por queries explícitas com `db.select()` + joins |
| ID | `uuid` com `defaultRandom()` | Evita enumeração, sem colisão em escala |
| Score | `numeric(3,1)` | Precisão de 1 casa decimal (ex: 3.5, 10.0) |
| Issues em tabela separada | ✅ | Permite queries analíticas futuras (ex: issue mais comum) |
| `suggested_fix` nullable | ✅ | A IA pode não sugerir fix em todos os casos |
| `is_public` default true | ✅ | Toda submission vai para o leaderboard por padrão |
| Índice em FK (`submission_id`) | Não criado | Volume esperado não justifica; PK/FK têm índice implícito no Postgres para PKs |
