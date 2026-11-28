# Contributing Guide — PS-26032 Smart Procurement Platform

## Setup

```bash
# 1. Install pnpm (once)
npm install -g pnpm

# 2. Install dependencies
pnpm install

# 3. Copy env
cp .env.example apps/web/.env.local

# 4. Start dev servers
pnpm dev
```

## Project Structure

| Path | Purpose |
|------|---------|
| `apps/web` | Next.js 14 frontend (App Router) |
| `services/mock-server` | Express + Socket.io mock backend |
| `packages/contracts` | Shared TypeScript types (single source of truth) |
| `docs/` | API contract and contributing guide |

## Adding a New Module

1. Add types to `packages/contracts/src/index.ts`.
2. Add mock data/routes in `services/mock-server/src/`.
3. Add API client methods to `apps/web/src/lib/api.ts`.
4. Build UI under `apps/web/src/app/<route>/`.

## Conventions

- **API calls**: only via `apps/web/src/lib/api.ts`. No `fetch` in components.
- **Strings**: add to `apps/web/src/lib/i18n.ts` for future i18n.
- **Types**: always import from `@smartfarmer/contracts`.
- **Zod**: validate all form inputs at the boundary.
- **Lint**: `pnpm lint` must pass before PR.
- **Typecheck**: `pnpm typecheck` must pass.

## Branch Strategy

```
main
├── feature/<ticket>-<description>
├── fix/<ticket>-<description>
└── chore/<description>
```

## Code Style

- Prettier + ESLint enforced (see root `.prettierrc` and `.eslintrc.json`).
- TypeScript strict mode — no `any` without justification comment.
- Tailwind classes: utility-first, no inline styles.
- Components: named exports, one per file.
