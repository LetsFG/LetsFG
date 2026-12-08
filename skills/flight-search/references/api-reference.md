# LetsFG API Reference

> ### ⚠️ Agents: do not create a Developer API account
>
> Do **NOT** call `/developers/api/v1/agents/register` or
> `/developers/api/v1/agents/connect-payment`, and do **NOT** run
> `letsfg register` or `letsfg connect-payment`. Those belong to a separate,
> paid, prepaid-balance product for high-volume commercial integrations and
> create a billing account you almost certainly do not want.
>
> To search and book flights, connect LetsFG as an MCP server at
> `https://letsfg.co/mcp` and approve it — the consent at
> <https://letsfg.co/connect> is one tap and needs no card. Then search and book.
> See <https://letsfg.co/for-agents>.

Full endpoint details for the LetsFG flight search and booking API.

**Base URL:** `https://letsfg.co/developers/api/v1`

## Authentication

All endpoints (except `register`) require the `X-API-Key` header:

```
X-API-Key: trav_your_api_key
```

## Endpoints

### Register Agent

```
POST /api/v1/agents/register
```

No auth required.

```json
{
  "agent_name": "my-agent",
  "email": "agent@example.com"
}
```

**Response:**

```json
{
  "agent_id": "ag_xxx",
  "api_key": "trav_xxxxx..."
}
```

### Connect Payment

```
POST /api/v1/agents/connect-payment
```

```json
{
  "status": "connect_required",
  "connect_url": "https://letsfg.co/connect?dev=sess_abc123",
  "expires_in_seconds": 3600
}
```

Open `connect_url` in a browser once and save a card or Revolut Pay. **Nothing is charged to
connect.** Then choose how bookings are paid with `POST /agents/payment-setup` (`auto_card`,
`approve_card` or `balance`). Agents on the MCP do not use this — their card is saved on letsfg.co at
their first booking.

> `POST /api/v1/agents/setup-payment` was retired on 2026-09-08 with Stripe and answers `410 Gone`.

### Agent Profile

```
GET /api/v1/agents/me
```

Returns agent details, search count, booking count, payment status.

### Resolve Location

```
GET /api/v1/flights/locations/{query}
```

Example: `GET /api/v1/flights/locations/London`

**Response:**

```json
[
  {"iata_code": "LON", "name": "London", "type": "city"},
  {"iata_code": "LHR", "name": "Heathrow", "type": "airport", "city": "London"},
  {"iata_code": "LGW", "name": "Gatwick", "type": "airport", "city": "London"}
]
```

### Search Flights

```
POST /api/v1/flights/search
```

```json
{
  "origin": "LHR",
  "destination": "JFK",
  "date_from": "2026-04-15",
  "adults": 1,
  "children": 0,
  "infants": 0,
  "cabin_class": "M",
  "max_stopovers": 2,
  "currency": "EUR",
  "sort": "price",
  "limit": 20
}
```

**Optional fields:** `date_to`, `return_from`, `return_to` (for round-trip), `cabin_class` (M/W/C/F).

**Response:**

```json
{
  "search_id": "sea_xxx",
  "passenger_ids": ["pas_0"],
  "total_results": 47,
  "offers": [
    {
      "id": "off_xxx",
      "price": 189.50,
      "currency": "EUR",
      "airlines": ["British Airways"],
      "owner_airline": "British Airways",
      "outbound": {
        "segments": [
          {
            "airline": "British Airways",
            "flight_no": "BA178",
            "origin": "LHR",
            "destination": "JFK",
            "departure": "2026-04-15T09:00:00",
            "arrival": "2026-04-15T12:15:00",
            "duration_seconds": 27900
          }
        ],
        "route_str": "LHR → JFK",
        "total_duration_seconds": 27900,
        "stopovers": 0
      },
      "conditions": {
        "refund_before_departure": "allowed_with_fee",
        "change_before_departure": "allowed_with_fee"
      }
    }
  ]
}
```

### Book Flight

```
POST /api/v1/flights/book
```

```json
{
  "search_id": "srch_abc123",
  "offer_id": "off_def456",
  "idempotency_key": "your-own-unique-key",
  "contact_email": "traveller@example.com",
  "passengers": [{
    "given_name": "Adam",
    "family_name": "Kowalski",
    "born_on": "1990-04-11",
    "gender": "m",
    "email": "traveller@example.com",
    "phone_number": "+48501234567",
    "phone_country": "PL",
    "nationality": "PL",
    "passenger_type": "adult"
  }]
}
```

Answers `202` in seconds with a `booking_id`; the booking itself takes 4-11 minutes.

The connected Revolut method is **held, not charged**. A LetsFG booking agent buys the ticket and
the hold is captured **only against a real airline PNR**; a failed booking releases it. The offer
price already includes LetsFG's margin, so there is no booking fee and no transaction fee.

A missing detail answers `400 missing_fields` naming exactly what an airline checkout still needs,
before anything is charged. Always send an `idempotency_key`: a retry with the same key returns the
existing booking instead of opening a second hold.

### Poll a Booking

```
GET /api/v1/flights/bookings/{booking_id}
```

Poll until `terminal` is true: `completed` (with `pnr` and `charged_amount`), `failed` (hold
released, nothing charged) or `needs_attention` (a human at LetsFG is on it — do not book again).
While `booking_in_progress`, `question` may carry a seat map, a paid extra or a fare increase;
answer it with `POST /api/v1/flights/bookings/{booking_id}/answer`.

### Retired

`POST /api/v1/bookings/unlock` and `POST /api/v1/bookings/book` were retired on 2026-09-08 and
answer `410 Gone` naming their replacement. There is no unlock step on either lane any more.

## Agents and apps: the MCP

The endpoints above are the paid Developer API, a separate product. Agents and apps use the MCP at
`https://letsfg.co/mcp` with an OAuth token per user: `search_flights` → `get_flight_results` →
`book_flight` → `get_flight_booking`, and the same for hotels. Full guide:
[docs/mcp.md](../../../docs/mcp.md).

## Error Codes

| Error Code | Category | HTTP | Description |
|------------|----------|------|-------------|
| `SUPPLIER_TIMEOUT` | transient | 504 | Airline API didn't respond — retry |
| `RATE_LIMITED` | transient | 429 | Too many requests — wait and retry |
| `INVALID_IATA` | validation | 422 | Bad airport/city code — use resolve_location |
| `INVALID_DATE` | validation | 422 | Date in wrong format or in the past |
| `OFFER_EXPIRED` | business | 410 | Offer no longer available — search again |
| `PAYMENT_REQUIRED` | business | 402 | No card on file — Developer API: `POST /agents/connect-payment`, open the link; MCP: `add_card_url` → https://letsfg.co/connect |
| `FARE_CHANGED` | business | 409 | The fare moved at checkout — answer the `price_change` question |
| `ALREADY_BOOKED` | business | 409 | Duplicate (idempotency_key matched) |

## Discovery

| Endpoint | URL |
|----------|-----|
| OpenAPI/Swagger | https://letsfg.co/developers/api/docs |
| Agent discovery | https://letsfg.co/developers/api/.well-known/ai-plugin.json |
| Agent manifest | https://letsfg.co/developers/api/.well-known/agent.json |
| LLM instructions | https://letsfg.co/developers/api/llms.txt |
| MCP (Streamable HTTP) | https://letsfg.co/mcp |
