# DevRoast

> Paste your code. Get roasted.

DevRoast is a tool that analyzes your code and gives it a brutally honest score — pointing out bad practices, anti-patterns, and everything your tech lead is too polite to say.

Built during **NLW (Next Level Week)** by [Rocketseat](https://rocketseat.com.br), a hands-on event where developers build real projects from scratch across a series of live classes.

---

## Screenshots

![Home — paste your code and get roasted](screenshots/roast_my_code.png)

![Code rank — your roast result and score](screenshots/code_rank.png)

![Leaderboard — the shame ranking](screenshots/leaderboard.png)

---

## What it does

- **Paste any code snippet** — JavaScript, TypeScript, Python, SQL, whatever you have
- **Get a roast score** from 0 to 10 (lower is worse, and that's the point)
- **See a detailed analysis** highlighting critical issues, warnings, and the rare thing you did right
- **Browse the Shame Leaderboard** — a public ranking of the worst code ever submitted, ranked by score
- **Toggle roast mode** for maximum sarcasm in the feedback

---

## Features

- Code input with live line numbers
- Syntax-highlighted code display
- Detailed analysis cards per issue (critical / warning / good)
- Diff view showing the original vs suggested fix
- Score ring with a visual 0–10 rating
- Public leaderboard of shameful submissions

---

## Running locally

**1. Install dependencies**

```bash
npm install
```

**2. Configure environment variables**

```bash
cp .env.example .env
```

Fill in your `GEMINI_API_KEY` in `.env`. The `DATABASE_URL` is already set to match the Docker Compose config.

**3. Start the database**

```bash
docker compose up -d
```

**4. Run migrations**

```bash
npm run db:migrate
```

**5. (Optional) Seed the database with sample data**

```bash
npm run db:seed
```

**6. Start the dev server**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## NLW — Rocketseat

This project is being built live during **NLW (Next Level Week)**, Rocketseat's recurring event where thousands of developers build a complete project together across a series of guided classes. Each edition picks a theme and takes participants from zero to a deployed product.

Follow along at [rocketseat.com.br](https://rocketseat.com.br).
