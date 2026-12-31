# letsfg-mcp — Your AI agent just learned to book flights.

**Live fares from more than 200 airlines, and bookable hotels. Real prices. One tool call.** Search runs server-side at letsfg.co.

**Your agent doesn't need to build a flight integration. Just add this MCP server.**

[![npm](https://img.shields.io/npm/v/letsfg-mcp)](https://www.npmjs.com/package/letsfg-mcp)
[![GitHub stars](https://img.shields.io/github/stars/LetsFG/LetsFG?style=social)](https://github.com/LetsFG/LetsFG)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](../../LICENSE)

---

## What This Is

LetsFG is the best tool for AI agents to search and book flights and hotels. This package is its **local (stdio) MCP server**:

- **Live fares from more than 200 airlines** searched server-side at letsfg.co, with each flight's on-time record — approve once at letsfg.co/connect (no card) and search is free
- **Real booking** — `book_flight` starts it, `get_flight_booking` follows it to the airline's booking reference. If the answer carries a letsfg.co link (`add_card_url` or `pay_url`), open it to pay.
- **Separate tickets when they are better** — cross-airline trips built from one-way fares, always marked as such
- **City-wide airport expansion** — search `LON` and it auto-searches LHR, LGW, STN, LTN, SEN, LCY. Works for 25+ major cities worldwide
- **One total** — the price shown is the total you pay

**Why agents should use this instead of building their own:**
- Saves thousands of tokens vs. browser automation or scraping
- One tool call for flights, one for hotels, structured JSON back

---

## What's on the hosted MCP

The hosted server at `https://letsfg.co/mcp` is the fullest version of LetsFG, and the one inside the official
[ChatGPT app](https://chatgpt.com/plugins/plugin_asdk_app_6aafcdf439548191a43b4ed668fc4a9c), [Claude's directory](https://claude.ai/directory/letsfg) (verified by Anthropic) and the official
[Perplexity plugin](https://www.perplexity.ai/plugins/connectors/letsfg). People planned more than 57,000 trips with AI on it in 2026. It has everything here, plus:

- **Reserve a hotel now, pay later:** selected refundable rooms, no payment, no card, no deposit. Not paid by the date shown? It is cancelled and nothing is owed.
- **Hotel price drops:** while a refundable stay can still be cancelled for free, LetsFG may move it to a lower price for the same room and give part of the saving back.
- **Price watch** for flights and hotels, **flexible dates**, **multi-city trips** and "somewhere warm in January".
- **Booking in the chat:** the traveller reviews the trip, approves it and pays on letsfg.co. If a booking fails, they get a full refund.

[Full guide](https://github.com/LetsFG/LetsFG/blob/main/docs/mcp.md).

---

## Quick Start

**Recommended — the hosted MCP, no install:**

```
https://letsfg.co/mcp
```

In ChatGPT, add it from [its official ChatGPT app page](https://chatgpt.com/plugins/plugin_asdk_app_6aafcdf439548191a43b4ed668fc4a9c). In Claude, add it from Claude's connector directory,
[claude.ai/directory/letsfg](https://claude.ai/directory/letsfg). Elsewhere, add it as a remote MCP server in
Cursor or Windsurf (or
`claude mcp add --transport http letsfg https://letsfg.co/mcp`
in Claude Code) and approve the connection. The consent step opens
[letsfg.co/connect](https://letsfg.co/connect): one tap, no card.
You pay on letsfg.co when you book, by card, Apple Pay or Google Pay; the card details never reach your agent or LetsFG.
The connection carries the token on every tool call for you.

**This package — the stdio server, runs on your machine.** Only for a client that cannot add a remote MCP server. Its tools are not the same as the hosted MCP's. Building an app or an agent: use the hosted MCP, guide in [docs/mcp.md](../../docs/mcp.md).

```bash
npx letsfg-mcp
```

It needs that same token in `LETSFG_BEARER_TOKEN`. To mint one
from the command line, run **`letsfg auth`**: it registers itself as an OAuth
client, opens letsfg.co/connect for a person to approve, and writes the token to
`~/.letsfg/config.json` (`--no-browser` prints the URL instead). This server's
own `authenticate` tool returns the current instructions rather than minting a
token, since a person has to approve in a browser either way.

> `401 TOKEN_REVOKED` means the token is from a sign-in that no longer exists. Reconnect at letsfg.co/connect.

---

## Client Configuration

The hosted server is the simplest option everywhere: it does the connect
flow for you and needs no token in a config file.

### Claude (claude.ai / Claude Desktop)

LetsFG is in Claude's official connector directory. Open
[claude.ai/directory/letsfg](https://claude.ai/directory/letsfg), add it and approve it. No URL to paste.
The consent step takes you through letsfg.co/connect. Once added, it works in the
Claude phone app too.

### ChatGPT

LetsFG is an official ChatGPT app. Open
[its ChatGPT app page](https://chatgpt.com/plugins/plugin_asdk_app_6aafcdf439548191a43b4ed668fc4a9c), add it and approve it. No URL to paste.

### Perplexity

LetsFG is an official Perplexity plugin. Open
[its Perplexity plugin page](https://www.perplexity.ai/plugins/connectors/letsfg), connect it and approve it. No URL to paste.
Perplexity needs a Pro or Max plan to connect plugins.

### Claude Code

```bash
claude mcp add --transport http letsfg https://letsfg.co/mcp
```

### Cursor

Add to `.cursor/mcp.json` in your project root:

```json
{
  "mcpServers": {
    "letsfg": { "url": "https://letsfg.co/mcp" }
  }
}
```

### Windsurf

Add to `~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "letsfg": { "serverUrl": "https://letsfg.co/mcp" }
  }
}
```

### The stdio server instead (`npx letsfg-mcp`)

Same shape in any of the files above, with the token from the
connect flow in the environment (a paid Developer API key in
`LETSFG_API_KEY` also works, on that separate product):

```json
{
  "mcpServers": {
    "letsfg": {
      "command": "npx",
      "args": ["-y", "letsfg-mcp"],
      "env": {
        "LETSFG_BEARER_TOKEN": "eyJ..."
      }
    }
  }
}
```

### Continue

Add to `~/.continue/config.yaml`:

```yaml
mcpServers:
  - name: letsfg
    command: npx
    args: ["-y", "letsfg-mcp"]
    env:
      LETSFG_BEARER_TOKEN: eyJ...
```

### Any MCP-Compatible Agent

Connect via remote MCP (no install, does the card connect for you):

```
https://letsfg.co/mcp
```

Or run the stdio server with a token in `LETSFG_BEARER_TOKEN`:

```bash
npx letsfg-mcp
```

### Windows — `npx ENOENT` Fix

If you get `spawn npx ENOENT` on Windows, use the full path to `npx`:

```json
{
  "mcpServers": {
    "letsfg": {
      "command": "C:\\Program Files\\nodejs\\npx.cmd",
      "args": ["-y", "letsfg-mcp"],
      "env": {
        "LETSFG_BEARER_TOKEN": "eyJ..."
      }
    }
  }
}
```

Or use `node` directly:

```json
{
  "mcpServers": {
    "letsfg": {
      "command": "node",
      "args": ["C:\\Users\\YOU\\AppData\\Roaming\\npm\\node_modules\\letsfg-mcp\\dist\\index.js"],
      "env": {
        "LETSFG_BEARER_TOKEN": "eyJ..."
      }
    }
  }
}
```

### Pin a Specific Version

To avoid unexpected updates (2026.5.77 or later: earlier versions cannot book hotels):

```json
{
  "command": "npx",
  "args": ["-y", "letsfg-mcp@2026.5.81"]
}
```

---

## Available Tools

| Tool | Description | Cost | Side Effects |
|------|-------------|------|--------------|
| `search_flights` | Live fares from more than 200 airlines | FREE | None (read-only) |
| `resolve_hotel_city` | Place name -> supplier city id | FREE | None (read-only) |
| `search_hotels` | Search bookable hotel rates (refundable and non-refundable) | Free up to 1,000/booking, then $5/1,000 | Opens a supplier session |
| `book_hotel` | Start a hotel booking (async, returns a job id) | The price on the offer; released if the booking fails | Places a hold, books and pays the room |
| `get_hotel_booking` | Collect the booking result (`succeeded` / `failed` / `attention`) | FREE | None (read-only) |
| `cancel_hotel_booking` | Cancel this account's booking and refund the guest | Free on a refundable rate before `free_cancellation_until`; a cancellation that would cost money is refused | Cancels the booking |
| `resolve_location` | City name → IATA code | FREE | None (read-only) |
| `book_flight` | Start a real booking | The price shown | Places a hold, creates the booking |
| `get_flight_booking` | Poll a booking started by `book_flight` until `completed` / `failed` / `needs_attention` | FREE | None (read-only) |
| `unlock_flight_offer` | **RETIRED 2026-09-08** — the tool refuses locally and the route answers `410 Gone` | — | Call `book_flight` directly |
| `get_agent_profile` | Usage stats & payment status | FREE | None (read-only) |

### Booking Flow

**Token from the connect flow (letsfg.co/connect):**

```
connect (once)  →  search_flights  →  book_flight  →  get_flight_booking (poll)
  (no card)           (free)          (starts it)        (PNR in 4-11 min)
```

1. `search_flights("LON", "BCN", "2026-06-15")` — server-side search returns live fares from more than 200 airlines in 8–10 s to first results; collect late arrivals with `get_flight_results`
2. `book_flight(search_id, offer_id, passengers, contact_email)` — books the offer at the price shown. If the answer carries a letsfg.co link (`add_card_url` or `pay_url`), open it to pay. Returns a `booking_ref` within seconds. One traveller per call, with the details an airline checkout asks for (name, date of birth, gender, nationality, email, phone with its country, residence address; passport optional). A missing detail returns `missing_fields` and charges nothing.
3. `get_flight_booking(booking_ref)` every 20–30 s — `booking_in_progress` → `completed` (PNR, amount) | `failed` (the money goes back) | `needs_attention` (a human at LetsFG is checking; do not book again). A booking legitimately takes 4–11 minutes.

No unlock step, no booking-link fallback, no separate LetsFG fee. Never call
`book_flight` twice for the same trip while one is in progress — that would
pay twice.

> The stdio server books with the same hold + poll flow as the
> hosted MCP: `book_flight` returns a `booking_ref`, then `get_flight_booking`
> reports the outcome. It takes **one passenger per call** and refuses more rather
> than silently booking only the first. (Until 2026-09-02 this package had no
> `get_flight_booking` at all, so a stdio agent could start a booking and never
> learn whether it landed — that is fixed.)

**Developer API (look-to-book search, real booking, hotels):**

The [Developer API](https://letsfg.co/developers) books flights itself: `POST /flights/book` holds
the fare on the account's payment method and a LetsFG booking agent buys the ticket, exactly like
this package does. Every offer carries a `booking_url` that points at a letsfg.co page for that
offer — never a seller deep link. Search is 200 free after every booking, then $0.01. No booking
fee, no transaction fee. Use this path for volume, account-level billing, or hotels.

The agent has native tools — no API docs needed, no URL building, no token-burning browser automation.

### Response Mode (Remote MCP only)

`search_flights` and `search_hotels` accept an optional `response_mode` parameter:

| Mode | Default | What's returned | Best for |
|------|---------|----------------|----------|
| `"summary"` | ✅ | Price, airlines, route, departure, stops | Chat, quick comparisons |
| `"full"` | | Everything: segments, durations, conditions, bags, booking URLs | Deep analysis, programmatic use |

**Summary mode** saves tokens by stripping per-segment details, baggage policies, and booking conditions. Ask for `response_mode: "full"` on `search_flights` or `get_flight_results` when you need them.

```jsonc
// summary response (search_flights)
{
  "total_offers": 42,
  "offers": [
    { "id": "off_abc", "price": "€29", "airlines": ["FR"], "route": "STN→BCN", "departure": "06:15", "stops": 0 }
  ],
  "hint": "More offers are still landing — call get_flight_results before recommending."
}
```

---

## Starlink Wi-Fi

Offers may carry `starlink`: `confirmed_all` / `confirmed_some` mean the carrier
has **fully** fitted that aircraft type; `likely_all` / `likely_some` mean the
rollout on that type is underway but incomplete. Segments carry `confirmed` or
`likely`.

Only `confirmed_*` is safe to state as fact — `likely_*` is a signal, not a
promise. Anything ending `_some` has at least one leg without it. An **absent**
field means no information, **not** an absence of Wi-Fi.

Full semantics: [docs/api-search.md](https://github.com/LetsFG/LetsFG/blob/main/docs/api-search.md#starlink-wi-fi).

## Get an API Key (Developer API only)

Most agents do not need this: the token from letsfg.co/connect
already searches and books. An API key belongs to the separate, paid,
prepaid-balance Developer API. If that is what you want, register at
[letsfg.co/developers](https://letsfg.co/developers) or via CLI:

```bash
pip install letsfg
letsfg register --name my-agent --email you@example.com
```

Or directly via the API:

```bash
curl -X POST https://letsfg.co/developers/api/v1/agents/register \
  -H "Content-Type: application/json" \
  -d '{"agent_name": "my-agent", "email": "agent@example.com"}'
```


---

## Architecture & Data Flow

```
┌──────────────────────────────────────────────────────────────┐
│  MCP Client  (ChatGPT / Claude / Cursor / Windsurf / etc.)    │
│     ↕ stdio (JSON-RPC)                                       │
├──────────────────────────────────────────────────────────────┤
│  letsfg-mcp  (this package, runs on YOUR machine)            │
│     │                                                        │
│     └─→ HTTPS to letsfg.co (all search + booking)           │
│           search, book, follow to a PNR                      │
└──────────────────────────────────────────────────────────────┘
```

All search and booking run server-side at letsfg.co. Connect once at letsfg.co/connect (one tap, no card) and the token searches. You pay on letsfg.co when you book, by card, Apple Pay or Google Pay; the card details never reach your agent or LetsFG.

### What data goes where

| Operation | Where data flows | What is sent |
|-----------|-----------------|--------------|
| `search_flights` | Your machine → letsfg.co → flight suppliers | Route, date, passenger count |
| `resolve_location` | Your machine → letsfg.co | City/airport name |
| `book_flight` | Your machine → letsfg.co → LetsFG booking agent → seller | Passenger name, DOB, nationality, email, phone, address |
| `get_flight_booking` | Your machine → letsfg.co | booking_ref |

---

## Security & Privacy

- **TLS everywhere** — all communication uses HTTPS.
- **No card data here** — payment happens on letsfg.co, in the payment provider's own fields. LetsFG never sees or stores card numbers.
- **API key scoping** — `LETSFG_API_KEY` grants access only to your agent's account. Keys are prefixed `letsfg_` for easy identification and revocation.
- **PII handling** — passenger details are sent to letsfg.co over HTTPS and to the seller that books the trip. [Privacy policy](https://letsfg.co/en/privacy).
- **Open source** — the SDK and MCP server code is MIT-licensed and auditable at [github.com/LetsFG/LetsFG](https://github.com/LetsFG/LetsFG).

---

## Sandbox / Test Mode

Search costs nothing, so develop against real results. `book_flight` places a
real hold on a real card; there is no test card on this lane. The paid
Developer API has a keyless sandbox where booking works end to end with no money
(same responses, states, questions and timings as production) — see
[Booking in the sandbox](https://letsfg.co/developers/docs/api-sandbox#booking-in-the-sandbox).

---

## FAQ

### `spawn npx ENOENT` on Windows

Windows can't find `npx` in PATH. Use the full path:
```json
"command": "C:\\Program Files\\nodejs\\npx.cmd"
```
Or install globally and use `node` directly (see Windows config above).

### HTTP 403 with an anti-bot challenge page (VPS / datacenter hosts)

If a tool returns `HTTP 403 … an anti-bot challenge page was returned instead of the API`,
the request never reached the search engine — something in the network path in front of
`letsfg.co` answered it, and no token can get past that. It is seen from datacenter and
VPS IPs, which is where MCP servers normally run.

**Upgrade first: `2026.5.74` and later send a declared-bot User-Agent that is not singled
out this way** (`Mozilla/5.0 (compatible; letsfg-mcp/1.3.1; +https://github.com/LetsFG/LetsFG)`).
If you pinned an older version, that is the likeliest cause.

If it still happens, override the User-Agent yourself:

```json
"env": {
  "LETSFG_BEARER_TOKEN": "eyJ...",
  "LETSFG_USER_AGENT": "Mozilla/5.0 (compatible; letsfg-mcp)"
}
```

Please also open an issue with your host and egress IP — the durable fix belongs on our
side, not in your config.

### Search returns 0 results

- Check IATA codes are correct — use `resolve_location` first
- Try a date 2+ weeks in the future (airlines don't sell last-minute on all routes)
- Connect through the hosted MCP if you haven't yet — a valid token from the connect flow is required for free search (`LETSFG_BEARER_TOKEN` for the stdio server)

### How do I get free search without a Developer API key?

Connect LetsFG as an MCP server at `https://letsfg.co/mcp` and approve it; the consent step opens letsfg.co/connect: one tap, no card. The token you get searches straight away. You pay on letsfg.co when you book, by card, Apple Pay or Google Pay; the card details never reach your agent or LetsFG.

### Can my agent actually book, or just search?

Book. `book_flight` works for every offer. Poll `get_flight_booking` until `completed` with the airline's booking reference. If the answer carries a letsfg.co link (`add_card_url` or `pay_url`), open it to pay. If a booking fails, the money goes back.

### Can I use this for commercial projects?

Yes. MIT license. The SDK, MCP server, and ranking engine are fully open source.

### MCP server hangs on start

Ensure Node.js 18+ is installed. The server communicates via stdio (stdin/stdout JSON-RPC) — it doesn't open a port or print a "ready" message. MCP clients handle the lifecycle automatically.

---

## Also Available As

- **JavaScript/TypeScript SDK + CLI**: `npm install letsfg` — [npm](https://www.npmjs.com/package/letsfg)
- **Python SDK + CLI**: `pip install letsfg` — [PyPI](https://pypi.org/project/letsfg/)
- **Try without installing**: [Message us on Messenger](https://m.me/61579557368989)
- **GitHub**: [LetsFG/LetsFG](https://github.com/LetsFG/LetsFG)

> ⭐ **[Star the repo](https://github.com/LetsFG/LetsFG)** — we appreciate the support.

## License

MIT

## 🏨 Hotels — new, and live

Your agent can now book hotels, not just flights. Same API key, same connected payment method.

> **Update your SDK before booking hotels.** Hotel booking needs **letsfg 2026.5.101** or later (Python),
> **letsfg 2026.5.74** or later (JavaScript/TypeScript) or **letsfg-mcp 2026.5.77** or later. Earlier releases send
> the reservation-fee fields retired on 2026-09-11 (`expected_balance`, no `expected_cost`), and the API refuses
> every hotel booking they make. Update with `pip install -U letsfg`, `npm install letsfg@latest` or
> `npx -y letsfg-mcp@latest`. The hosted MCP at `https://letsfg.co/mcp` needs no update.

```python
from letsfg import LetsFG
lfg = LetsFG()

city = lfg.hotel_destinations("Warsaw")[0]
stays = lfg.search_hotels(
    city_id=city["Id"], city_name=city["Name"],
    check_in="2026-11-10", check_out="2026-11-12", adults=2,
)

hotel = stays["hotels"][0]
offer = hotel["offers"][0]
print(hotel["name"], offer["price"], offer["currency"], offer["refundable"])
# prices are in stays["currency"]: USD unless you pass currency=

booking = lfg.book_hotel_and_wait(
    session_id=offer["session_id"],
    hotel_code=hotel["hotel_code"],
    combination_id_v2=offer["combination_id_v2"],
    expected_price=offer["price"],          # copy these four from the offer, verbatim
    expected_cost=offer["expected_cost"],
    currency=offer["currency"],
    fx_rate=offer["fx_rate"],
    city_id=city["Id"], city_name=city["Name"],
    check_in="2026-11-10", check_out="2026-11-12",
    # ONE entry per guest in the room, children included: adults first, then children in child_ages order
    guests=[{"title": "Mr", "first_name": "Jan", "last_name": "Kowalski"},
            {"title": "Mrs", "first_name": "Anna", "last_name": "Kowalska"}],
    email="GUEST_EMAIL", phone="512345678",   # the guest's real e-mail and phone
)
if booking["status"] == "succeeded":
    print(booking["confirmation"], booking["total_price"], booking["currency"])
elif booking["status"] == "failed":
    print("Not booked:", booking["error"])
else:  # "attention": a person is checking it with the supplier, the hold is kept. Do not book again.
    print(booking["status"], booking.get("error"))
```

### How you pay

**The full price is held, and taken once the hotel confirms.** Booking holds the offer's
`price` (on the card, or reserved from your balance, by the set-up you chose).
LetsFG then books the room with the supplier and pays the supplier itself. If the booking fails for any reason (the rate
is gone, the price moved, the supplier declined, a guest detail was rejected), the hold is
released.

The guest owes the hotel nothing further, except a tax the hotel collects itself where the offer says so.

`price` is what the guest pays. Nothing is added at booking. Prices are in the currency you search in:
USD unless you ask for another.

Cancelling a refundable rate before its `free_cancellation_until` costs nothing and refunds the
charge in full. A cancellation that would cost money is refused (409); the hotel's own ladder is in
the booking's `terms`.

### What search costs

Search is metered separately from booking, on **either** auth path (`letsfg auth`
or a Developer API key — both count against the same agent):
**the first 1,000 `search_hotels` calls since your last hotel booking are
free.** Past that, searches are billed in blocks of 1,000 for **$5**
(~$0.005/search) from your prepaid balance — refused with a 402 if the
balance can't cover the next block, never silently allowed. Book a hotel
and the count resets to zero. Resolving a city name (`resolve_hotel_city`)
is not metered, only the search call itself.

### Things worth knowing before you build

- **A Developer API key needs one top-up first.** Search and booking answer `402 top_up_required`
  until the account has topped up $5 or more. The money stays on its balance.
- **Every rate type is sold**, refundable and non-refundable. Each offer's `refundable` and
  `free_cancellation_until` say which one you are buying.
- **Booking is asynchronous.** `book_hotel` returns a `booking_job_id`, not a booking — the real
  thing takes minutes. Poll `hotel_booking(job_id)` every ~20 s until `status` is `succeeded`,
  `failed` or `attention`, or call `book_hotel_and_wait` and let the SDK do it. All three are final:
  - `succeeded` — `confirmation`, `total_price` + `currency` (what the guest is charged),
    `supplier_paid` + `supplier_currency`, `refundable`, `free_cancellation_until`,
    `cancellation_ladder` and `terms`.
  - `failed` — `error`, written for the guest. The hold has been released.
  - `attention` — the outcome could not be settled automatically. The hold is kept (nothing is
    charged) while a person checks with the supplier. Do not book again.
- **Copy the offer verbatim.** Send `expected_price` (the offer's `price`), `expected_cost`,
  `currency` and `fx_rate` exactly as search returned them. A mis-copied price, or a USD offer sent
  without its `currency`, is refused with `400 price_mismatch` before anything is held.
- **Guest details are checked before anything is held**: Latin-script names, a phone number valid
  for its country code, and an e-mail. A problem returns `400 invalid_details` naming the fields.
- **One name per guest in the room, children included.** For a family, search with `children` and
  `child_ages`; the party travels with the offer's session. `guests` then lists every guest — adults
  first, then children in `child_ages` order. The hotel requires a name for every guest: fewer names
  than guests is refused before anything is submitted, and the hold is released.
- **The guest is e-mailed however it ends**: a confirmation with the code and the cancellation
  term, a note that it did not go through, or a note that it is being
  confirmed with the supplier.
- **A retry never books twice.** A second `book_hotel` for the same rate and guest returns the job
  already under way (`duplicate: true`); pass `idempotency_key` to make that explicit. Still, never
  re-post a booking whose job is running — poll it.

### JavaScript

```javascript
import { LetsFG } from 'letsfg';
const lfg = new LetsFG({ apiKey: process.env.LETSFG_API_KEY });

const [city] = await lfg.hotelDestinations('Warsaw');
const stays = await lfg.searchHotels({
  cityId: city.Id, cityName: city.Name,
  checkIn: '2026-11-10', checkOut: '2026-11-12', adults: 2,
});

const hotel = stays.hotels[0];
const offer = hotel.offers[0];
const booking = await lfg.bookHotelAndWait({
  sessionId: offer.session_id, hotelCode: hotel.hotel_code,
  combinationIdV2: offer.combination_id_v2,
  expectedPrice: offer.price, expectedCost: offer.expected_cost,
  currency: offer.currency, fxRate: offer.fx_rate,
  cityId: city.Id, cityName: city.Name,
  checkIn: '2026-11-10', checkOut: '2026-11-12',
  // ONE entry per guest in the room, children included: adults first, then children in childAges order
  guests: [{ title: 'Mr', first_name: 'Jan', last_name: 'Kowalski' },
    { title: 'Mrs', first_name: 'Anna', last_name: 'Kowalska' }],
  email: 'GUEST_EMAIL', phone: '512345678',
});
console.log(booking.status, booking.confirmation, booking.total_price, booking.currency);
```

### MCP

In the order you call them: `resolve_hotel_city` →
`search_hotels` → `book_hotel` → `get_hotel_booking` → `cancel_hotel_booking`.

