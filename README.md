# Orbit

A neon arcade game built on a production SaaS skeleton.

**Dodge. Collect. Climb the leaderboard.**

## Stack

- [Next.js](https://nextjs.org) 16 (App Router) + TypeScript
- [Tailwind CSS](https://tailwindcss.com) v4
- [Supabase](https://supabase.com) — auth & data (planned)
- [Stripe](https://stripe.com) — payments (planned)
- Deployed on [Vercel](https://vercel.com)

> This repo currently contains the **scaffold + landing page** only. Game,
> auth, and payments are not implemented yet.

## Local development

Requires Node.js 18.18+ (Node 20+ recommended).

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
cp .env.local.example .env.local   # then fill in values (optional for the scaffold)

# 3. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command         | Description                |
| --------------- | -------------------------- |
| `npm run dev`   | Start the dev server       |
| `npm run build` | Production build           |
| `npm run start` | Serve the production build |
| `npm run lint`  | Run ESLint                 |

## Environment variables

See [`.env.local.example`](./.env.local.example) for the full list. None are
required to run the current scaffold; they are placeholders for the upcoming
Supabase and Stripe integrations.

## Project structure

```
app/          App Router routes, layout, and global styles
components/    Reusable UI components (e.g. Nav)
lib/           Shared config and helpers (site config, utils)
public/        Static assets
```
