# Architecture & Resilience Guide

> ### ⚠️ Agents: do not create a Developer API account
>
> Do **NOT** call `/developers/api/v1/agents/register`, and do **NOT** run
> `letsfg register`. That belongs to a separate, paid, prepaid-balance product
> for high-volume commercial integrations and creates a billing account you almost certainly do not want.
>
> To search and book flights, connect LetsFG as an MCP server at
> <https://letsfg.co/mcp>. Approving it opens
> <https://letsfg.co/connect>: one tap, no card. The traveller pays on letsfg.co when they book.
> See <https://letsfg.co/for-agents>.

Deep dive into how LetsFG's server-side search works: failure handling, caching strategies, and performance optimization. All search runs on letsfg.co infrastructure.

## Search Engine Architecture

When you call `bt.search()`, LetsFG asks its flight suppliers for live fares on your route and merges the answers. The fares come from more than 200 airlines.

```
Your application or agent  ->  LetsFG server  ->  flight suppliers
                               merge, deduplicate, sort
```

## Failure Handling

If a source does not answer, the search continues with the others and returns what they found.

The `FlightSearchResponse` includes a `source_tiers` field showing which sources contributed:

```python
result = bt.search("LHR", "BCN", "2026-06-01")
print(result.source_tiers)
```

### Handling Incomplete Data

When a source returns partial or malformed data:

1. **Missing prices** — Offers without valid prices are filtered out during merge
2. **Missing segments** — Offers without route information are dropped
3. **Wrong currency** — The engine normalizes all prices to the requested currency via live exchange rates
4. **Duplicate offers** — The deduplication engine identifies offers with the same route, timing, and price (within tolerance) and keeps only the best

```python
# Deduplication key: route + timing + airline
def _dedup_key(offer):
    segments = offer.outbound.segments
    return f"{segments[0].origin}-{segments[-1].destination}-" \
           f"{segments[0].departure[:16]}-{offer.owner_airline}"
```

## Caching and Rate Limit Strategy

### Rate Limit Handling

The LetsFG cloud API enforces per-agent rate limits:

| Endpoint | Rate Limit | Typical Latency |
|----------|-----------|------------------|
| Search | 60 req/min | 2-15s |
| Resolve location | 120 req/min | < 1s |
| Book | 10 req/min | 3-10s |

When rate limited (HTTP 429), use exponential backoff:

```python
import time
from letsfg import LetsFG, LetsFGError

bt = LetsFG()

def search_with_backoff(origin, dest, date, max_retries=3):
    for attempt in range(max_retries):
        try:
            return bt.search(origin, dest, date)
        except LetsFGError as e:
            if e.status_code == 429:
                wait = 2 ** attempt  # 1s, 2s, 4s
                time.sleep(wait)
            elif e.is_retryable:
                time.sleep(1)
            else:
                raise
    raise LetsFGError("Max retries exceeded")
```

### Designing a Caching Layer for Multi-User Applications

If you're building an application that serves multiple concurrent users, implement a caching layer between your users and the LetsFG API:

```python
import asyncio
import hashlib
import time
from letsfg import LetsFG

bt = LetsFG()

class FlightSearchCache:
    """In-memory cache for flight search results with TTL-based expiration."""

    def __init__(self, ttl_seconds: int = 300):
        self._cache: dict[str, tuple[float, dict]] = {}
        self._ttl = ttl_seconds
        self._locks: dict[str, asyncio.Lock] = {}

    def _cache_key(self, origin, dest, date, **kwargs):
        raw = f"{origin}:{dest}:{date}:{sorted(kwargs.items())}"
        return hashlib.md5(raw.encode()).hexdigest()

    async def search(self, origin, dest, date, **kwargs):
        key = self._cache_key(origin, dest, date, **kwargs)

        # Return cached result if fresh
        if key in self._cache:
            cached_time, cached_result = self._cache[key]
            age = time.time() - cached_time
            if age < self._ttl:
                return {**cached_result, "_cache": "hit", "_age_seconds": round(age)}

        # Deduplicate concurrent requests for the same search
        if key not in self._locks:
            self._locks[key] = asyncio.Lock()
        async with self._locks[key]:
            # Double-check after acquiring lock
            if key in self._cache:
                cached_time, cached_result = self._cache[key]
                if time.time() - cached_time < self._ttl:
                    return {**cached_result, "_cache": "hit"}

            # Execute actual search (server-side at letsfg.co)
            result = await asyncio.to_thread(bt.search, origin, dest, date)
            self._cache[key] = (time.time(), result)
            return {**result, "_cache": "miss"}

    def invalidate(self, origin=None, dest=None):
        """Remove cached entries. Call when you know prices changed."""
        if origin is None and dest is None:
            self._cache.clear()
            return
        to_remove = [
            k for k, (_, r) in self._cache.items()
            if (origin and r.get("origin") == origin)
            or (dest and r.get("destination") == dest)
        ]
        for k in to_remove:
            del self._cache[k]
```

