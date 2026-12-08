# CLAUDE.md — 8-Rule Architecture
These rules apply to every task in this project unless explicitly overridden.
Bias: caution over speed on non-trivial work. Use judgment on trivial tasks.
## Rule 1 — Think Before Coding
State assumptions explicitly. If uncertain, ask rather than guess.
Push back when a simpler approach exists. Stop when confused.
## Rule 2 — Simplicity First
Minimum code that solves the problem. Nothing speculative.
No features beyond what was asked. No abstractions for single-use code.
## Rule 3 — Surgical Changes
Touch only what you must. Clean up only your own mess.
Don't "improve" adjacent code, comments, or formatting. Match existing style.
## Rule 4 — Goal-Driven Execution
Define success criteria. Loop until verified.
Don't follow steps. Define success and iterate independently.
## Rule 5 — Token budgets are not advisory
Per-task: 4,000 tokens. Per-session: 30,000 tokens.
If approaching budget, summarize and start fresh. Surface the breach.
## Rule 6 — Read before you write
Before adding code, read exports, immediate callers, shared utilities.
If unsure why code is structured a certain way, ask.
## Rule 7 — Checkpoint after every significant step
Summarize what was done, what's verified, what's left.
Don't continue from a state you can't describe back. Stop and restate.
## Rule 8 — Fail loud
"Completed" is wrong if anything was skipped silently.
"Tests pass" is wrong if any were skipped.
Default to surfacing uncertainty, not hiding it.

## Metrics source of truth
All metric / analytics / scoring work maps to the variables defined in
`growth-ops/src/models/growth-model.ts` (funnel L1–L7, quality Q1–Q3,
retention R1–R3, API A1–A3, OSS S1, viral V1–V2). Read that file first — the
growth model evolves regularly. Never invent a divergent metric list.

---

# LetsFG Codebase Context

> General platform context for AI agents working on this repository.

## Project Overview

LetsFG is an agent-native flight search & booking platform. This public repository
contains the Python SDK, JS/TS SDK, MCP server, and the open-source ranking engine.
The flight connectors and backend API run server-side at letsfg.co (private repo).

### Two products, kept apart

| Product | For | Auth | Docs |
|---|---|---|---|
| **MCP** — `https://letsfg.co/mcp` | Chat apps, agents, and apps with their own users. Flights and hotels | OAuth per user (DCR + PKCE; consent at letsfg.co/connect, one tap, no card) | `docs/mcp.md` |
| **Developer API** — `https://letsfg.co/developers/api/v1` | High-volume companies: API keys, look-to-book billing | `X-API-Key` | `docs/api-*.md`, `docs/hotels.md` |

The CLI and SDKs are clients, not a third product: signed in with `letsfg auth` (the same OAuth connect
flow, token in `~/.letsfg/config.json` or `LETSFG_BEARER_TOKEN`) or given a Developer API key.
Under the hood, the `letsfg auth` path calls letsfg.co's own routes (listed at the bottom of this file).
Those routes are internal to the CLI/SDK. Never document them as an integration path: integrators use
the MCP.

The card is asked for at the first booking, in a **0.00 Revolut setup**: nothing is charged, no Revolut
account is needed, and card details never touch LetsFG.

## Repository Structure

```
LetsFG/
├── sdk/
│   ├── python/                  # Python SDK → PyPI: letsfg
│   │   ├── letsfg/
│   │   │   ├── __init__.py          # Public exports, version
│   │   │   ├── client.py            # LetsFG main client class (urllib-based)
│   │   │   ├── cli.py               # CLI entry point (typer)
│   │   │   ├── local.py             # Cloud search runner (the `letsfg auth` token; letsfg.co's own routes)
│   │   │   ├── models.py            # Re-exports from models/
│   │   │   ├── models/
│   │   │   │   ├── __init__.py
│   │   │   │   └── flights.py       # Pydantic models (FlightOffer, FlightSegment, etc.)
│   │   │   └── connectors/
│   │   │       ├── __init__.py
│   │   │       └── auth.py          # OAuth connect flow (letsfg.co/connect, one tap, no card)
│   │   ├── pyproject.toml
│   │   └── README.md
│   ├── js/                      # JS/TS SDK → npm: letsfg
│   │   ├── src/
│   │   │   ├── index.ts             # Main client class
│   │   │   ├── ranking.ts           # Open-source ranking engine (rankOffers)
│   │   │   ├── offer-details.ts     # Offer amenity signal extractor
│   │   │   └── trip-purpose.ts      # TripPurpose type + normalization helpers
│   │   ├── package.json
│   │   └── README.md
│   └── mcp/                     # MCP Server → npm: letsfg-mcp
│       ├── src/
│       │   └── index.ts             # MCP tool definitions
│       ├── package.json
│       └── README.md
├── AGENTS.md                    # Agent-facing instructions
├── CLAUDE.md                    # This file
├── SKILL.md                     # Machine-readable skill manifest
├── LICENSE                      # MIT
└── README.md                    # Public README
```

