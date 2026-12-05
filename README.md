# Smart Procurement Scheduling & Queue Management Platform

**PS-26032 | Dept. of Consumer Affairs**

Monorepo for the **Operator Console** (`/operator`) and **Officer Dashboard** (`/officer`), backed by shared TypeScript contracts and a live Express + Socket.io mock server.

---

## Monorepo Structure

| Path | Description |
|------|-------------|
| `backend` | Production Express + MongoDB REST API server (Auth, Farmers, Slot Booking, Queue, Notifications, Payments, Integrations) |
| `apps/web` | Next.js 14 (App Router, TypeScript, Tailwind CSS, Framer Motion, Socket.io client, Recharts, `html5-qrcode`, Zod) — includes Home Page (`/`), Farmer Portal (`/farmer/*`), Operator Console (`/operator`), and Officer Dashboard (`/officer`) |
| `services/mock-server` | Express + Socket.io mock API server & `/api` proxy (port 4000) |
| `services/wait-time-ml` | Python FastAPI service for queue wait-time prediction |
| `packages/contracts` | Shared TypeScript types for all REST endpoints and Socket.io events |
| `docs/` | [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md), [SmartCare_Postman_Collection.json](docs/SmartCare_Postman_Collection.json), [API_CONTRACT.md](docs/API_CONTRACT.md), [IMAGE_CREDITS.md](docs/IMAGE_CREDITS.md), and [CONTRIBUTING.md](docs/CONTRIBUTING.md) |

---

## Prerequisites

- **Node.js** 18+
- **pnpm** 9+ (`npm install -g pnpm`)

---

## Quick Start

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Configure frontend environment (already pre-created at apps/web/.env.local)
cp .env.example apps/web/.env.local

# 3. Build shared contracts (required before first typecheck/build)
pnpm --filter contracts build

# 4. Run mock server (port 4000) and Next.js frontend (port 3000) together
pnpm dev
```

Open `http://localhost:3000` to view the public Home Page (`/`), or navigate to `/login`, `/operator`, `/officer`, or `/farmer`.

---

## Demo Credentials

| Username | Password | Role | Assigned Centre |
|----------|----------|------|-----------------|
| `op1` | `password` | `operator` | Mandi Centre Ludhiana (`centre-1`) |
| `op2` | `password` | `operator` | Mandi Centre Amritsar (`centre-2`) |
| `op3` | `password` | `operator` | Mandi Centre Patiala (`centre-3`) |
| `officer1` | `password` | `officer` | All Centres |
| `officer2` | `password` | `officer` | All Centres |

---

## Key Features

### 0. Public Home Page (`/`)
- Single-page overview with sticky navbar and smooth-scroll anchor links (`#overview`, `#how-it-works`, `#dashboards`, `#impact`, `#team`)
- Anime-style `.webp` illustrations with hover cross-fade to original `.jpg` photos, inline SVG fallbacks, and `IMAGE_CREDITS.md`
- Framer Motion scroll animations respecting `prefers-reduced-motion`
- 6-step animated procurement stepper, SDG impact badges (SDG 1, 2, 8, 9, 10, 12), and team credits
- Lazy-loaded dashboard mini previews linking to available routes (`/operator`, `/officer`, `/farmer/book-slot`, `/farmer/queue`, `/farmer/notifications`)

### 1. Operator Console (`/operator`)
- Role-protected for `operator`
- QR code scanner (`html5-qrcode`) with manual token-number fallback (e.g. `WHT-0001`, `PDY-0002`, `MST-0003`)
- Token details card (farmer name, crop, quantity, slot time, token number, weight, quality grade)
- Large, high-contrast stage buttons: `Queued` → `Gate In` → `Weighment` (weight input) → `Quality Assay` (Pass/Fail + Grade A/B/C) → `Accepted` / `Rejected`
- Live Queue panel updated in real time via Socket.io (`queue:update`, `token:stage_changed`)

### 2. Officer Dashboard (`/officer`)
- Role-protected for `officer`
- Centre selector (`All Centres` or individual mandi)
- Congestion alert banner when load reaches $\ge 85\%$ of capacity (live via `alert:congestion`)
- KPI cards: Centre Load, Throughput / Hour, Avg. Waiting Time, Queue Length
- Recharts visualizations: Arrivals vs Capacity, Waiting Time Trend, Throughput by Centre
- Paginated Audit Log table with action/token/user and date-range filters

### 3. Farmer Portal (`/farmer/*` & `/register`)
- Role-protected for `farmer`
- Registration (`/register`) & Dedicated Farmer Login (`/farmer/login`) with Remember Me & Forgot Password
- Dashboard (`/farmer/dashboard`): Real-time bookings, completed procurements, pending verification, payments, notifications
- Profile & Details (`/farmer/profile`, `/farmer/details`): Editable personal/address/land/bank details & mock agency/PFMS verification
- Slot Booking (`/farmer/book-slot`, `/farmer/bookings`): Centre & slot selection with live remaining capacity, reschedule & cancel
- Live Queue & 8-Stage Tracker (`/farmer/queue`): Real-time queue position, ETA, stage timestamps & multilingual IVR voice updates
- Notifications (`/farmer/notifications`), History (`/farmer/history`), and MSP Payments (`/farmer/payments`)

---

## Environment Variables

See `.env.example`:

- `NEXT_PUBLIC_API_BASE_URL` — Backend API base URL (default: `http://localhost:4000`)
- `NEXT_PUBLIC_SOCKET_URL` — Socket.io server URL (default: `http://localhost:4000`)

All API calls go exclusively through `apps/web/src/lib/api.ts`, making it seamless to swap the mock server for the production backend.

---

## Scripts

```bash
pnpm dev              # Run mock-server + web concurrently
pnpm --filter smartcare-backend dev   # Run the Express + MongoDB backend (port 5000)
pnpm --filter smartcare-backend test  # Run automated backend test suite (10 test scenarios)
pnpm lint             # Run ESLint across workspace packages
pnpm typecheck        # Run TypeScript type checks across workspace packages
pnpm build            # Build contracts, backend, and Next.js production bundle
pnpm format           # Format files with Prettier
```
