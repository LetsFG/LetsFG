# MCP: connect an app or agent

Everything LetsFG does is on one MCP server: flight search, hotel search and booking both. Flight search returns live fares from more than 200 airlines, with each flight's on-time record. Hotel search returns bookable rates with one total price, free cancellation dates and rooms that can be reserved now and paid later.

It is the same server behind the official [ChatGPT app](https://chatgpt.com/plugins/plugin_asdk_app_6aafcdf439548191a43b4ed668fc4a9c), the [Claude directory](https://claude.ai/directory/letsfg) listing (verified by Anthropic) and the official [Perplexity plugin](https://www.perplexity.ai/plugins/connectors/letsfg). People planned more than 57,000 trips with AI on it in 2026.

| | |
|---|---|
| **Endpoint** | `https://letsfg.co/mcp` |
| **Transport** | Streamable HTTP: JSON-RPC 2.0 over `POST` |
| **Auth** | OAuth 2.1, authorization code with PKCE (`S256`), open Dynamic Client Registration |
| **Cost** | Connecting and searching are free. No sign-up form, no card to connect. |

There are two ways in:

- **You use a chat app** (ChatGPT, Claude, Perplexity, Cursor...): add the server and approve it once. See [Use it in a chat app](#use-it-in-a-chat-app).
- **You are building an app or an agent**: your users connect their LetsFG account to your app with OAuth, and your app calls the MCP tools with that user's token. Start at [Build your own client](#build-your-own-client).

One token per user covers flights and hotels. You don't need anything else: no API key, no second token, no other endpoint.

## Use it in a chat app

- **claude.ai / Claude Desktop:** LetsFG is in Claude's connector directory. Add it at [claude.ai/directory/letsfg](https://claude.ai/directory/letsfg).
- **Claude Code:** `claude mcp add --transport http letsfg https://letsfg.co/mcp`
- **ChatGPT:** LetsFG is an official ChatGPT app: add it from [its ChatGPT app page](https://chatgpt.com/plugins/plugin_asdk_app_6aafcdf439548191a43b4ed668fc4a9c), no URL to paste.
- **Perplexity:** LetsFG is an official Perplexity plugin: connect it from [its Perplexity plugin page](https://www.perplexity.ai/plugins/connectors/letsfg), no URL to paste. Perplexity needs a Pro or Max plan to connect plugins.
- **Grok:** + menu, **Add connector**, **Custom**, then paste `https://letsfg.co/mcp`.
- **Hermes Agent:** install it from the [Hermes Agent marketplace](https://hermes-agent.nousresearch.com/marketplace/letsfg).
- **Cursor, Windsurf and any other client with remote MCP + OAuth:** add `https://letsfg.co/mcp`. See [Cursor](quickstart-cursor.md) and [Windsurf](quickstart-windsurf.md).

Approving the connection opens `letsfg.co/connect`. The person signs in with their e-mail and taps **Approve**.

## Build your own client

### 1. Register your app (once)

```bash
curl -X POST https://letsfg.co/developers/api/oauth/register \
  -H "Content-Type: application/json" \
  -d '{
    "client_name": "My Travel App",
    "redirect_uris": ["https://myapp.example.com/letsfg/callback"],
    "grant_types": ["authorization_code", "refresh_token"],
    "response_types": ["code"],
    "token_endpoint_auth_method": "none"
  }'
# → {"client_id": "lfg_client_...", ...}
```

Keep the `client_id`. A server-side app can ask for `"token_endpoint_auth_method": "client_secret_basic"` instead and gets a `client_secret`.

### 2. Send the user to approve

Make a PKCE verifier and its `S256` challenge, then open:

```
https://letsfg.co/connect?response_type=code
  &client_id=lfg_client_...
  &redirect_uri=https://myapp.example.com/letsfg/callback
  &scope=flights:search flights:book hotels:search hotels:book profile:read
  &state=<random>
  &code_challenge=<S256 challenge>
  &code_challenge_method=S256
```

The user signs in and approves. LetsFG redirects to your `redirect_uri` with `?code=...&state=...`.

### 3. Get the tokens

```bash
curl -X POST https://letsfg.co/developers/api/oauth/token \
  -d grant_type=authorization_code \
  -d code=<code> \
  -d redirect_uri=https://myapp.example.com/letsfg/callback \
  -d client_id=lfg_client_... \
  -d code_verifier=<verifier>
# → {"access_token": "lfg_at_...", "refresh_token": "...", "expires_in": 3600, ...}
```

- The **access token** lasts 1 hour.
- The **refresh token** does not expire, but it rotates: every refresh returns a new one. Store it and always use the newest.

```bash
curl -X POST https://letsfg.co/developers/api/oauth/token \
  -d grant_type=refresh_token \
  -d refresh_token=<refresh token> \
  -d client_id=lfg_client_...
```

### 4. Call the tools

Every call is a JSON-RPC `POST` to `https://letsfg.co/mcp` with the user's access token:

```bash
curl -X POST https://letsfg.co/mcp \
  -H "Authorization: Bearer lfg_at_..." \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call",
       "params":{"name":"search_flights",
                 "arguments":{"origin":"LON","destination":"BCN","date_from":"2027-03-15"}}}'
```

- `initialize` and `tools/list` work as in any MCP server. `tools/list` gives every tool with its full input schema.
- The answer is the text in `result.content`. Most answers are JSON. Result lists and booking updates can open with a ```` ```diff ```` block: a ready-made summary for the person, meant to be shown as it is, with the details after it.
- A request with a missing or expired token gets `401` with `WWW-Authenticate: Bearer resource_metadata="https://letsfg.co/.well-known/oauth-protected-resource/mcp"`. Refresh the token and send the request again.

Discovery documents, if your OAuth library wants them:

- Protected resource (RFC 9728): `https://letsfg.co/.well-known/oauth-protected-resource/mcp`
- Authorization server (RFC 8414): `https://letsfg.co/developers/api/.well-known/oauth-authorization-server`

## Flights

1. `search_flights` with `origin`, `destination` (IATA airport or city codes; `find_airports` turns a name into codes) and `date_from`. Add `return_from` for a round trip, and `adults`/`children` for more people. It returns a `search_id`.
2. `get_flight_results` with the `search_id`. Call it again while the search is still running. Each offer has an `offer_id` and its full price.
3. `book_flight` with `search_id`, `offer_id` and `passengers`: every traveller's full name, date of birth, gender, nationality, e-mail, phone and address. No passport is needed to start: if the trip needs one, LetsFG asks the traveller for it on a secure letsfg.co page after they have paid. A traveller already saved on the account can be booked by name alone. Offers expire after about 15 minutes, so book from a fresh search.
   Use the traveller's real details: the airline sends the e-ticket to that e-mail and checks the name against the passport. Placeholder data makes the booking fail.
4. `get_flight_booking` with the `booking_ref`, every 20 to 30 seconds, until `completed` (the airline's booking reference is in the answer) or `failed`.

Also there: `search_flights_flexible_dates`, `search_multi_city_flights`, `explore_destinations` (where to go when the place is open: "somewhere warm in January"), `get_flight_details` (each leg, aircraft, on-time record), `stop_flight_booking`, `answer_booking_question` (a question the booking is waiting on, such as a higher price).

Trips made of separate tickets are marked as such in the results.

## Hotels

1. `search_hotels` with `location` (a city, an area or a landmark), `checkin` and `checkout`. Add `adults`, `children` and filters (stars, price, amenities, free cancellation...). `resolve_hotel_city` helps when a place name could mean two cities.
2. `get_hotel_results` with the `search_id`. A hotel search takes about a minute; call again until it is done. Each rate carries a `booking_handle`.
3. `get_hotel_details` (optional) for one hotel's rooms, rates and cancellation terms.
4. `book_hotel` with the chosen rate's `booking_handle`, **unchanged**, plus `guests`, `email` and `phone`.
5. `get_hotel_booking` with the `booking_job_id` until `status` is `succeeded` or `failed`.

`cancel_hotel_booking` cancels a refundable stay before its free-cancellation date, and everything paid goes back. The guest confirms the cancellation by e-mail. Each rate says before booking whether it is refundable and until when.

### Reserve now, pay later

Some refundable rooms can be reserved without paying: no payment, no card, no deposit. The hotel books the room in the guest's name at the price shown, and that price does not go up while the reservation lasts.

- Search with `reserve_now_pay_later: true` to keep only these rooms. Their offers carry `pay_later_until`, the last day to pay.
- Book the rate with `book_hotel` as usual. On the review the guest presses **Book now, pay by &lt;day&gt;** and sees the total and the last day to pay first.
- Until they pay, they can cancel at no cost. If they have not paid by that day, LetsFG cancels the room and nothing is owed.
- A reserved room counts as a booking for the [24-hour rule](#how-a-booking-is-paid-and-approved) between a flight and a hotel.

### When the price drops

While a refundable stay can still be cancelled for free and LetsFG has not yet paid the hotel, LetsFG may keep checking its price. If the same room, with the same meals and free cancellation until at least the same date, gets cheaper, LetsFG can book it again at the lower price and give part of the saving back to the guest's card. A reserved, unpaid room simply costs less. The guest is told by e-mail. There is nothing to call. Terms: [letsfg.co/en/terms](https://letsfg.co/en/terms#hotel-price-drop).

## Price watch

`watch_price` follows the price of a flight trip or a hotel stay the traveller is not ready to book. LetsFG sends no e-mail and does not check on its own: `check_price` checks any price older than about 10 hours again and says when one got cheaper. Run it from a daily scheduled task in the assistant; the answer of `watch_price` carries the prompt to schedule.

## How a booking is paid and approved

`book_flight` and `book_hotel` never take money by themselves.

1. The call answers `confirmation_required`. The traveller reviews the booking in the chat and approves it; some bookings are approved from an **Approve** e-mail LetsFG sends instead.
2. They pay on `letsfg.co`, by card, Apple Pay or Google Pay. The card details never reach you or LetsFG. If the answer carries a `pay_url` or an `add_card_url`, show it to them.
3. LetsFG books with the airline or hotel. If the price went up in the meantime, the traveller is asked first. If the booking fails, they get a full refund.

Other answers you can get from a booking call:

| Answer | Meaning |
|---|---|
| `setup_required` / `missing_fields` | A traveller detail is missing. `still_needed` says which. Send them and call again. |
| `invalid_fields` | A detail is wrong. Each one has a `reason`. |
| `payment_method_required` | The traveller still has to pay. Show them the letsfg.co link in the answer (`add_card_url` or `pay_url`). |
| `booking_started` | This trip was already approved a moment ago. It is not started twice. |

Booking states (`get_flight_booking` / `get_hotel_booking`):

| State | Meaning |
|---|---|
| `awaiting_approval` | The traveller has not approved and paid yet. |
| `approval_expired`, `not_started` | Nothing was booked. |
| `booking_in_progress` | Flights: booking now (4 to 11 minutes). A hotel books within a few minutes of approval. |
| `completed` / `succeeded` | Booked. The confirmation is in the answer. |
| `failed` | Not booked, and the traveller gets a full refund. The reason is in the answer. |
| `needs_attention` / `attention` | A person at LetsFG is checking it. Don't book the same trip again. |

Whole trips: a flight and a hotel are always two separate bookings. Once one is booked, the other for overlapping dates can be booked 24 hours later (EU package-travel law). The answer says when.

## All tools

| Area | Tools |
|---|---|
| Flights | `find_airports`, `search_flights`, `search_flights_flexible_dates`, `search_multi_city_flights`, `get_flight_results`, `present_flight_options`, `get_flight_details`, `explore_destinations`, `present_destinations`, `find_deals` |
| Flight booking | `book_flight`, `get_flight_booking`, `answer_booking_question`, `stop_flight_booking` |
| Hotels | `resolve_hotel_city`, `search_hotels`, `get_hotel_results`, `present_hotel_options`, `get_hotel_details` |
| Hotel booking | `book_hotel`, `get_hotel_booking`, `cancel_hotel_booking` |
| Prices | `watch_price`, `check_price`, `book_from_link`, `open_shared_trip` |
| Account | `get_traveller_profile`, `edit_my_details`, `change_payment_method`, `get_search_allowance`, `add_preference`, `remove_preference`, `get_preferences` |

`tools/list` is the source of truth: it has each tool's full description and schema. A few tools there are marked `_meta.ui.visibility: ["app"]`. They drive the cards in Claude and ChatGPT, and you never need to call them.

## Limits

Searching is free. Each account has search credits that refill over the day; `get_search_allowance` shows what is left and when the next search is possible. Reading results, details and booking status never counts. Past the limit, a search answers with when it can run again.

## Apps with their own users (revenue share)

If your app brings its own users to LetsFG, you earn a share of what they book. It works through the same OAuth connection, with nothing extra in your calls:

1. [Join the affiliate program](https://letsfg.co/affiliates/join). It's free, and your own page arrives by e-mail straight away.
2. Open your page and press **Connect your app**. Give it your app's name and your redirect URI.
3. Use the `client_id` it shows you as your app's client (instead of registering one in step 1 above).

From then on, every booking made with your users' tokens is credited to your app, flights and hotels alike, for 12 months per person. A new domain? Connect it on the same page. Your own team's bookings don't count. What you earn and when it is paid: [Affiliate Terms](https://letsfg.co/affiliates/terms).

## Don't

- Don't scrape letsfg.co's pages or call its website routes (`/api/hotels/...` and the like) from your app. They are for the website, change without notice, and bookings made around the MCP are not credited to you. (The `letsfg` CLI and SDKs are fine: they use the same OAuth connection.)
- Don't ask the traveller for card details. They only ever pay on letsfg.co.
- The [Developer API](api-guide.md) (API keys, look-to-book billing) is a separate product for high-volume companies. You don't need it to build on LetsFG.