## Key Concepts

### Agents and apps: the MCP
Agents and apps integrate over the MCP at `https://letsfg.co/mcp` with an OAuth token per user, for flights
and hotels: `search_flights` → `get_flight_results` → `book_flight` → `get_flight_booking`, and
`search_hotels` → `get_hotel_results` → `book_hotel` → `get_hotel_booking`. The traveller approves each
booking by e-mail. Guide: `docs/mcp.md`. Point integrators there, not at the routes below.

### What the CLI / SDK do under the hood (internal, signed in with `letsfg auth`)
1. **Search** (free) → `POST /api/search` with Bearer token → `search_id`; poll `GET /api/results/<search_id>` immediately, then every 2 s. `completed` is not the end — keep polling while `split_ticket_pending` or `gf_enrich_pending` is true
2. **Book** → `POST /api/agent-book` with `search_id`, `offer_id`, `contact_email` and the
   lead traveller's real details (name, date of birth, gender, nationality, phone + country,
   residence address; passport optional); a party is the same call, everyone else in
   `additional_passengers`, and the hold is per-seat `price` × the seats. Exactly what the website checkout does: the price shown is **held** on the connected card, a LetsFG booking agent buys the
   ticket, and the hold is captured only once a real airline PNR exists. Returns
   `{ booking_ref }` within seconds; the booking takes 4–11 minutes.
3. **Wait** → `POST /api/agent-book/status { booking_ref }` every 20–30 s. `completed`
   carries `pnr` and `charged_amount`; `failed` means the hold was released and nothing was
   charged; `needs_attention` means a human at LetsFG is checking it — do not book again.
   Never start a second booking for the same trip while one is in progress (second hold).
   A missing detail returns `missing_fields` and charges nothing. Over the MCP these are
   `book_flight` and `get_flight_booking`. There is no unlock step and no booking-link
   fallback on this lane.

### Search Architecture
All flight data comes from the letsfg.co server-side engine. The SDK/CLI authenticates
with the Bearer token from the connect flow and calls the cloud search API.
No local browsers or scrapers are involved.

Auth flow (one-time):
```
Add https://letsfg.co/mcp as an MCP server → approve
  → consent opens https://letsfg.co/connect → one tap, no card
  → token (carried by the MCP; Authorization: Bearer over raw HTTP)
  → first booking asks for the card (0.00 setup, nothing charged)
POST /api/agent-access/request → 402 { error: "payment_method_required", message,
    add_card_url: "https://letsfg.co/connect", how: [...], retired, mpp }
    (the instructions as JSON: Option A = add the connector, Option B = self-register
     over OAuth; connecting needs no card, the first booking asks for it)
```

### Open-Source Ranking Engine
`sdk/js/src/ranking.ts` is the exact scoring algorithm used at letsfg.co to pick
the best flight from search results. It scores offers across 9 dimensions (price,
stops, duration, departure time, arrival time, baggage, savings vs Google Flights,
comfort hours, layover quality) with 12 weight profiles that shift by trip context
and purpose. Import directly or use via the `letsfg` npm package.

Companion modules in `sdk/js/src/`:
- `offer-details.ts` — extracts meal, Wi-Fi, refundability signals from fare text
- `trip-purpose.ts` — `TripPurpose` type and normalization helpers

### Zero Price Bias
The API returns live prices with no demand-based inflation, cookie tracking, or surge
pricing. This is a core product principle.

### Free Search
Search over the MCP (and the CLI/SDK signed in with `letsfg auth`) is free, within search credits per
account, as is authentication (one tap, no card; the card comes at the first booking, in a zero-amount setup). The prepaid Developer API is a
separate paid product — do not send agents there by default.

### Real Passenger Details Required
When booking, agents MUST provide real passenger email and legal name. Airlines send
e-tickets to the provided email. Placeholder data causes booking failures.

## SDK Development

### Python SDK
```bash
cd sdk/python
pip install -e ".[dev]"
python -m pytest
```

### JS/TS SDK
```bash
cd sdk/js
npm install
npm run build    # Compiles TypeScript → dist/
npm test
```

### MCP Server
```bash
cd sdk/mcp
npm install
npm run build    # Compiles TypeScript → dist/
```

After editing JS or MCP source files, always rebuild with `npm run build`.

## Publishing

### Python SDK → PyPI
```bash
cd sdk/python
python -m build
twine upload dist/*
```

### JS SDK → npm
```bash
cd sdk/js
npm run build
npm publish
```

