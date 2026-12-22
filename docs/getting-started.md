# Getting Started

> ### ⚠️ Agents: do not create a Developer API account
>
> Do **NOT** call `/developers/api/v1/agents/register` or
> `/developers/api/v1/agents/connect-payment`, and do **NOT** run
> `letsfg register` or `letsfg connect-payment`. Those belong to a separate,
> paid, prepaid-balance product for high-volume commercial integrations and
> create a billing account you almost certainly do not want.
>
> To search and book flights, connect LetsFG as an MCP server at
> <https://letsfg.co/mcp>. Approving it opens
> <https://letsfg.co/connect>: one tap, no card. A card is asked for at the first booking.
> See <https://letsfg.co/for-agents>.

<div class="docs-callout">
  <strong>Pick the correct path first.</strong> Option A is the MCP: agents, chat apps and apps with their own users, free search, flights and hotels. Option B is the Developer API, a separate product for high-volume companies that want API keys and look-to-book billing.
</div>

## Choose the right mode

| Mode | Best for | Setup | Search cost | Booking |
|------|----------|-------|-------------|---------|
| **MCP** (`letsfg.co/mcp`, OAuth) | Agents, chat apps, apps with their own users. Flights and hotels | Connect and approve (one tap, no card); the card is added at the first booking | Free | `book_flight` / `book_hotel` over the MCP — the traveller approves by e-mail, the fare is held on the card and captured against a real PNR |
| **Developer API** (`X-API-Key`) | High-volume companies. Flights and hotels | Register, then choose how bookings are paid | Flights look-to-book: 200 free after every booking, then $5.00 per 500. Hotels: 1,000 free after every hotel booking | `POST /flights/book` — fare held on the connected method, captured against a real PNR. No booking fee, no transaction fee |

