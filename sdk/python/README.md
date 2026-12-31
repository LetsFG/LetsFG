# LetsFG — Your AI agent just learned to book flights.

**Live fares from more than 200 airlines. Real prices. One function call.** One total price.

[![GitHub stars](https://img.shields.io/github/stars/LetsFG/LetsFG?style=social)](https://github.com/LetsFG/LetsFG)
[![PyPI](https://img.shields.io/pypi/v/letsfg)](https://pypi.org/project/letsfg/)

## Two ways to use LetsFG

| | **CLI / SDK** (signed in with `letsfg auth`) | **Developer API** |
|---|---|---|
| **Search cost** | Free (token from [letsfg.co/connect](https://letsfg.co/connect), one tap, no card) | Look-to-book: 200 free after every booking, then $0.01 |
| **Booking** | `book()` — starts the booking at the price shown. If the answer carries a letsfg.co link (`add_card_url` or `pay_url`), open it to pay. | `POST /flights/book` — no unlock step, no booking or transaction fee |
| **Speed** | 8–10 s to first results; longer on a split | 2–5 s (discover) · 8–10 s to first results (full) |
| **Setup** | `pip install letsfg`, then connect at [letsfg.co/mcp](https://letsfg.co/mcp) | [letsfg.co/developers](https://letsfg.co/developers) |

> **Building a product, or need hotels?** Use the [Developer API](https://letsfg.co/developers) — look-to-book search (200 free after every booking, then $0.01), booking through `POST /flights/book`, no booking fee and no transaction fee.

> **Booking for a person, or need everything LetsFG does?** Use the MCP at `https://letsfg.co/mcp`. It has reserve now and pay later, price drops and price watch. See below.

## What's on the hosted MCP

The hosted server at `https://letsfg.co/mcp` is the fullest version of LetsFG, and the one inside the official
[ChatGPT app](https://chatgpt.com/plugins/plugin_asdk_app_6aafcdf439548191a43b4ed668fc4a9c), [Claude's directory](https://claude.ai/directory/letsfg) (verified by Anthropic) and the official
[Perplexity plugin](https://www.perplexity.ai/plugins/connectors/letsfg). People planned more than 57,000 trips with AI on it in 2026. It has everything here, plus:

- **Reserve a hotel now, pay later:** selected refundable rooms, no payment, no card, no deposit. Not paid by the date shown? It is cancelled and nothing is owed.
- **Hotel price drops:** while a refundable stay can still be cancelled for free, LetsFG may move it to a lower price for the same room and give part of the saving back.
- **Price watch** for flights and hotels, **flexible dates**, **multi-city trips** and "somewhere warm in January".
- **Booking in the chat:** the traveller reviews the trip, approves it and pays on letsfg.co. If a booking fails, they get a full refund.

[Full guide](https://github.com/LetsFG/LetsFG/blob/main/docs/mcp.md).

## Install

```bash
pip install letsfg
```

Connect once at [letsfg.co/connect](https://letsfg.co/connect) (one tap, no
card — see Authentication), then search is free:

```bash
export LETSFG_BEARER_TOKEN=eyJ...     # the token from the connect flow
letsfg search LHR BCN 2026-06-15
```

**Search is free and the price you saw is the price charged.** There is no unlock
step, no booking fee and no transaction fee on any path. The Developer API works
the same way: no booking fee and no transaction fee on top of the offer price. Its
unlock step and 1% (min $3) fee were retired on 2026-09-08.

## Authentication

Connect LetsFG as an MCP server at `https://letsfg.co/mcp` and
approve the connection — in Claude (from its connector directory,
[claude.ai/directory/letsfg](https://claude.ai/directory/letsfg)), ChatGPT (an [official ChatGPT app](https://chatgpt.com/plugins/plugin_asdk_app_6aafcdf439548191a43b4ed668fc4a9c)), Perplexity (an [official Perplexity plugin](https://www.perplexity.ai/plugins/connectors/letsfg)), Cursor, Windsurf, or Claude Code
(`claude mcp add --transport http letsfg https://letsfg.co/mcp`).
The consent step opens [letsfg.co/connect](https://letsfg.co/connect): one tap,
no card. The token you get back searches at once.
You pay on letsfg.co when you book, by card, Apple Pay or Google Pay; the card details never reach your agent or LetsFG. Search is free, within
search credits per account that refill through the day (polling never counts).

The SDK reads the token from `LETSFG_BEARER_TOKEN` or `~/.letsfg/config.json`.

Or skip the MCP client entirely and run **`letsfg auth`**, which does the same
connect flow from the terminal: it registers itself as an OAuth client (PKCE +
loopback redirect), opens letsfg.co/connect for a person to approve, and writes
the token to `~/.letsfg/config.json`. Add `--no-browser` to print the URL
instead of opening one. The access token lasts about an hour and refreshes
itself from a stored 30-day refresh token — call `ensure_bearer_token()` in a
long-lived process and it renews silently.

```bash
letsfg auth                # opens a browser
letsfg auth --no-browser   # prints the URL to open yourself
letsfg auth --finish '<address>'   # the terminal stopped waiting? paste where the browser landed
```

Where letsfg.co offers it, `letsfg auth` waits for your approval on letsfg.co
itself (the browser lands on letsfg.co/connect/done and the CLI picks the code
up from there), so it works from a sandbox, a remote machine or an agent with
no local port the browser can reach. Otherwise it listens on 127.0.0.1.
Either way it then prints which account it connected (a masked e-mail, or "a
guest account"): if that is not yours, someone else approved the link, so run
`letsfg auth` again.

If `letsfg auth` was stopped before you pressed Authorize (an agent's tool
timeout, a sandbox, another machine), the browser ends on a page that cannot
load. Copy that page's address and run `letsfg auth --finish '<address>'`
within 10 minutes of approving: the sign-in it started is kept in
`~/.letsfg/pending_auth.json` (readable by you only) for an hour.

> `401 TOKEN_REVOKED` means the token is from a sign-in that no longer exists: run `letsfg auth` again.
> There is no endpoint that mints a token from card details — a person must approve once in a browser,
> so never ask a user for a card number.

```python
from letsfg import LetsFG

# Reads LETSFG_BEARER_TOKEN (or ~/.letsfg/config.json)
bt = LetsFG()
```

Prefer the paid Developer API instead? Register there and pass an `api_key` —
`search()`/`book()` dispatch automatically based on which credential is set:

```python
# Register (one-time, no auth needed) — Developer API only, most agents don't need this
creds = LetsFG.register("my-agent", "agent@example.com")
bt = LetsFG(api_key=creds["api_key"])  # or set LETSFG_API_KEY env var

# Then top up $5 or more at https://letsfg.co/developers. The first top-up opens
# search and booking; the money stays on your balance.
```

> `connect_payment()` and `setup_payment()` are retired and raise: an account no longer saves a card.

### Verify Your Credentials

```python
# Check that auth + payment are working
profile = bt.me()
print(f"Agent: {profile['agent_name']}")
print(f"Payment: {profile.get('payment_status', 'not set up')}")
print(f"Searches: {profile.get('search_count', 0)}")
```

### Auth Failure Recovery

```python
from letsfg.connectors.auth import BearerTokenError
from letsfg import LetsFG

try:
    bt = LetsFG()
    flights = bt.search("LHR", "JFK", "2026-04-15")
except BearerTokenError:
    print("Token missing or revoked — reconnect at https://letsfg.co/connect through the MCP")
```

## Quick Start (Python)

```python
from letsfg import LetsFG

bt = LetsFG()  # reads LETSFG_BEARER_TOKEN

# Search flights — FREE
flights = bt.search("GDN", "BER", "2026-03-03")
print(f"{flights.total_results} offers, cheapest: {flights.cheapest.summary()}")

# Book — no booking fee, no transaction fee on top of the price you saw; no unlock step. Starts the booking:
# the fare is HELD on your card and a LetsFG agent buys the ticket (4-11 min).
result = bt.book(
    offer_id=flights.cheapest.id,
    passengers=[{
        "given_name": "John",
        "family_name": "Doe",
        "born_on": "1990-01-15",
        "gender": "m",
        "nationality": "GB",
        "phone_number": "+447700900123",
        "phone_country": "GB",
        "address_line1": "1 Analytical Way",
        "address_city": "London",
        "address_postal": "N1 9GU",
        "address_country": "GB",
    }],
    contact_email="john@example.com",
    search_id=flights.search_id,
)
booking_ref = result["booking_ref"]

# Poll until it lands (every 20-30 s): completed | failed | needs_attention
import asyncio, time
from letsfg.local import booking_status
while True:
    status = asyncio.run(booking_status(booking_ref))
    if status["state"] != "booking_in_progress":
        break
    time.sleep(25)
print(status)  # {"state": "completed", "pnr": "ABC123", "charged_amount": 93, "currency": "EUR"}
```

### How booking works

Signed in with `letsfg auth`, `book()` starts a real booking at the price
shown, and a LetsFG booking agent buys the ticket from the seller. If the answer carries a letsfg.co link (`add_card_url` or `pay_url`), open it to pay.
There is no unlock step and no separate LetsFG fee. If the booking fails, the money goes back.

The call returns within seconds with a `booking_ref`; the booking itself takes
4–11 minutes. Check it with `letsfg.local.booking_status(booking_ref)` (CLI: `letsfg booking <booking_ref>`)
every 20–30 s:

| `state` | Meaning |
|---|---|
| `booking_in_progress` | the agent is at the seller's checkout — keep waiting |
| `completed` | booked — `pnr`, `charged_amount`, `currency` are in the answer |
| `failed` | not booked — the money goes back; see `failure_reason` |
| `needs_attention` | a human at LetsFG is checking it — do **not** book again |

One traveller per call, with the details an airline checkout asks for: name,
date of birth, gender, nationality, email, phone with its country, residence
address (passport optional). A missing detail returns `missing_details` with
`missing_fields` and charges nothing. Never start a second booking for the
same trip while one is in progress — that would place a second hold.

## Multi-Passenger Search

Searching with multiple passengers works on both paths. Booking more than one
passenger in a single call is **Developer API only** — `book()` signed in with `letsfg auth`
books one passenger per call.

```python
# 2 adults + 1 child, round-trip, premium economy
flights = bt.search(
    "LHR", "JFK", "2026-06-01",
    return_date="2026-06-15",
    adults=2,
    children=1,
    cabin_class="W",  # W=premium, M=economy, C=business, F=first
    sort="price",
)

# passenger_ids will be ["pas_0", "pas_1", "pas_2"]
print(f"Passenger IDs: {flights.passenger_ids}")

# Developer API: book with details for EACH passenger. No unlock step.
booking = bt.book(
    offer_id=flights.cheapest.id,
    search_id=flights.search_id,
    passengers=[
        {"id": "pas_0", "given_name": "John", "family_name": "Doe", "born_on": "1990-01-15", "gender": "m", "title": "mr"},
        {"id": "pas_1", "given_name": "Jane", "family_name": "Doe", "born_on": "1992-03-20", "gender": "f", "title": "ms"},
        {"id": "pas_2", "given_name": "Tom", "family_name": "Doe", "born_on": "2018-05-10", "gender": "m", "title": "mr"},
    ],
    contact_email="john@example.com",
)
```

## Resolve Locations

Always resolve city names to IATA codes before searching:

```python
locations = bt.resolve_location("New York")
# [{"iata_code": "JFK", "name": "John F. Kennedy", "type": "airport", "city": "New York"}, ...]

# Use in search
flights = bt.search(locations[0]["iata_code"], "LAX", "2026-04-15")
```

## Working with Search Results

```python
flights = bt.search("LON", "BCN", "2026-04-01", return_date="2026-04-08", limit=50)

# Iterate all offers
for offer in flights.offers:
    print(f"{offer.owner_airline}: {offer.currency} {offer.price}")
    print(f"  Route: {offer.outbound.route_str}")
    print(f"  Duration: {offer.outbound.total_duration_seconds // 3600}h")
    print(f"  Stops: {offer.outbound.stopovers}")
    print(f"  Refundable: {offer.conditions.get('refund_before_departure', 'unknown')}")
    print(f"  Changeable: {offer.conditions.get('change_before_departure', 'unknown')}")

# Filter: direct flights only
direct = [o for o in flights.offers if o.outbound.stopovers == 0]

# Filter: specific airline
ba = [o for o in flights.offers if "British Airways" in o.airlines]

# Filter: refundable only
refundable = [o for o in flights.offers if o.conditions.get("refund_before_departure") == "allowed"]

# Sort by duration
by_duration = sorted(flights.offers, key=lambda o: o.outbound.total_duration_seconds)

# Cheapest offer
print(f"Best: {flights.cheapest.price} {flights.cheapest.currency}")
```

## Starlink Wi-Fi

Offers may carry `starlink`: `confirmed_all` / `confirmed_some` mean the carrier
has **fully** fitted that aircraft type; `likely_all` / `likely_some` mean the
rollout on that type is underway but incomplete. Segments carry `confirmed` or
`likely`.

Only `confirmed_*` is safe to state as fact — `likely_*` is a signal, not a
promise. Anything ending `_some` has at least one leg without it. An **absent**
field means no information, **not** an absence of Wi-Fi.

Full semantics: [docs/api-search.md](https://github.com/LetsFG/LetsFG/blob/main/docs/api-search.md#starlink-wi-fi).

## Error Handling

```python
from letsfg import LetsFG, LetsFGError
from letsfg.connectors.auth import BearerTokenError

bt = LetsFG()  # reads LETSFG_BEARER_TOKEN (or ~/.letsfg/config.json)

# Handle invalid locations
try:
    flights = bt.search("INVALID", "JFK", "2026-04-15")
except LetsFGError as e:
    if e.status_code == 422:
        # Resolve the location first
        locations = bt.resolve_location("London")
        flights = bt.search(locations[0]["iata_code"], "JFK", "2026-04-15")

# Handle booking (signed in with `letsfg auth` — no unlock step)
try:
    result = bt.book(
        offer_id=flights.cheapest.id, passengers=[...],
        contact_email="...", search_id=flights.search_id,
    )
    if result.get("error") == "missing_details":
        print(f"Ask the traveller for: {result['missing_fields']}")  # nothing charged
    elif result.get("error") == "payment_method_required":
        print(f"No card connected — {result['add_card_url']}")
    else:
        print(f"Started: {result['booking_ref']} — poll `booking_status(booking_ref)` (CLI: `letsfg booking <booking_ref>`)")
except BearerTokenError:
    print("Token missing or revoked — reconnect at https://letsfg.co/connect")
```

Developer API path adds `unlock()` before `book()`, and its own error modes:

```python
from letsfg import LetsFG, LetsFGError, PaymentRequiredError, OfferExpiredError

bt = LetsFG(api_key="letsfg_...")
try:
    booking = bt.book(offer_id=offer_id, search_id=search_id,
                      passengers=[...], contact_email="...")
except PaymentRequiredError:
    print("Top up at https://letsfg.co/developers")
except OfferExpiredError:
    print("Offer expired — search again and book from the fresh results")
except LetsFGError as e:
    print(f"API error ({e.status_code}): {e.message}")
```

| Exception | HTTP Code | Cause |
|-----------|-----------|-------|
| `AuthenticationError` | 401 | Missing or invalid API key (Developer API) |
| `BearerTokenError` | 401 | Missing, expired or revoked Bearer token — run `letsfg auth` again |
| `PaymentRequiredError` | 402 | The account never topped up, or used its free searches (Developer API) |
| `OfferExpiredError` | 410 | Offer no longer available (Developer API) |
| `LetsFGError` | any | Base class for all API errors |

### Timeout and Retry Pattern

Full cloud search takes 8–10 s to first results (async polling). Use retry with backoff for transient errors:

```python
import time
from letsfg import LetsFG, LetsFGError

bt = LetsFG()

def search_with_retry(origin, dest, date, max_retries=3):
    """Retry with exponential backoff on rate limit or timeout."""
    for attempt in range(max_retries):
        try:
            return bt.search(origin, dest, date)
        except LetsFGError as e:
            if "429" in str(e) or "rate limit" in str(e).lower():
                wait = 2 ** attempt  # 1s, 2s, 4s
                print(f"Rate limited, waiting {wait}s...")
                time.sleep(wait)
            elif "timeout" in str(e).lower() or "504" in str(e):
                print(f"Timeout, retrying ({attempt + 1}/{max_retries})...")
                time.sleep(1)
            else:
                raise
    raise LetsFGError("Max retries exceeded")
```

### Rate Limits

| Endpoint | Rate Limit | Typical Latency |
|----------|-----------|------------------|
| Search | No hard limit (billing is the natural governor) | 8–10 s to first results |
| Resolve location | 120 req/min | < 1 s |
| Unlock | 20 req/min | 2–5 s |
| Book | 10 req/min | 3–10 s |

## Search Wide, Book Once

Searching is free, within search credits per account that refill over the day. There is
no booking fee, no transaction fee on top of the price you saw.
Compare before booking:

```python
# Search multiple dates (free) — compare before booking
dates = ["2026-04-01", "2026-04-02", "2026-04-03"]
best = None
for date in dates:
    result = bt.search("LON", "BCN", date)
    if result.offers and (best is None or result.cheapest.price < best[1].price):
        best = (date, result)

# Book only the winner
if best:
    date, result = best
    booking = bt.book(
        offer_id=result.cheapest.id, passengers=[...],
        contact_email="...", search_id=result.search_id,
    )
```

On the Developer API the same idea applies to the look-to-book allowance: 200
searches are free after every booking, so search every candidate, then book the
winner — the booking resets the allowance.

## Quick Start (CLI)

```bash
# Token: connect once through the MCP (see Authentication), then
export LETSFG_BEARER_TOKEN=eyJ...

# Search (1 adult, one-way, economy — defaults)
letsfg search GDN BER 2026-03-03 --sort price

# Multi-passenger round trip
letsfg search LON BCN 2026-04-01 --return 2026-04-08 --adults 2 --children 1 --cabin M

# Business class, direct flights only
letsfg search JFK LHR 2026-05-01 --adults 3 --cabin C --max-stops 0

# Machine-readable output (for agents) — includes search_id, needed for book
letsfg search LON BCN 2026-04-01 --json

# Book — no booking fee, no transaction fee on top of the price you saw; no unlock step. Holds the fare on
# your card and starts the LetsFG booking agent; prints the booking_ref to poll.
letsfg book off_xxx --search-id srch_xxx \
  --passenger '{"given_name":"John","family_name":"Doe","born_on":"1990-01-15","gender":"m","nationality":"GB","phone_number":"+447700900123","phone_country":"GB","address_line1":"1 Analytical Way","address_city":"London","address_postal":"N1 9GU","address_country":"GB"}' \
  --email john@example.com

# Resolve location
letsfg locations "Berlin"
```

### Search Flags

| Flag | Short | Default | Description |
|------|-------|---------|-------------|
| `--return` | `-r` | _(one-way)_ | Return date YYYY-MM-DD |
| `--adults` | `-a` | `1` | Adults (1–9) |
| `--children` | | `0` | Children 2–11 years |
| `--cabin` | `-c` | _(any)_ | `M` economy, `W` premium, `C` business, `F` first |
| `--max-stops` | `-s` | `2` | Max stopovers (0–4) |
| `--currency` | | `EUR` | Currency code |
| `--limit` | `-l` | `20` | Max results (1–100) |
| `--sort` | | `price` | `price` or `duration` |
| `--json` | `-j` | | Raw JSON output |

## All CLI Commands

| Command | Description | Cost |
|---------|-------------|------|
| `auth` | Connect at letsfg.co/connect (one tap, no card) and store the token — self-registers, PKCE + loopback redirect, opens a browser. `--no-browser` prints the URL | FREE |
| `search` | Search flights between any two airports, prints `search_id` | FREE |
| `locations` | Resolve city name to IATA codes | FREE |
| `book` | Start a booking for an offer from your search (`--search-id` required). Fare held on your card, captured on a real PNR; poll `booking_status(booking_ref)` (CLI: `letsfg booking <booking_ref>`) | No booking fee, no transaction fee |
| `me` | Show agent profile and usage stats | FREE |
| `unlock` | **RETIRED 2026-09-08** — prints the replacement and exits non-zero. There is no unlock step | — |
| `register` | **[Developer API only]** Register new Developer API key | FREE |

Every command supports `--json` for machine-readable output.

## Environment Variables

| Variable | Description |
|----------|-------------|
| `LETSFG_BEARER_TOKEN` | Token from `letsfg auth` (the connect flow). Takes priority over `~/.letsfg/config.json`. |
| `LETSFG_API_KEY` | Developer API key (look-to-book search + booking) |
| `LETSFG_BASE_URL` | API URL override (default: `https://letsfg.co`) |

## How It Works

1. **Search** — Free. Live fares from more than 200 airlines, in real time.
2. **Book** — `book()` / `letsfg book`. A LetsFG booking agent buys the ticket from the seller at the price shown (4–11 minutes; check it with `letsfg booking <booking_ref>`). If a booking fails, the money goes back. No unlock step.

The Developer API is a separate product with the same booking model. Search there is
**look-to-book**: 200 searches free after every booking you make, then blocks of 500 for $5.00
($0.01 each). Booking is `POST /flights/book` — the fare is held on the account's payment method and
taken only against a real PNR, with **no booking fee and no transaction fee** on top of the
price the search returned.

> Retired 2026-09-08: the `unlock` step (and its 1% / min $3 fee) no longer exists, and neither do
> the old onboarding routes. Both answer `410 Gone` naming their replacement. See
> <https://letsfg.co/developers/api/docs>.

---

## Also Available As

- **MCP Server**: `npx letsfg-mcp` — [npm](https://www.npmjs.com/package/letsfg-mcp)
- **JS/TS SDK**: `npm install letsfg` — [npm](https://www.npmjs.com/package/letsfg)
- **Try without installing**: [letsfg.co](https://letsfg.co) — search instantly in your browser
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
and the count resets to zero. Resolving a city name (`hotel_destinations`)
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

