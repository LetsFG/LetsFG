# Building AI Agents with LetsFG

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

Guidelines for building autonomous AI agents that search, evaluate, and book flights. Works with OpenClaw, Perplexity Computer, Claude, Cursor, Windsurf, and any MCP-compatible agent framework.

> 🎬 **[Watch the demo](https://github.com/LetsFG/LetsFG#demo-lfg-vs-default-agent-search)** — side-by-side comparison of default agent search vs LetsFG.

## Search

All search runs server-side at letsfg.co. Connect once through the hosted MCP (approving it at <https://letsfg.co/connect> takes one tap and needs no card) and every call carries your token — or use a prepaid Developer API key.

```python
# SDK search with the token from `letsfg auth` — server-side, 8-10 s to first results
from letsfg import LetsFG
bt = LetsFG()  # uses LETSFG_BEARER_TOKEN from environment
result = bt.search("LHR", "JFK", "2026-06-01")

# Developer API - look-to-book search, direct booking, hotels
bt = LetsFG(api_key="letsfg_...")
result = bt.search("LHR", "JFK", "2026-06-01")
```

**When to use the MCP (the token from the connect flow):** This is the agent and app path — search and booking, flights and hotels. Guide: [MCP: connect an app or agent](mcp.md). Connect LetsFG as an MCP server at `https://letsfg.co/mcp`; approving it opens <https://letsfg.co/connect>: one tap, no card. The card is asked for at the first booking, in a 0.00 Revolut setup (any card, or Revolut Pay / Google Pay — no Revolut account needed). Nothing is charged until a booking is made. 8–10 s to first results per search. The SDK and CLI read the same token from `LETSFG_BEARER_TOKEN`.

**When to use Developer API:** Managed cloud search, billing controls, volume usage, and booking through `POST /flights/book`. Register at [letsfg.co/developers](https://letsfg.co/developers), then connect a Revolut method — nothing is charged to connect. Flight search is look-to-book: 200 searches free after every booking, then blocks of 500 for $5.00. No booking fee and no transaction fee on top of the price you saw.

### Hotels

Hotels are on the same MCP connection and the same token: `search_hotels` → `get_hotel_results` (about a minute) → `book_hotel` with the chosen rate's `booking_handle`, unchanged → `get_hotel_booking`. Searching needs no card. Booking works like a flight: the guest approves by e-mail, the full price is held on their card, and it is captured only once the hotel confirms; a failed booking releases it. Each rate says whether it is refundable and until when; show that before booking a non-refundable rate. See [MCP: hotels](mcp.md#hotels).

## Architecture

```
User request → Agent parses intent → Resolve locations → Search (MCP, free)
    → Filter & rank offers → Present to user → Book
        (MCP: book_flight / book_hotel — the traveller approves by e-mail, the price is held on the card;
         Developer API: POST /flights/book, then poll)
```

## Agent Best Practices

1. **Always resolve locations first.** City names are ambiguous — "London" could be LHR, LGW, STN, LCY, or LTN. Use `resolve_location()` to get IATA codes, then let the user confirm if multiple options exist.

2. **Search is free on the MCP.** Search multiple dates and variants freely, within the account's search credits. On the Developer API you get 200 free searches after every booking you make, so ordinary search-then-book traffic costs nothing — only a long run of searching without booking eats into a paid block.

3. **Book promptly.** On the MCP, offers expire ~15 minutes after search — book while it's still fresh, or search again. On the Developer API a search stays bookable for 6 hours, but fares move, so a stale offer is more likely to come back as a `price_change` question.

4. **Handle price changes gracefully.** Search prices are real-time snapshots. On BOTH lanes the fare is only *held* on the card; the hold is captured once a real PNR exists and released if the booking fails, so a moved price never turns into a surprise charge. If the fare moves at checkout you get a `price_change` question to accept or decline — PFS reports it through `get_flight_booking`, the Developer API through `GET /flights/bookings/{id}` and `POST /flights/bookings/{id}/answer`. There is no unlock step on either lane any more.

5. **Map passenger IDs correctly.** Search returns `passenger_ids` (e.g., `["pas_0", "pas_1"]`). When booking with multiple passengers, each passenger dict must include the correct `id` from this list. The first adult gets `pas_0`, second gets `pas_1`, etc.

6. **Use REAL passenger details.** Airlines send e-tickets to the contact email. Names must match the passenger's passport or government ID. Never use placeholder data.

7. **Search is async, and `completed` is not the end.** The engine returns in 8–10 s to first results. Poll `get_flight_results` immediately and then every 2 s — do not sleep before the first poll, or you put a floor under a search that is already faster than it.

   A search reports `status: "completed"` **before its offer set stops growing**. The split-ticket probe runs two extra connector fan-outs and merges its result in afterwards, so the cheapest itinerary on the search is often one that does not exist yet at the moment the status turns terminal. The response carries `split_ticket_pending` (and `gf_enrich_pending` for the Google Flights enrich) while that is still inbound.

   **Keep polling while either flag is true.** Stopping at `completed` is how you silently discard the cheapest offer. Bound the wait — a flag that never clears must not hang your agent — and take whatever has landed when the bound expires. The official SDKs and the MCP server do this for you. Most searches never fire the probe at all, so the flags are usually already false on the first poll and this costs nothing.

## Handling Edge Cases

```python
from letsfg import LetsFG, LetsFGError

# Retry on expired offers. bt.book() dispatches to the PFS path
# (POST /api/agent-book, starts the booking and returns a booking_ref) if a
# Bearer token is set, otherwise to the Developer API (POST /flights/book,
# returns a booking_id to poll) — same call either way, no unlock step.
def resilient_book(bt, origin, dest, date, passenger, email, max_retries=2):
    for attempt in range(max_retries + 1):
        flights = bt.search(origin, dest, date)
        if not flights.offers:
            return None

        try:
            result = bt.book(
                offer_id=flights.cheapest.id,
                passengers=[passenger],
                contact_email=email,
                search_id=flights.search_id,  # required on both lanes
            )
            return result
        except LetsFGError as e:
            if e.is_retryable and attempt < max_retries:
                import time; time.sleep(2 ** attempt)
                continue
            raise

# On the PFS path, result is the STARTED booking: {"booking_ref": "...",
# "state": "booking_in_progress"}. The ticket takes 4-11 minutes. Poll
# POST /api/agent-book/status {"booking_ref": ...} every 20-30 s until state is
# "completed" (pnr + charged_amount), "failed" (hold released, nothing charged)
# or "needs_attention" (a human at LetsFG is on it - do NOT book again).
# Never start a second booking for the same trip while one is in progress.

# Compare prices across dates intelligently
def find_cheapest_date(bt, origin, dest, dates):
    """Search multiple dates (free) and return the cheapest option."""
    best = None
    for date in dates:
        try:
            result = bt.search(origin, dest, date)
            if result.offers and (best is None or result.cheapest.price < best[1].price):
                best = (date, result.cheapest, result.passenger_ids)
        except LetsFGError:
            continue  # Skip dates with no routes
    return best  # (date, offer, passenger_ids) or None
```

## Rate Limits and Timeouts

The API has rate limits to ensure fair usage and protect airline endpoints.

| Endpoint | Rate Limit | Timeout |
|----------|-----------|--------|
| Search (MCP) | Search credits per account that refill over the day (`get_search_allowance`) | 180s (airline APIs can be slow) |
| Search (API) | 60 req/min per agent | 30s |
| Resolve location | 120 req/min per agent | 5s |
| Book | 10 req/min per agent | 30s |

> **MCP search limit:** searching is free, within search credits per account that refill over the day. `get_search_allowance` shows what is left. Past the limit a search answers with when it can run again; honour it rather than retrying early. Reading results never counts.

### Calling LetsFG from your own code

Agents and apps call LetsFG over the MCP at `https://letsfg.co/mcp`, with an OAuth token per user: flights, hotels and booking. **[MCP: connect an app or agent](mcp.md)** has the OAuth flow, the JSON-RPC calls and the booking states. The letsfg.co website itself is for people (Cloudflare Turnstile); don't script it.


Handle rate limits and timeouts in production:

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
            if "rate limit" in str(e).lower() or "429" in str(e):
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

## Advanced Preference Evaluation

Rather than always picking the cheapest flight, score offers by weighted criteria:

```python
def score_offer(offer, preferences=None):
    """Score a flight offer by multiple criteria (lower = better).
    
    preferences: dict with weights, e.g.:
        {"price": 0.4, "duration": 0.3, "stops": 0.2, "airline_pref": 0.1}
    """
    prefs = preferences or {"price": 0.4, "duration": 0.3, "stops": 0.2, "airline_pref": 0.1}
    preferred_airlines = {"British Airways", "Delta", "United", "Lufthansa"}
    
    # Normalize factors (0-1 scale, lower is better)
    price_score = offer.price / 2000        # Normalize against $2000 baseline
    duration_hours = offer.outbound.total_duration_seconds / 3600
    duration_score = duration_hours / 24    # Normalize against 24h baseline
    stops_score = offer.outbound.stopovers / 3  # Normalize against 3 stops
    airline_score = 0 if any(a in preferred_airlines for a in offer.airlines) else 1
    
    return (
        prefs["price"] * price_score +
        prefs["duration"] * duration_score +
        prefs["stops"] * stops_score +
        prefs["airline_pref"] * airline_score
    )

# Usage: find best offer considering multiple criteria
flights = bt.search("LHR", "JFK", "2026-06-01", limit=50)
best = min(flights.offers, key=lambda o: score_offer(o, {
    "price": 0.3,      # Price matters, but not everything
    "duration": 0.4,    # Shortest travel time is priority
    "stops": 0.2,       # Prefer direct flights
    "airline_pref": 0.1 # Slight preference for known airlines
}))
print(f"Best overall: {best.airlines[0]} ${best.price} — {best.outbound.stopovers} stops")
```

## Data Persistence for Price Tracking

For agents that track prices over time or compare across sessions:

```python
import json
from datetime import datetime
from pathlib import Path

CACHE_FILE = Path("flight_price_history.json")

def load_price_history():
    if CACHE_FILE.exists():
        return json.loads(CACHE_FILE.read_text())
    return {}

def save_search_result(origin, dest, date, result):
    """Save search results for later comparison."""
    history = load_price_history()
    key = f"{origin}-{dest}-{date}"
    if key not in history:
        history[key] = []
    history[key].append({
        "searched_at": datetime.utcnow().isoformat(),
        "cheapest_price": result.cheapest.price if result.offers else None,
        "total_offers": result.total_results,
        "airlines": list(set(a for o in result.offers[:5] for a in o.airlines)),
    })
    CACHE_FILE.write_text(json.dumps(history, indent=2))

def get_price_trend(origin, dest, date):
    """Check if prices are rising or falling for a route."""
    history = load_price_history()
    key = f"{origin}-{dest}-{date}"
    entries = history.get(key, [])
    if len(entries) < 2:
        return "insufficient_data"
    prices = [e["cheapest_price"] for e in entries if e["cheapest_price"]]
    if prices[-1] < prices[0]:
        return f"falling (${prices[0]} → ${prices[-1]})"
    return f"rising (${prices[0]} → ${prices[-1]})"
```