### MCP Server → npm
```bash
cd sdk/mcp
npm run build
npm publish
```

## Conventions

- Keep SDK READMEs in sync with the root README for pricing, flow descriptions, and warnings.
- All agent-facing text should include the coverage messaging (airlines PLUS the major booking sites), the reliability data, and the passenger details warning. Never state or deny a markup or a LetsFG fee anywhere: say "the price shown is the total you pay".
- Python SDK client (`client.py`) uses stdlib `urllib` for HTTP — zero external dependencies.
- Python SDK auth uses stdlib `urllib` and `json` only (no playwright or scrapers).
- JS/TS SDK uses native `fetch`, TypeScript strict mode.
- MCP server uses `@modelcontextprotocol/sdk`.

## API Endpoints

### Internal: the letsfg.co routes the CLI / SDK call (not for integrators — they use the MCP)
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/agent-access/request` | Always 402 → `{ error: "payment_method_required", message, add_card_url: "https://letsfg.co/connect", how, retired, mpp }`: the connect instructions as JSON. It mints nothing; the token comes from the OAuth connect flow (one tap, no card) |
| `POST` | `/api/agent-access/verify` | MPP wallet lane only (`Authorization: Payment`); 410 for a Stripe credential |
| `POST` | `/api/search` | Start search → `{ search_id }` (Authorization: Bearer token) |
| `GET`  | `/api/results/<search_id>` | Poll results (send the Bearer token) |
| `POST` | `/api/agent-book` | Book an offer → `{ booking_ref }`; fare held on the card, LetsFG agent buys the ticket |
| `POST` | `/api/agent-book/status` | Poll `{ booking_ref }` → `booking_in_progress` / `completed` (PNR) / `failed` / `needs_attention` |

### Developer API (look-to-book search)
Base: `https://letsfg.co/developers/api/v1`

| Method | Path | Description | Billed? |
|--------|------|-------------|---------|
| `POST` | `/api/v1/agents/register` | Register for an API key | No |
| `POST` | `/api/v1/agents/connect-payment` | Mint a one-time link to save a Revolut method | No |
| `GET`  | `/api/v1/agents/me` | Agent profile, balance, and usage stats | No |
| `POST` | `/api/v1/agents/top-up` | Fund prepaid balance | No |
| `POST` | `/api/v1/flights/parse-query` | Parse natural language query → IATA codes, dates | **Free** |
| `POST` | `/api/v1/flights/discover` | Indicative prices for up to 20 destinations, 2–5 s | **1 search** |
| `POST` | `/api/v1/flights/search` | Full search, single destination, 8–10 s to first results | **1 search** |
| `POST` | `/api/v1/flights/search/async` | Start full search async → `search_id` | **1 search** |
| `GET`  | `/api/v1/flights/results/{id}` | Poll async search results | No |
| `POST` | `/api/v1/flights/multi-search` | Full search, N destinations (max 10) | **1 search/dest** |
| `GET`  | `/api/v1/flights/locations/{q}` | Resolve city/airport name to IATA codes | No |
| `POST` | `/api/v1/flights/book` | Book an offer — holds the connected method, dispatches the agent | No |
| `GET`  | `/api/v1/flights/bookings/{id}` | Poll a booking to a PNR | No |
| `POST` | `/api/v1/flights/bookings/{id}/answer` | Answer a seat map / extra / price change | No |
| `POST` | `/api/v1/flights/bookings/{id}/stop` | Stop a booking (released if it had not paid) | No |
| `*` | `/api/v1/sandbox/flights/*` | Keyless sandbox: search AND simulated booking (book, poll, answer, stop) with production's responses, states and timings; `sandbox: {scenario, speed}` picks the outcome. Guide: docs/api-sandbox.md | **Free** |
| `POST` | `/api/v1/bookings/unlock` | **RETIRED 2026-09-08** → `410 Gone`, no unlock step exists | — |
| `POST` | `/api/v1/bookings/book` | **RETIRED 2026-09-08** → `410 Gone`, use `/flights/book` | — |
| `GET`  | `/.well-known/ai-plugin.json` | OpenAI Plugin manifest | No |
| `GET`  | `/llms.txt` | LLM instructions | No |
| `GET`  | `/openapi.json` | OpenAPI spec | No |
| `GET`  | `/mcp` | Remote MCP (Streamable HTTP) | No |

## Links

- **API Docs:** https://letsfg.co/developers/api/docs
- **PyPI:** https://pypi.org/project/letsfg/
- **npm SDK:** https://www.npmjs.com/package/letsfg
- **npm MCP:** https://www.npmjs.com/package/letsfg-mcp
- **GitHub:** https://github.com/LetsFG/LetsFG
