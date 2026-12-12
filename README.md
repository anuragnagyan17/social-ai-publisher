# Social AI Publisher

Full-stack monorepo for AI-assisted social media content creation, human-in-the-loop approval workflows, and reliable scheduled publishing to Facebook and Instagram.

## Architecture

```mermaid
flowchart LR
  User["User / Browser"] --> FE["Frontend (Next.js 14)"]
  FE -->|"REST + Bearer JWT"| BE["Backend API (Express + Prisma)"]
  BE --> PG[("Neon PostgreSQL")]
  BE -->|"Enqueue / Delay"| RD[("Upstash Redis / BullMQ")]
  RD --> WK["BullMQ Worker"]
  WK --> PG
  WK -->|"PublishingProvider"| MOCK["MockPublishingProvider (FB / IG)"]
  BE -->|"AI_API_KEY (or Mock Fallback)"| LLM["OpenAI API"]
```

## Demo Login Credentials

- **Email**: `demo@socialai.test`
- **Password**: `Demo@1234`

Seeded via `npm --workspace=backend run prisma:seed`.

## Environment Variables

| Variable | Where | Description |
| --- | --- | --- |
| `DATABASE_URL` | Backend / Worker | Cloud PostgreSQL connection string (Neon) |
| `REDIS_URL` | Backend / Worker | Cloud Redis TLS connection string (`rediss://...`, Upstash) |
| `JWT_SECRET` | Backend / Worker | Secret key for signing/verifying JWTs |
| `AI_API_KEY` | Backend | OpenAI API key (optional; falls back to deterministic mock mode if omitted) |
| `PORT` | Backend / Frontend | HTTP port (`4000` backend, `3000` frontend) |
| `NODE_ENV` | All | `development` or `production` |
| `FRONTEND_URL` | Backend | Allowed CORS origin (e.g. `http://localhost:3000`) |
| `NEXT_PUBLIC_API_URL` | Frontend | Backend API base URL (e.g. `http://localhost:4000`) |

## Setup Instructions

1. Install dependencies and configure environment files:

```bash
npm install
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

2. Fill in `DATABASE_URL` (Neon) and `REDIS_URL` (Upstash `rediss://...`) in `backend/.env`.

3. Push Prisma schema and seed the demo user:

```bash
npx --workspace=backend prisma generate
npx --workspace=backend prisma migrate dev
npm --workspace=backend run prisma:seed
```

4. Start the backend, BullMQ worker, and frontend:

```bash
# Terminal 1: Backend API
npm run dev:backend

# Terminal 2: BullMQ Worker
npm --workspace=backend run worker:dev

# Terminal 3: Frontend
npm run dev:frontend
```

- Frontend: `http://localhost:3000`
- Backend Health Check: `http://localhost:4000/health`

## API Endpoints

### Auth
- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive a JWT
- `POST /api/auth/logout` — Logout (Bearer token required)

### AI Content & Approvals (Bearer JWT required)
- `POST /api/content/generate` — Generate caption, 3–5 hashtags, and CTA; runs banned-claim check and saves `DRAFT`
- `POST /api/content/regenerate` — Generate a fresh variation from `previousOutput`
- `PATCH /api/content/:id/approve` — Approve draft and record `ApprovalHistory`
- `PATCH /api/content/:id/reject` — Reject draft and record `ApprovalHistory`
- `PATCH /api/content/:id/edit` — Edit draft (`PENDING_APPROVAL`) and snapshot `previousContent` / `newContent`
- `GET /api/content/:id/history` — Retrieve full `ApprovalHistory` trail

### Publishing & Scheduling (Bearer JWT required)
- `POST /api/posts` — Create a `Post` from an `APPROVED` draft (`QUEUED` immediately or `SCHEDULED` via BullMQ delay)
- `GET /api/posts/:id/job` — Fetch `PublishJob` state, attempts, and error logs

## Mock Publishing Provider, Idempotency & Retries

- **Provider Interface**: `PublishingProvider` abstracts platform publishing. `MockPublishingProvider` simulates Facebook/Instagram Graph API calls with async latency and a ~15% transient failure rate.
- **Idempotency**: Every `PublishJob` stores a SHA-256 `idempotencyKey` (`postId:platform:v1`). Before calling the provider, `publishWorker` checks if a `PUBLISHED` job with that key already exists and short-circuits to prevent duplicate posts.
- **Retries**: BullMQ is configured with `attempts: 3` and exponential backoff (`1000ms`). Transient errors leave the job retrying; `Post.status` and `PublishJob.status` are only marked `FAILED` once all 3 attempts are exhausted.

## Running Tests

```bash
# Backend unit & integration tests (Jest + Supertest)
npm --workspace=backend test

# Frontend component tests (Jest + React Testing Library)
npm --workspace=frontend test

# Build both workspaces
npm run build
```