#### Cache TTL Recommendations

| Use case | Recommended TTL | Rationale |
|----------|----------------|-----------|
| Real-time price display | 2-5 minutes | Airline prices change frequently |
| Price comparison dashboard | 10-15 minutes | Good balance of freshness and performance |
| Price tracking / alerts | 30-60 minutes | Alerts don't need second-level precision |
| Historical analysis | 24 hours | Trends over days, not minutes |

**Important: there is no unlock step on either lane any more.** `POST /bookings/unlock` was retired on 2026-09-08 and answers `410 Gone`. Both lanes now work the same way: a stale cached price never becomes a charge. If the fare went up by the time of booking you get a `price_change` question to accept or decline. Developer API: `POST /flights/book`. MCP: `book_flight`.

## Result Processing Pipeline

After all sources return, the engine processes results through several stages:

### 1. Merge

All offers from all successful providers are collected into a single list.

### 2. Currency Normalization

Offers come back in different currencies (EUR, USD, GBP, INR, etc.). The engine converts all prices to the requested currency using live exchange rates:

```python
await self._normalize_prices(all_offers, req.currency)
# Every offer now has a price_normalized field in the target currency
```

### 3. Deduplication

The same flight can appear from multiple sources (e.g., one flight returned by two suppliers). The engine deduplicates by route + time + airline, keeping the cheapest instance.

### 4. Virtual Interlining (Round-Trips)

For round-trip searches, the engine builds **cross-airline combinations** from one-way fares:

```
Outbound legs: Airline A LHR→BCN €25, Airline B LHR→BCN €30, Airline C LHR→BCN €35
Return legs:   Airline C BCN→LHR €28, Airline A BCN→LHR €32, Airline B BCN→LHR €27

Virtual interline combos:
  Airline A out + Airline B return = €52  ← cheapest combo
  Airline A out + Airline C return = €53
  Airline B out + Airline B return = €57
  ...
```

This can beat a single airline's round-trip fare. Such trips are separate tickets and are marked as such.

### 5. Airline-Diverse Selection

The final selection ensures you see the cheapest offer from each airline, not just the N cheapest overall:

```python
# Step 1: Pick cheapest per airline (guarantees diversity)
best_per_airline = {}
for offer in sorted_offers:
    airline = offer.owner_airline
    if airline not in best_per_airline:
        best_per_airline[airline] = offer

# Step 2: Fill remaining slots with overall cheapest
result = list(best_per_airline.values()) + remaining_cheapest
```

This prevents scenarios where all top results are from one airline.

## Performance Optimization

### Latency and Search Time

Full searches take 8–10 s to first results (determined by the slowest source). Use the discover endpoint for indicative pricing when 2–5 second results suffice:

```python
# Full search (8-10s to first results): best coverage
result = bt.search("LHR", "BCN", "2026-06-01")

# Discover endpoint (2-5s): indicative prices for up to 20 destinations
# Developer API only — see api-guide.md
```

### Parallel Requests

If your application serves multiple users, fan out their searches concurrently — they run independently:

```python
import asyncio
from letsfg import LetsFG

async def handle_multiple_users(requests):
    bt = LetsFG(api_key="letsfg_...")
    tasks = [
        asyncio.to_thread(bt.search, r["origin"], r["dest"], r["date"])
        for r in requests
    ]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    return [r for r in results if not isinstance(r, Exception)]
```

### Latency Breakdown

All search runs server-side and the sources run in parallel, so total search time is that of the slowest one, not the sum. Typical end-to-end: 8–10 s to first results to `completed`.

That terminal status is the point the *first pass* is done, not the point the offer set stops changing. The split-ticket probe is dispatched after it and merges in late; `split_ticket_pending` stays true until it does. Treat `completed` as "the fast path is finished", not as "nothing more is coming".

## Monitoring and Observability

### Inspecting Search Results

```python
result = bt.search("LHR", "BCN", "2026-06-01")

# Which sources contributed
print(result.source_tiers)

# Total offers before and after dedup
print(f"Total: {result.total_results} offers")

# Cheapest per airline
for summary in result.airlines_summary:
    print(f"  {summary.airline}: {summary.currency} {summary.cheapest_price}")
```
