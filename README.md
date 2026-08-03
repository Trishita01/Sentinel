# Sentinel
Sentinel is an API Gateway - a server that sits between clients and our backend services.
# Sentinel — API Gateway

A lightweight API gateway built with **Fastify** and **Redis**, implementing the three patterns that sit in front of most production microservice architectures: stateless JWT authentication, sliding-window rate limiting, and a circuit breaker. Built as a focused, explainable systems project rather than a kitchen-sink demo.

---

## What it does

Every request to `/api/*` passes through three checks before it's forwarded to a backend service:

1. **JWT auth** — verifies the token's signature and expiry. No sessions, no server-side state.
2. **Rate limiting** — a Redis sorted-set (sliding-window log) tracks each user's request timestamps, rejecting anyone over the limit with no fixed-window boundary exploit.
3. **Circuit breaker** — tracks backend health in Redis (CLOSED / OPEN / HALF_OPEN). If a backend is failing, the gateway stops calling it entirely instead of letting every request hang on a timeout.

Requests that pass all three are forwarded to the backend with trust headers (`X-User-ID`, `X-Request-ID`, `X-Gateway`) attached, so the backend never has to re-verify the token itself.

---

## Architecture

```
                    ┌─────────────────────────────┐
   Client  ───────▶ │       SENTINEL GATEWAY       │
                    │                              │
                    │  1. onRequest: Auth (JWT)    │
                    │  2. preHandler: Rate limit   │──▶ Redis (sorted set: rate_limit:*)
                    │  3. preHandler: Circuit chk  │──▶ Redis (state string: circuit:state)
                    │  4. Forward + add headers    │
                    └──────────────┬───────────────┘
                                   │
                                   ▼
                          Backend Service(s)
```

The gateway itself is **stateless** — no per-client data lives in the Node process. Every piece of state that needs to persist across requests (rate-limit counts, circuit state) lives in Redis instead, which is what makes it safe to run multiple copies of the gateway behind a load balancer with no sticky sessions.

**Why this order:** cheapest and most certain rejection first. JWT verification is pure CPU, no I/O. Rate limiting is one Redis round-trip. Circuit breaker is another Redis read. Only after all three "cheap no" checks pass does the gateway pay for an actual network call to the backend.

---

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Fastify | Schema-based validation compiled ahead of time — 2-3x the throughput of Express on the same hardware |
| State store | Redis (`ioredis`) | Sub-millisecond reads on every request; rate-limit/circuit data doesn't need durability |
| Auth | `@fastify/jwt` | Stateless, HMAC-SHA256 signed tokens |
| Load testing | `autocannon` | Quick, scriptable throughput numbers |
| Testing | Jest | Minimum viable coverage on the rate limiter |

---

## Getting started

### Prerequisites
- Node.js 18+ (uses native `fetch`)
- Docker (for Redis)

### Setup

```bash
git clone <your-repo-url>
cd sentinel-gateway
npm install
docker compose up -d          # starts Redis on localhost:6379
cp .env.example .env          # then fill in your own JWT_SECRET
npm run dev
```

### Environment variables

```
PORT=3000
JWT_SECRET=change-this-to-something-long-and-random
REDIS_URL=redis://localhost:6379
BACKEND_URL=http://localhost:4000
RATE_LIMIT_MAX=10
RATE_LIMIT_WINDOW_MS=60000
CIRCUIT_FAILURE_THRESHOLD=5
CIRCUIT_RESET_MS=30000
```

You'll also need a backend to point at — any server returning JSON on `BACKEND_URL` works. A 5-line Express/Fastify app returning `{ hello: 'world' }` is enough for a demo.

---

## Usage

```bash
# 1. Log in to get a token
curl -X POST localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"username":"trish"}'

# 2. Call through the gateway
curl localhost:3000/api/hello \
  -H "Authorization: Bearer <token>"

# 3. Health check
curl localhost:3000/health
```

### What you'll see

| Scenario | Response |
|---|---|
| Valid token, under rate limit, backend healthy | `200` — proxied response from backend |
| Missing or invalid token | `401` |
| Over the rate limit | `429` |
| Backend unreachable, circuit still closed | `502` |
| Backend unreachable, circuit tripped open | `503` — fails instantly, doesn't wait on a timeout |

---

## Testing & load testing

```bash
npx jest
npx autocannon -c 10 -d 10 -H "Authorization: Bearer <token>" localhost:3000/api/hello
```

<!-- Fill this in with your actual autocannon numbers once you've run it, e.g.: -->
<!-- Sustained ~X req/sec at 10 concurrent connections in local testing. -->

---

## Project structure

```
sentinel-gateway/
├── src/
│   ├── server.js
│   ├── plugins/
│   │   ├── redis.js       # decorates fastify.redis, shared across all routes
│   │   └── auth.js        # decorates fastify.verifyAuth
│   ├── middleware/
│   │   ├── rateLimiter.js
│   │   └── circuitBreaker.js
│   └── routes/
│       ├── auth.js        # POST /login
│       └── gateway.js     # ALL /api/*
├── test/
├── docker-compose.yml
└── .env
```

---

## Known limitations

Being upfront about these rather than pretending it's production-ready:

- **No token revocation** — JWTs can't be invalidated before expiry without an additional blocklist.
- **Rate limiting is per-user only** — no per-IP or per-endpoint limiting yet.
- **Circuit breaker state is global per backend**, not per-endpoint — one failing route trips the circuit for the whole backend.
- **Fails closed if Redis is unreachable** — a real limitation; a production version would need a fallback (e.g. allow-through with alerting, or a local in-memory fallback) rather than blocking all traffic.

## What I'd add next

- Per-IP and per-endpoint rate limiting
- A Redis-backed token blocklist for revocation
- Swagger docs via `@fastify/swagger`
- Dockerize the gateway itself and deploy (Railway/Render)
- Point `BACKEND_URL` at a real service instead of a mock — this project pairs naturally with a RAG-based backend as "gateway fronting a real AI service"

---

## Why this project

Sentinel implements the same three patterns — API gateway, sliding-window rate limiting, circuit breaker — that Netflix, Uber, and most microservice architectures at scale rely on to keep one failing or abusive client from taking down everything behind it. Built to be small enough to fully understand and explain end to end, not to look impressive by being large.
