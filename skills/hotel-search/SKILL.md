---
name: hotel-search
description: >-
  Search and book real hotel rooms through LetsFG. Returns bookable rates from live supplier
  inventory, refundable and non-refundable, with the price the guest actually pays. Some rooms can be reserved now and paid
  later. Use when
  the user asks to "find a hotel", "book a hotel", "find a room", "where should I stay in X",
  "hotels near Y", "book now, pay later", "cancel my hotel", or any accommodation query.
  Do NOT use for flights (use the flight-search skill), car rentals, or activities.
metadata:
  author: LetsFG - github.com/LetsFG
  version: '1.2.0'
---

# Hotel Search and Booking

Real, bookable hotel inventory through LetsFG. For a person, use the MCP at
`https://letsfg.co/mcp`: the guest approves and pays on letsfg.co.

**Reserve now, pay later (MCP).** Search with `reserve_now_pay_later: true` to keep the refundable rooms that
can be reserved with no payment, no card and no deposit. Their offers carry `pay_later_until`, the last day to
pay. Not paid by then? LetsFG cancels the room and nothing is owed. Say the total and that day before booking.

**Price drops (MCP).** While a refundable stay can still be cancelled for free and LetsFG has not yet paid the
hotel, LetsFG may move it to a lower price for the same room and give part of the saving back.

Guide: [docs/mcp.md](../../docs/mcp.md#hotels). The rest of this page is the SDK / Developer API path.

## Read this before your first call

**One credential covers flights and hotels.** The token from `letsfg auth` (one tap, no card) and a
**Developer API key** (`X-API-Key`) are both accepted. Use whichever you already hold. If you hold neither, do not register a billing account on someone's behalf
and do not fall back to scraping a hotel site — say so plainly to whoever asked.

**A Developer API key needs one top-up first.** Search and booking answer `402 top_up_required` until the
account has topped up $5 or more. The money stays on its balance.

**Every rate type is sold, refundable and non-refundable.** Each offer carries `refundable`
and, when it is refundable, `free_cancellation_until`. A non-refundable rate cannot be
cancelled for a refund once it is confirmed. Tell the guest which one they are booking before
you book — non-refundable rates are usually the cheapest, and that is the trade.

## How the money works

| Step | What happens | Charged |
|------|--------------|---------|
| Search | Nothing is held | Nothing |
| Book | The full `price` is **held**. LetsFG books the room and pays the supplier itself | Nothing yet |
| Hotel confirms | The money is taken | The `price` |
| Booking fails | The hold is released | Nothing |

Once a booking succeeds the guest owes the hotel nothing further.

`price` is the all-in total in the `currency` you searched in — USD unless you ask for another.
Nothing is added at booking.

## Workflow

```python
from letsfg import LetsFG
lfg = LetsFG(api_key="letsfg_...")      # the SDK's hotel methods take a Developer API key

# 1. Resolve the place name to a supplier city id
city = lfg.hotel_destinations("Warsaw")[0]

# 2. Search
stays = lfg.search_hotels(
    city_id=city["Id"], city_name=city["Name"],
    check_in="2026-11-10", check_out="2026-11-12", adults=2,
)
hotel = stays["hotels"][0]
offer = hotel["offers"][0]
# offer: price, currency, fx_rate, expected_cost, refundable, free_cancellation_until,
#        cancellation_policy, combination_id_v2, session_id

# 3. Book — asynchronous. book_hotel() returns a job; this helper polls for you.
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
if booking["status"] == "succeeded":
    print(booking["confirmation"], booking["total_price"], booking["currency"])

# 4. Cancel a refundable booking before free_cancellation_until — refunded in full
lfg.cancel_hotel(booking["confirmation"])
```

Over raw HTTP the same steps are `POST /api/v1/hotels/destinations`, `POST /api/v1/hotels/search`,
`POST /api/v1/hotels/book`, `GET /api/v1/hotels/booking/{booking_job_id}` and
`POST /api/v1/hotels/cancel`, with either credential.

MCP tools, in call order: `resolve_hotel_city` → `search_hotels` → `book_hotel` →
`get_hotel_booking` → `cancel_hotel_booking`.

## Critical rules

1. **Never book again while a booking job is running — poll it.** A retry with the same
   `idempotency_key` returns the existing job (`duplicate: true`) instead of booking twice; a
   new key is a new booking. If a call times out, poll the job.
2. **Booking is asynchronous.** `book_hotel` returns a `booking_job_id`, not a booking. Poll
   `get_hotel_booking` every ~20s until `status` is final:
   - `succeeded` — booked and paid: `confirmation`, `total_price` + `currency` (what the guest
     is charged), `refundable`, `free_cancellation_until`, `terms`.
   - `failed` — nothing was booked and the hold is released. Read `error`.
   - `attention` — the result could not be confirmed automatically and a person at LetsFG is
     checking it with the supplier. **Do not book
     again** and stop polling; the guest is e-mailed the outcome.
3. **Send `expected_price`, `expected_cost`, `currency` and `fx_rate` back verbatim** from the
   chosen offer. The booking is refused (`400 price_mismatch`) if they don't match or the
   supplier's price has moved, so a guest is never charged a price they did not agree to.
   There is no `expected_balance`.
4. **Name every guest.** `guests` needs one entry per person in the room, children included:
   adults first, then children in `child_ages` order (`Mr`/`Ms` is fine for a child). Fewer names
   than the searched party fails the booking before anything reaches the hotel; the hold is released.
5. **Use the guest's real email.** The confirmation goes there, and so does a message if the
   booking fails or needs checking. Names, phone and e-mail are validated before anything is held.
6. **Tell the guest whether the rate is refundable** before you book.
7. **A cancellation timeout is not a failure.** It drives a browser at the supplier and takes
   over a minute. Re-check before retrying.

## Error handling

| Status | Meaning | What to do |
|--------|---------|------------|
| `400 invalid_details` | A guest name, phone or e-mail was rejected (`invalid_fields` says which). Nothing held | Fix the details and call again |
| `400 price_mismatch` | Prices not copied verbatim from the offer | Send the offer's `price`, `expected_cost`, `currency` and `fx_rate` |
| `401` | Credential invalid, expired or revoked | Reconnect at https://letsfg.co/connect, or check the API key |
| `402` | No payment method connected, or the card declined the hold | Connect a card (needed to book). On a decline nothing was booked |
| `409` on cancel | The cancellation would cost money (non-refundable, or past `free_cancellation_until`) | Check the booking's `terms` |
| `504` | Supplier did not answer in time | If booking, poll the job — do NOT re-book |
| job `failed` | Rate gone, price moved, or the supplier declined | Read `error`; the hold was released. Search again |
| job `attention` | A person is confirming the outcome with the supplier | Do not re-book; the hold is kept, nothing charged |

## Links

- Hotels guide: <https://letsfg.co/developers/docs/hotels/>
- Agent guide: <https://letsfg.co/for-agents>
- Repo: <https://github.com/LetsFG/LetsFG>