**Hotels are on the same connection as flights.** Over the MCP: `search_hotels`, `get_hotel_results`, `book_hotel`.
Searching needs no card; booking asks for one, as a flight booking does. See [MCP](mcp.md#hotels).

## Option A: the MCP

All search runs server-side at letsfg.co. No local browsers or Playwright required.

### 1. Connect once

Connect LetsFG as an MCP server at `https://letsfg.co/mcp` and approve the connection. The consent step opens <https://letsfg.co/connect>: one tap, no card. The card is asked for at your first booking, in a 0.00 Revolut setup — any card, or Revolut Pay / Google Pay; no Revolut account needed, and the card details go to Revolut, never to LetsFG. Nothing is charged until you book, and even then the money is held, not taken, until the airline confirms.

That works in claude.ai and Claude Desktop (LetsFG is in Claude's connector directory: add it at [claude.ai/directory/letsfg](https://claude.ai/directory/letsfg), no URL to paste; once added it works in the Claude phone app too), Claude Code (`claude mcp add --transport http letsfg https://letsfg.co/mcp`), ChatGPT (LetsFG is an official ChatGPT app: add it from [its ChatGPT app page](https://chatgpt.com/plugins/plugin_asdk_app_6aafcdf439548191a43b4ed668fc4a9c), no URL to paste), Perplexity (LetsFG is an official Perplexity plugin: connect it from [its Perplexity plugin page](https://www.perplexity.ai/plugins/connectors/letsfg); needs Perplexity Pro or Max), Cursor, Windsurf — anything that speaks remote MCP with OAuth. In a chat app the token is carried for you. Building your own app or agent: [MCP: connect an app or agent](mcp.md).

> Prefer the terminal? **`letsfg auth`** (npm or PyPI) runs the same connect flow: it registers itself as an OAuth client, opens the connect screen for a person to approve, and writes the token to `~/.letsfg/config.json`. `--no-browser` prints the URL instead. The SDK and CLI otherwise read the token from `LETSFG_BEARER_TOKEN` or `~/.letsfg/config.json`.

### 2. Search

> Find me the cheapest flight from London to Barcelona on June 15

Or from the CLI / SDK with the token in the environment:

```bash
pip install letsfg
export LETSFG_BEARER_TOKEN=eyJ...
letsfg search LHR BCN 2026-06-15
```

```python
from letsfg import LetsFG

bt = LetsFG()  # uses LETSFG_BEARER_TOKEN from environment
result = bt.search("GDN", "BCN", "2026-06-15")
for offer in result.offers[:5]:
    print(f"{offer.airlines[0]}: {offer.currency} {offer.price}")
```

Search is free, within search credits per account that refill through the day (`get_search_allowance` shows what is left). Polling results never counts.

### 3. Book

Booking works exactly like the website checkout, on the connected card. The price shown is **held** (not taken), a LetsFG booking agent buys the ticket from the seller, and the hold is captured only once a real airline PNR exists. If the booking fails, the hold is released and nothing is charged. Every offer a search returns is bookable this way — there is no unlock step and no separate LetsFG fee.

Over the MCP: `book_flight` answers `confirmation_required` and LetsFG e-mails the traveller an **Approve** button. Nothing is held until they press it. Then poll `get_flight_booking` every 20–30 s until `completed` (PNR) or `failed`. A booking takes 4–11 minutes.

Building an app or an agent? Use the MCP for booking, flights and hotels both: [MCP: connect an app or agent](mcp.md) has the OAuth flow and every call.

Full contract: [MCP: connect an app or agent](mcp.md).

---

## Option B: the Developer API (separate product)

Use this path if you want account-managed cloud search through the website-owned developer API.

### 1. Register and keep the API key

```bash
curl -X POST https://letsfg.co/developers/api/v1/agents/register \
  -H "Content-Type: application/json" \
  -d '{"agent_name": "my-agent", "email": "you@example.com"}'
```

Expected response fields include `agent_id`, `api_key`, `tier` and `payment_ready` (false until a Revolut method is connected).

### 2. Choose how bookings are paid

A card that approves by itself (`auto_card`), approving each booking with your bank (`approve_card`), or a
prepaid balance (`balance`): `POST /agents/payment-setup`. See
[Choose how bookings are paid](api-onboarding.md#2b-choose-how-bookings-are-paid). To save a card:

```bash
curl -X POST https://letsfg.co/developers/api/v1/agents/connect-payment \
  -H "X-API-Key: letsfg_your_api_key" \
  -H "Content-Type: application/json" \
  -d '{"return_url": "https://example.com/account"}'
```

Open the returned `connect_url` in a browser and save a card or Revolut Pay.
**Nothing is charged to connect.** The link lasts one hour.

### 3. Fund prepaid balance (optional)

The balance pays bookings in the `balance` set-up, and extra search blocks once you exceed the free
look-to-book allowance (200 searches after every booking; then blocks of 500 for $5.00).

```bash
curl -X POST https://letsfg.co/developers/api/v1/agents/top-up \
  -H "X-API-Key: letsfg_your_api_key" \
  -H "Content-Type: application/json" \
  -d '{"amount_cents": 2500}'
```

Balance is not needed to start: a connected method opens search, and the free look-to-book allowance covers it until it runs out.

### 4. Run the first public search

```bash
curl -X POST https://letsfg.co/developers/api/v1/flights/search \
  -H "X-API-Key: letsfg_your_api_key" \
  -H "Content-Type: application/json" \
  -d '{"origin": "LHR", "destination": "JFK", "date_from": "2026-07-15", "adults": 1, "currency": "USD"}'
```

### 5. Inspect account status

```bash
curl https://letsfg.co/developers/api/v1/agents/me \
  -H "X-API-Key: letsfg_your_api_key"
```

The profile response shows whether payment is ready, whether API access is enabled, and how much prepaid balance remains.

## Continue with the paid API docs

<div class="docs-resource-grid">
  <a class="docs-resource-card" href="api-guide/">
    <p class="docs-card-kicker">Overview</p>
    <h3>Public API overview</h3>
    <p>Get the canonical URLs, lifecycle, and the shortest path through the paid public API docs.</p>
  </a>

  <a class="docs-resource-card" href="api-onboarding/">
    <p class="docs-card-kicker">Billing</p>
    <h3>Onboarding and billing</h3>
    <p>Register, connect a payment method with connect-payment, and top up prepaid balance when the free look-to-book allowance runs out.</p>
  </a>

  <a class="docs-resource-card" href="api-search/">
    <p class="docs-card-kicker">Search</p>
    <h3>Search and results</h3>
    <p>See the request fields, location resolution endpoint, provider inspection endpoint, and example responses.</p>
  </a>

  <a class="docs-resource-card" href="api-errors/">
    <p class="docs-card-kicker">Ops</p>
    <h3>Errors and limits</h3>
    <p>Map account state, request limits, and retry behavior before sending paid traffic into production.</p>
  </a>
</div>

## Common mistakes

| Problem | What it means | What to do |
|---------|---------------|------------|
| `401 API key is required` | Search was attempted without `X-API-Key` | Register first and send the returned key |
| `402 payment_method_required` | No Revolut method connected | `POST /agents/connect-payment`, open the `connect_url` |
| `402 search_allowance_exhausted` | The look-to-book allowance is used up | Book a flight (resets it) or `POST /agents/top-up` to buy a block |
| `410` on `setup-payment` / `hosted-checkout` | Retired with Stripe on 2026-09-08 | Call `POST /agents/connect-payment` and open the `connect_url` |

## Search flags

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--return` | `-r` | _(one-way)_ | Return date for round-trip (YYYY-MM-DD) |
| `--adults` | `-a` | `1` | Number of adult passengers (1-9) |
| `--children` | | `0` | Number of children (2-11 years) |
| `--cabin` | `-c` | _(any)_ | Cabin class filter |
| `--max-stops` | `-s` | `2` | Maximum stopovers per direction |
| `--currency` | | `EUR` | 3-letter currency code |
| `--limit` | `-l` | `20` | Maximum number of results |
| `--sort` | | `price` | Sort by `price` or `duration` |
| `--json` | `-j` | | Output raw JSON |
