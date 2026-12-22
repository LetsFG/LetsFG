# Developers: MCP, SDK, CLI and the Developer API

Everything technical that used to live in the [README](https://github.com/LetsFG/LetsFG#readme). If you just want to book a trip from
ChatGPT or Claude, [add LetsFG to ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6aafcdf439548191a43b4ed668fc4a9c) or [add LetsFG to Claude](https://claude.ai/directory/letsfg) instead.

**Book with the traveller's real details.** Airlines send the e-ticket to the e-mail you give and check the
name against the passport. Placeholder data makes the booking fail.

## Two ways to use LetsFG

| | **MCP** (`https://letsfg.co/mcp`) | **Developer API** |
|---|---|---|
| **Best for** | AI agents, chat apps, and apps with their own users. **Almost everyone.** | High-volume companies that want prepaid billing and API keys |
| **Auth** | OAuth per user (dynamic client registration, PKCE). One token covers flights and hotels | `X-API-Key` |
| **Search cost** | Free | Look-to-book: 200 free after every booking, then $0.01 |
| **Booking** | `book_flight` / `book_hotel`: the traveller approves by e-mail, the price is held on their card and captured on a real booking | `POST /flights/book` |
| **Guide** | **[MCP: connect an app or agent](mcp.md)** | [letsfg.co/developers/api/docs](https://letsfg.co/developers/api/docs) |

The CLI and the Python / JS SDKs use the same OAuth connection (`letsfg auth`) for search, with the open-source ranking run locally.

---

## Pricing

| How you use it | Search | Flight booking | Hotel booking | Runs where? |
|----------------|--------|----------------|----------------|-------------|
| **MCP Server** | ✅ Free (connect once at letsfg.co/connect, no card) | Price held, captured on a real PNR | Price held, captured once the hotel confirms | Our servers |
| **CLI / Python SDK / npm** | ✅ Free (same token) | Same | Same | Our servers |
| **Developer API** | 200 free per booking, then $0.01 | Price held, captured on a real PNR | Price held, captured once the hotel confirms | Our servers |

**MCP / CLI / SDK = real booking, the price shown is the total you pay.** Connect once (one tap, no card) and searching is free. The card is asked for at the first booking, in a 0.00 Revolut setup (nothing is charged). No credits, no unlock step. Booking works exactly like the website checkout: `book_flight` e-mails the traveller an Approve button, then **holds** the price shown on their card, a LetsFG booking agent buys the ticket from the seller, and the hold is captured only once a real airline PNR exists. If the booking fails the hold is released and nothing is charged. The price shown is the total you pay.

**Hotels = the price on the offer, held then captured, on every path.** Booking holds the full price on your card, LetsFG books and pays the hotel, and the hold is captured only once the hotel confirms; a failed booking releases it. There is no deposit and no pay link. Every rate type is sold, and each offer says whether it is refundable and until when. See [Hotels](#hotels-new-and-live) below.

**Developer API = business use, look-to-book.** [letsfg.co/developers](https://letsfg.co/developers) books flights itself — `POST /flights/book` holds the fare on your connected Revolut method and a LetsFG booking agent buys the ticket, exactly like the other paths. Search is **not** priced per call: you get **200 free searches after every booking you make**, and booking resets the counter. Past that, blocks of 500 for $5.00 ($0.01 each). The amount the search returned is the amount charged. Minimum top-up: $5.

> The monthly per-search tiers ($0.50 / $0.20 / $0.10) were retired on 2026-09-08 along with Stripe. Payments are Revolut: `POST /agents/connect-payment` returns a one-time link that saves a card, and nothing is charged to connect.


---

## LetsFG vs Google Flights / Expedia

| | Google Flights / Expedia | **LetsFG** |
|---|---|---|
| Price | Varies by site and search | **Stable across repeat searches. $133 cheaper across 5 routes, verified 2026-08-05.** |
| Coverage | One site's sources | **Every airline in the world — OTAs, budget carriers, full-service** |
| Speed | 30 s+ (page loads, ads, redirects) | **MCP/CLI: 8–10 s to first results · API discover: 2–5 s** |
| Repeat search raises price? | Yes | **Never** |
| Works in AI agents? | No API | **MCP · CLI · SDK (connect once, free) · Developer API (prepaid)** |
| Booking | Redirects to OTA checkout | **Real airline PNR, e-ticket to inbox** |
| Cabin class filter | No | **Economy, premium, business, first** |
| Cost to you | Varies by site | **MCP/CLI: the price shown is the total you pay. Developer API: 200 free searches after every booking, then $0.01/search.** |

---

## Get started

Everything runs on our servers. One connection covers the MCP, the SDKs and the raw API.

### 🔌 MCP — connect once, search and book

Add the remote server and approve the connection. The consent step opens letsfg.co/connect: one tap, no card, and you are in. The card is asked for at the first booking (0.00 setup, nothing charged).

```bash
# Claude Code
claude mcp add --transport http letsfg https://letsfg.co/mcp
```

```json
// Cursor (~/.cursor/mcp.json) — Windsurf uses "serverUrl" instead of "url"
{ "mcpServers": { "letsfg": { "url": "https://letsfg.co/mcp" } } }
```

Claude: LetsFG is in Claude's official connector directory. Open **[claude.ai/directory/letsfg](https://claude.ai/directory/letsfg)**, add it and approve the connection. No URL to paste. Once added, it works in Claude Desktop and the Claude phone app too.

ChatGPT: LetsFG is an official ChatGPT app. Add it from [its ChatGPT app page](https://chatgpt.com/plugins/plugin_asdk_app_6aafcdf439548191a43b4ed668fc4a9c), no URL to paste.

Perplexity: LetsFG is an official Perplexity plugin. Connect it from [its Perplexity plugin page](https://www.perplexity.ai/plugins/connectors/letsfg), no URL to paste. Perplexity needs a Pro or Max plan to connect plugins.

Then, in the chat: *"find me the cheapest flight from London to Barcelona on June 15 and book it"*. `search_flights` returns offers; `book_flight` e-mails you an Approve button, and once you press it the fare is held on your card and a LetsFG booking agent buys the ticket; `get_flight_booking` reports the PNR when it lands (4–11 minutes).

### 🖥️ CLI / SDK — same token, ranking runs locally

```bash
pip install letsfg
export LETSFG_BEARER_TOKEN=<token from the connect flow>
letsfg search LHR BCN 2026-06-15
letsfg search LHR JFK 2026-06-15 --cabin C   # cabin class: M economy, W premium, C business, F first
```

The SDKs read the token from `LETSFG_BEARER_TOKEN` or `~/.letsfg/config.json`. `letsfg auth` performs that connect flow itself: it registers as an OAuth client, opens https://letsfg.co/connect for a person to approve, and writes the token to `~/.letsfg/config.json`. Add `--no-browser` to print the URL instead of opening one. Where letsfg.co offers its code hand-off, the CLI picks the approval up from letsfg.co (it works from a sandbox or another machine); otherwise it listens on 127.0.0.1. If it stopped waiting before you approved, run `letsfg auth --finish '<the address your browser landed on>'` within 10 minutes of approving.

### 🧩 Building an app or an agent?

Use the MCP, for flights and hotels both: your users connect with OAuth, and your app calls the tools with their token. **[MCP: connect an app or agent](mcp.md)** has the OAuth flow, every call, and how bookings are approved and paid. Apps with their own users earn a share of what they book.

### ⚡ Developer API — server-side search, booking and hotels

A **separate product** for high-volume commercial integrations; most agents should not use it. Look-to-book search, results in seconds, and real booking through `POST /flights/book` — plus `/discover` (20 destinations in one call), async polling, NL query parsing, hotels, and a free sandbox where booking works end to end (same responses, states, questions and timings as production, no money) - [build your booking flow there first](https://letsfg.co/developers/docs/api-sandbox#booking-in-the-sandbox).

```bash
# Register, then search with your API key
curl -X POST https://letsfg.co/developers/api/v1/agents/register \
  -H "Content-Type: application/json" \
  -d '{"agent_name":"my-agent","email":"you@example.com"}'

curl -X POST https://letsfg.co/developers/api/v1/flights/search \
  -H "X-API-Key: letsfg_..." \
  -H "Content-Type: application/json" \
  -d '{"origin":"LHR","destination":"BCN","date_from":"2026-06-15"}'
```

Pricing: 200 searches free after every booking, then blocks of 500 for $5.00 ($0.01 each). Minimum top-up $5. Test for free in the sandbox first, booking included. Full docs: [letsfg.co/developers/api/docs](https://letsfg.co/developers/api/docs).

<details>
<summary><strong>Full search → book flow (MCP)</strong></summary>

```
search_flights  LON → BCN, 2026-04-01, return 2026-04-08
get_flight_results  (while more offers are still landing)
book_flight     search_id + offer_id + passengers (real details)
                → confirmation_required + booking_ref; the traveller gets an Approve e-mail
get_flight_booking  awaiting_approval until they press it; then the price is HELD on their card
get_flight_booking  every 20–30 s → completed (PNR, charged_amount) | failed (hold released) | needs_attention
```

`letsfg unlock` was **retired on 2026-09-08** and its route answers `410 Gone`.
There is no unlock step on either lane: booking holds the fare and captures only
against a real PNR, which is what unlock existed to protect against. See
[CLI Commands](#cli-commands).

</details>


---

## Works everywhere your agent runs

### MCP Server (Claude / ChatGPT / Cursor / Windsurf / OpenClaw)

Use the hosted server. It carries your token for you, and `book_flight` books for real.

```json
{
  "mcpServers": {
    "letsfg": {
      "url": "https://letsfg.co/mcp"
    }
  }
}
```

Approve the connection when your client asks; the consent step opens letsfg.co/connect: one tap, no card. The card is asked for at the first booking (0.00 setup, nothing charged). Tools: `search_flights`, `get_flight_results`, `book_flight`, `get_flight_booking`, plus the hotel tools.

The stdio package (`npx -y letsfg-mcp`) works too if you give it a token in `LETSFG_BEARER_TOKEN`; its `authenticate` tool returns the current connect instructions.

<details>
<summary>Optional: use the Developer API instead (look-to-book search, POST /flights/book, hotels)</summary>

```json
{
  "mcpServers": {
    "letsfg": {
      "command": "npx",
      "args": ["-y", "letsfg-mcp"],
      "env": {
        "LETSFG_API_KEY": "letsfg_your_api_key"
      }
    }
  }
}
```

This is a **separate paid product** for high-volume commercial use — most agents should stick with the free connect flow above and skip this. A human setting this up deliberately gets a key at [letsfg.co/developers](https://letsfg.co/developers).

</details>

**5-minute quickstarts:** [ChatGPT](quickstart-chatgpt.md) · [Claude](quickstart-claude.md) · [Perplexity](quickstart-perplexity.md) · [Cursor](quickstart-cursor.md) · [Windsurf](quickstart-windsurf.md)

### Python SDK

```python
from letsfg import LetsFG

bt = LetsFG()  # reads LETSFG_API_KEY from env
flights = bt.search("LHR", "JFK", "2026-04-15")
print(f"{flights.total_results} offers, cheapest: {flights.cheapest.summary()}")
```

### JavaScript SDK

```typescript
import { LetsFG } from 'letsfg';

const bt = new LetsFG({ apiKey: 'letsfg_...' });
const flights = await bt.search('LHR', 'JFK', '2026-04-15');
console.log(`${flights.totalResults} offers`);
```

### Python SDK (cloud search)

```python
from letsfg.local import search_local

# Reads LETSFG_BEARER_TOKEN env var or ~/.letsfg/config.json (the token from the connect flow)
result = await search_local("GDN", "BCN", "2026-06-15")

for offer in result.offers[:5]:
    print(f"{offer.airlines[0]}: {offer.currency} {offer.price}")
```

---

## ⇄ Split tickets — two tickets, one trip

A long-haul searched as one journey comes back as one through-fare, because
everyone is reselling the same ticket. Searched as two independent legs through
a hub, each leg is booked from whatever is cheapest for that hop — whichever
airline, whichever seller. Usually that lands on two different airlines (often a
low-cost carrier for the short leg and a separate airline for the long one), but
the only rule is "cheapest for each leg". Nobody sells the combination as one
ticket, so nobody quotes it — which is exactly why it is cheaper.

LetsFG builds that itinerary for you and returns it alongside the through-fares.
Split offers are flagged, never disguised:

| Field | Value on a split offer |
|---|---|
| `split_ticket` | `"true"` |
| `combo_type` | `"virtual_interlining"` |
| `self_transfer` | `"unprotected"` |

```python
for o in offers:
    if o.get("split_ticket") == "true":
        print(o["price"], "— two separate tickets, self-transfer not protected")
```

**Read `self_transfer` before you present the price.** `unprotected` means the
two tickets are not linked: if the first flight is late and the connection is
missed, the second airline owes nothing — no rebooking, no refund, no
duty of care. That is the trade you are being offered in exchange for the
saving, and it has to reach the traveller. We only build a split when the
connection has a real buffer, and we say so on the offer — but an
agent that relays the price without the condition is misrepresenting it.

**The probe is gated.** Two extra connector fan-outs cost real money, so a
split is only attempted when the through-fare is expensive enough, the journey
long enough, and the market has somewhere to break the trip. Most searches
never fire it, and a search that fires it does not always find a saving.

**It lands after `completed`.** See
[Polling: `completed` is not the end](#polling-completed-is-not-the-end).

**Where it runs.** letsfg.co, and the agent lane behind it — the CLI,
the Python and JS SDKs, and the MCP server. The paid Developer API is served by
a different backend; `self_transfer` is returned there, but split-ticket offers
are not part of that contract.


### What it actually saves

<!-- SPLIT-TABLE:START — generated by tools/split-comparison.py, do not hand-edit -->
| Route | Cheapest single ticket | Split — two tickets | You save | Connect via | Two airlines | Layover |
|---|---|---|---|---|---|---|
| Stuttgart → Shanghai | $552 | **$461** | **$91 (16%)** | Budapest | Wizz Air + Qatar Airways | 6 h |
| Katowice → Dubai | $283 | **$216** | **$67 (24%)** | Istanbul | Wizz Air + Pegasus | 15 h |
| Chongqing → Gdansk | $429 | **$387** | **$42 (10%)** | Stockholm | China Eastern + Ryanair | 10 h |
| Vilnius → Bangkok | $370 | **$337** | **$33 (9%)** | Athens | Ryanair + Air Arabia | 5 h |
| Shanghai → Vilnius | $406 | **$377** | **$29 (7%)** | London | Shenzhen Airlines + Wizz Air | 12 h |

<sub>Measured August 2026 on live searches (one adult, one way, ~2 months out). Each split is <strong>two separate tickets</strong> (here, two different airlines) with an <strong>unprotected self-transfer</strong> — if the first flight is late, the second airline owes you nothing. Prices move constantly; these won't reproduce exactly. 5 of 26 long-haul routes searched produced a split cheaper than the best single ticket — the win shows up at secondary cities with no cheap direct long-haul. Regenerate with <code>tools/split-comparison.py</code>.</sub>
<!-- SPLIT-TABLE:END -->

The numbers above come from real searches and are reproducible: the script runs
the same public search anyone can run, compares the cheapest split against the
cheapest single ticket **in the same result set**, and writes the raw offers to
`split-comparison.json` so any row can be checked. Routes that produced no split
are reported too rather than dropped quietly — most searches never fire
a split probe, and a table that hid that would misrepresent how often this
happens.

## ✦ Starlink Wi-Fi on results

Offers tell you whether the flight has Starlink, in two honest tiers. A solid
verdict (`confirmed_all`) means the airline has fitted **every** aircraft of that
type. A hedged one (`likely_all`) means the rollout on that type is real but
incomplete — as of August 2026 United was ~29% of its fleet — so it is reported
as a signal, never a promise. An absent field means no information, not an
absence of Wi-Fi.

```python
for o in offers:
    if o.get("starlink") == "confirmed_all":
        print(f"{o['owner_airline']} {o['price']} — Starlink on every leg")
```

Full semantics: [docs/api-search.md](api-search.md#starlink-wi-fi).

## 🏨 Hotels — new, and live

Your agent can now book hotels, not just flights. Same credential, same card on file.

> **Update your SDK before booking hotels.** Hotel booking needs **letsfg 2026.5.101** or later (Python),
> **letsfg 2026.5.74** or later (JavaScript/TypeScript) or **letsfg-mcp 2026.5.77** or later. Earlier releases send
> the reservation-fee fields retired on 2026-09-11 (`expected_balance`, no `expected_cost`), and the API refuses
> every hotel booking they make. Update with `pip install -U letsfg`, `npm install letsfg@latest` or
> `npx -y letsfg-mcp@latest`. The hosted MCP at `https://letsfg.co/mcp` needs no update.

```python
from letsfg import LetsFG
lfg = LetsFG()  # reads LETSFG_API_KEY — the SDK's hotel methods take a Developer API key

city = lfg.hotel_destinations("Warsaw")[0]
stays = lfg.search_hotels(
    city_id=city["Id"], city_name=city["Name"],
    check_in="2026-11-10", check_out="2026-11-12", adults=2,
)

hotel = stays["hotels"][0]
offer = hotel["offers"][0]
print(hotel["name"], offer["price"], offer["currency"],
      "refundable" if offer["refundable"] else "non-refundable")

booking = lfg.book_hotel_and_wait(
    session_id=offer["session_id"],
    hotel_code=hotel["hotel_code"],
    combination_id_v2=offer["combination_id_v2"],
    expected_price=offer["price"],
    expected_cost=offer["expected_cost"],
    currency=offer["currency"],
    fx_rate=offer["fx_rate"],
    city_id=city["Id"], city_name=city["Name"],
    check_in="2026-11-10", check_out="2026-11-12",
    guests=[{"title": "Mr", "first_name": "Jan", "last_name": "Kowalski"},     # one entry per guest:
            {"title": "Ms", "first_name": "Anna", "last_name": "Kowalska"}],   # adults=2 -> two names
    email="guest@example.com", phone="512345678",
)
print(booking["status"], booking.get("confirmation"), booking.get("total_price"), booking.get("currency"))
```

### How you pay

**Held at booking, charged when the hotel confirms.** Booking holds the full
`price` on your card — it is not taken. LetsFG books the room and pays the
supplier itself, and the hold is captured only once the hotel has confirmed. If
the booking fails for any reason (the rate is gone, the price moved, the supplier
declined) the hold is released and nothing is charged. There is no deposit and
no pay link.

`price` is the all-in total, in the `currency` you searched in (USD by default).
A refundable booking cancelled before its `free_cancellation_until` is refunded
in full. The endpoint refuses a cancellation that would cost money; the hotel's
own ladder ships in the booking's `terms`, so you can always see the cost first.

### Things worth knowing before you build

- **Searching hotels needs no card; booking one does.** A hotel search opens a
  real session at the supplier, so an account with no card on file gets a daily
  number of hotel searches. Booking asks for the card before anything is held:
  `book_hotel` returns a link to add it, as `book_flight` does. The same card
  that authorises flight booking authorises hotels — there is no separate hotel
  signup.
- **Every rate type is sold, refundable and non-refundable.** Each offer carries
  `refundable` and `free_cancellation_until`; show them to the guest before
  booking a non-refundable rate.
- **Booking is asynchronous.** `book_hotel` returns a `booking_job_id`, not a
  booking — the real thing takes minutes. Poll `hotel_booking(job_id)` until
  `status` is `succeeded`, `failed` or `attention`, or call `book_hotel_and_wait`.
  `attention` means a person at LetsFG is confirming the outcome with the
  supplier: the hold is kept, nothing is charged, and you must not book again.
- **Copy the offer back verbatim.** Send `expected_price`, `expected_cost`,
  `currency` and `fx_rate` exactly as the offer returned them; anything else is
  refused as `price_mismatch` before anything is held.
- **Name every guest.** `guests` needs one entry per person in the room,
  children included: adults first, then children in `child_ages` order. Fewer
  names than the searched party fails the booking before anything reaches the
  hotel, and the hold is released.
- **Do not re-book while a job is running.** Poll it. A retry with the same
  `idempotency_key` returns the existing job instead of booking twice.
- **The guest hears from us either way.** The guest's e-mail gets the
  confirmation, or a message if the booking fails or needs checking.
- `price` is what the guest pays. `expected_cost` is the supplier's own figure,
  there only to be sent back — never quote it.

### JavaScript

```javascript
import { LetsFG } from 'letsfg';
const lfg = new LetsFG({ apiKey: process.env.LETSFG_API_KEY });

const [city] = await lfg.hotelDestinations('Warsaw');
const stays = await lfg.searchHotels({
  cityId: city.Id, cityName: city.Name,
  checkIn: '2026-11-10', checkOut: '2026-11-12', adults: 2,
});

const booking = await lfg.bookHotelAndWait({ /* ...offer + guest details... */ });
console.log(booking.status, booking.confirmation, booking.total_price, booking.currency);
```

### MCP

Five new tools, in the order you call them: `resolve_hotel_city` →
`search_hotels` → `book_hotel` → `get_hotel_booking` → `cancel_hotel_booking`.


---

## 🖥️ Omarchy desktop plugin

Search every airline in the world from the [Omarchy](https://omarchy.org) bar. Type
two airport codes and a date, press Search, click an offer to open it. The
panel lives in this repo — `manifest.json`, `BarWidget.qml`, `Panel.qml` and
`Model.js` at the root — and runs on the same engine as the CLI and the MCP
server, ordered by the same open-source ranking algorithm in `sdk/js/src/ranking.ts`.

<p align="center"><img src="../preview.png" alt="LetsFG Flights panel in the Omarchy bar" width="820"></p>

**Install**

```bash
omarchy plugin add https://github.com/LetsFG/LetsFG.git --enable
```

Then add **LetsFG Flights** to a bar section in the Omarchy bar settings. The
panel reads your LetsFG token from `~/.letsfg/config.json` (what `letsfg auth`
writes) and renews it itself, or connects from the panel via
letsfg.co/connect — one tap, no card. See
[OMARCHY-PLUGIN.md](https://github.com/LetsFG/LetsFG/blob/main/OMARCHY-PLUGIN.md).

**Remove**

```bash
omarchy plugin remove io.github.letsfg.flights
```

That removes the plugin only. Your token is yours — delete
`~/.letsfg/config.json` yourself if you want it gone.

**The plugin bundles no API keys.** It authenticates with a token you create
and can revoke, it never asks for card details, and it never starts a search on
its own — no background poll, no price watch, no refresh timer. Every host it
can contact, every file it reads or writes, and the anonymous installation id
it sends so we can tell whether anyone is using it, are documented in full in
**[OMARCHY-PLUGIN.md](https://github.com/LetsFG/LetsFG/blob/main/OMARCHY-PLUGIN.md)**.

Requires the Omarchy Quattro shell. MIT, like the rest of this repo. Not
affiliated with, sponsored by, or endorsed by Omarchy or 37signals.

---

## Install

| Package | Command | What you get |
|---------|---------|--------------|
| **Remote MCP** | `https://letsfg.co/mcp` | No install. Approve the connection at letsfg.co/connect (one tap, no card), search and book |
| **Python SDK + CLI** | `pip install letsfg` | SDK + CLI (token from the connect flow in `LETSFG_BEARER_TOKEN`) |
| **MCP Server (stdio)** | `npx letsfg-mcp` | Local server for clients without remote MCP support; needs `LETSFG_BEARER_TOKEN` |
| **JS/TS SDK** | `npm install -g letsfg` | SDK + CLI + open-source ranking engine |
| **Agent Skill** | `npx skills add LetsFG/LetsFG` | Install flight search skill for any AI agent ([skills.sh](https://skills.sh)) |
| **Smithery** | [smithery.ai/servers/letsfg](https://smithery.ai/servers/letsfg) | One-click MCP install |
| **Omarchy plugin** | `omarchy plugin add https://github.com/LetsFG/LetsFG.git --enable` | Flight search in the Omarchy bar ([details](https://github.com/LetsFG/LetsFG/blob/main/OMARCHY-PLUGIN.md)) |

---

## CLI Commands

| Command | Description |
|---------|-------------|
| `letsfg auth` | Connect at letsfg.co/connect (one tap, no card) and store the token (self-registers, PKCE + letsfg.co hand-off or loopback redirect, opens a browser). `--no-browser` prints the URL; `--finish '<address>'` ends a sign-in whose terminal stopped waiting |
| `letsfg search <origin> <dest> <date>` | Search flights (free with the token from the connect flow) |
| `letsfg register` | **[Developer API only]** Register an account for the paid, prepaid-credit product — not part of the agent flow |
| `letsfg connect-payment` | **[Developer API only]** Print a one-time link to connect a card to the paid account; nothing is charged. `letsfg setup-payment` is kept as an alias — the Stripe route it once called was retired on 2026-09-08 and answers `410 Gone` |
| `letsfg recover --email <email>` | Recover lost API key via email |
| `letsfg locations <query>` | Resolve city/airport to IATA codes |
| `letsfg unlock <offer_id>` | **RETIRED 2026-09-08** — the route answers `410 Gone`. There is no unlock step on either lane; use `letsfg book` |
| `letsfg book <offer_id>` | Book the flight: holds the fare on the connected card, a LetsFG agent buys the ticket, returns a `booking_ref` to poll |
| `letsfg me` | View profile & usage stats |

All commands accept `--json` for structured output and `--api-key` to override the env variable.

---

## How it works

### CLI / SDK / MCP (free, cloud-backed)

```
Connect the MCP (once, one tap at letsfg.co/connect) → token → Search (free) → Book (card asked for at the first booking; hold → agent → PNR)
```

1. **Auth** — add `https://letsfg.co/mcp` as an MCP server and approve it. The OAuth consent step opens letsfg.co/connect: one tap, no card. The card is asked for at the first booking, in a 0.00 Revolut setup. Nothing is charged to connect. The SDKs read that token from `LETSFG_BEARER_TOKEN` or `~/.letsfg/config.json`.
2. **Search** — `letsfg search LHR BCN 2026-06-15` runs the search on our servers, polls until done (8–10 s to first results), and applies the open-source ranking algorithm locally.
3. **Book** — `letsfg book` holds the price shown on the card and starts a LetsFG booking agent; `letsfg booking <booking_ref>` reports `completed` with the PNR (4–11 minutes), or `failed` with the hold released.

### Polling: `completed` is not the end

A search returns in 8–10 s to first results. Poll the results
**immediately** and then every 2 s — a loop that sleeps first puts a
floor under a search that is already faster than the sleep.

When `status` leaves `searching`, the connector fan-out is done — but
the offer set may still be growing. The split-ticket probe is dispatched after
the fan-out and merges its result in late, so the cheapest itinerary on the
search is routinely one that does not exist yet at the moment the status turns
terminal. The response says so:

| Flag | Meaning while `true` |
|---|---|
| `split_ticket_pending` | a split-ticket probe is still running |
| `gf_enrich_pending` | the Google Flights enrich has not merged yet |

Keep polling while either is true, and **bound the wait** — a flag
that never clears must not hang your agent. Take whatever has landed when the
bound expires.

The Python and JS SDKs and the MCP server already do this, with a 90 s ceiling
— the same window the server uses to decide a result has settled.
So a search that fires a split probe can take meaningfully longer than the
8–10 s to first results fast path, and it is the split offer you are waiting for.
Set `LETSFG_WAIT_FOR_SPLIT=0` if you would rather have the fast answer.

Most searches never fire the probe, so both flags are usually already false on
the first poll and this costs nothing.

### Developer API — server-side search and booking

```
Register → Connect a Revolut method → Search (200 free per booking) → POST /flights/book → poll to a PNR
```

1. **Discover** — `POST /flights/discover` with up to 20 destinations, get indicative prices sorted cheapest-first. 1 credit, 2–5 s. Use to rank options before committing to a full search.
2. **Full search** — `POST /flights/search` (blocking) or `/flights/search/async` (non-blocking + poll). 1 credit, 8–10 s to first results.
3. **Book** — `POST /flights/book` holds the fare and a LetsFG booking agent buys the ticket; poll `/flights/bookings/{id}` to a real PNR.

<details>
<summary><strong>Virtual interlining</strong></summary>

The server-side engine builds cross-airline round-trips by combining one-way fares from different carriers. A Ryanair outbound + Wizz Air return can save 30-50% vs booking a round-trip on either airline alone.

</details>

<details>
<summary><strong>City-wide airport expansion</strong></summary>

Search a city code and LetsFG automatically searches all airports in that city. `LON` expands to LHR, LGW, STN, LTN, SEN, LCY. `NYC` expands to JFK, EWR, LGA. Works for 25+ major cities worldwide.

</details>

---

## Architecture

**MCP / CLI / SDK**
```
Chat app / agent / your app              CLI / SDK
        │  OAuth token per user                 │  `letsfg auth` (same LetsFG account)
        ▼                                       │
https://letsfg.co/mcp                           │
        │                                       │
        ▼                                       ▼
letsfg.co server-side search engine  →  ranked offers (the SDK ranks locally, sdk/js/src/ranking.ts)
        │
        ▼
booking  (hold on card → LetsFG books → captured on confirmation; over the MCP the traveller approves first)
```

**Developer API**
```
Product / Team / Agent
        │  API key + a connected Revolut method
        ▼
letsfg.co/developers/api/v1
  ├─ /flights/discover      (indicative prices, 20 dest, 2–5 s)
  ├─ /flights/search        (full search, 8–10 s to first results)
  ├─ /flights/search/async  (non-blocking + poll)
  ├─ /flights/parse-query   (Gemini NL parsing, free)
  ├─ /flights/book          (holds the fare on the connected method)
  ├─ /flights/bookings/{id} (poll to a real PNR, 4–11 min)
  └─ /sandbox/flights/*     (free: search + simulated booking, same schema)
        │
        ▼
Real airline PNR - the hold is captured only once it exists
```

<details>
<summary><strong>Airlines covered</strong></summary>

| Region | Airlines |
|--------|----------|
| **Europe** | Ryanair, Wizz Air, EasyJet, Norwegian, Vueling, Eurowings, Transavia, Pegasus, Turkish Airlines, Condor, SunExpress, Volotea, Smartwings, Jet2, LOT Polish Airlines, Finnair, SAS, Aegean, Aer Lingus, ITA Airways, TAP Portugal, Icelandair, PLAY |
| **Middle East & Africa** | Emirates, Etihad, Qatar Airways, flydubai, Air Arabia, flynas, Salam Air, Air Peace, FlySafair, EgyptAir, Ethiopian Airlines, Kenya Airways, Royal Air Maroc, South African Airways |
| **Asia-Pacific** | AirAsia, AirAsia X, IndiGo, SpiceJet, Akasa Air, Air India, Air India Express, Alliance Air, Star Air, EaseMyTrip OTA, VietJet, Cebu Pacific, Scoot, Jetstar, Peach, Spring Airlines, Lucky Air, 9 Air, Nok Air, Batik Air, Jeju Air, T'way Air, ZIPAIR, Skymark, H.I.S. Travel OTA, Singapore Airlines, Cathay Pacific, Malaysian Airlines, Thai Airways, Korean Air, ANA, JAL, Qantas, Virgin Australia, Bangkok Airways, Air New Zealand, Garuda Indonesia, Philippine Airlines, US-Bangla, Biman Bangladesh |
| **Americas** | Southwest, JetBlue, Frontier, Spirit, Allegiant, Avelo, Breeze, Sun Country, Flair, Porter, WestJet, Volaris, VivaAerobus, GOL, Azul, LATAM, JetSmart, Flybondi, Arajet, Wingo, Sky Airline, Copa, Avianca |
| **Oceania** | Rex, Bonza, Link Airways, Air Vanuatu, Fiji Airways |

</details>

---
