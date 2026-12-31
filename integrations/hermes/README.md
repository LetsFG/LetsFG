# LetsFG plugin for Hermes Agent

![LetsFG](assets/banner.png)

Search and book real flights and hotels from inside [Hermes Agent](https://hermes-agent.nousresearch.com). Ask for the cheapest way to London next Friday, a round trip with open dates, where you could fly in Europe on a long weekend, or a hotel you reserve now and pay for later. Then book it without leaving the chat.

[LetsFG](https://letsfg.co) searches live fares from more than 200 airlines, checks every airport in a city, tests separate tickets and prices the bags. A flight's details show its on-time record. Then it books the flight or room for you on your LetsFG account. People planned more than 57,000 trips with AI on LetsFG in 2026. It is also an official ChatGPT app and is in Claude's directory, verified by Anthropic.

What else it does:

- **Reserve now, pay later.** Selected refundable hotel rooms are reserved with no payment, no card and no deposit. Not paid by the date shown? The room is cancelled and you owe nothing.
- **Hotel price drops.** While a refundable stay can still be cancelled for free, LetsFG may move it to a lower price for the same room and give you part of the saving.
- **Price watch.** Ask it to follow a flight or a stay, and check it from a daily scheduled task.

One install ships `skills/letsfg/`, the workflow skill: how the search, shortlist and booking tools fit together, how to show LetsFG's result cards in a text chat, and the rules that keep a booking safe (book only what the traveller chose, one booking per trip, card details never in the chat).

## Install

```bash
hermes plugins install letsfg          # from the Hermes plugin catalog
hermes plugins enable letsfg
```

Later versions arrive with `hermes plugins update letsfg`.

### Sign in (once)

LetsFG signs in with OAuth 2.1 and Dynamic Client Registration. There is no API key, and nothing secret lives in this repository. The server itself (`https://letsfg.co/mcp`, Streamable HTTP) is added with one command, because a plugin cannot tell Hermes to sign in with OAuth:

```bash
hermes mcp add letsfg --url https://letsfg.co/mcp --auth oauth --connect-timeout 300
```

Hermes prints a letsfg.co link (and opens it when it can): approve access there. Press **Connect to Hermes Agent** to start fresh, or **I've connected before** to sign in by e-mail and bring your travellers and preferences. No card is needed to sign in. Keep `--connect-timeout 300`: it gives you five minutes on that page. Without it, `hermes mcp add` stops listening about 20 seconds after the page opens, and an approval after that is lost.

Hermes then lists the LetsFG tools and asks `Enable all N tools? [Y/n/select]`. `Y` is fine. Three of them (`booking_setup`, `get_flight_search_status`, `get_hotel_search_status`) exist only for LetsFG's in-app cards in clients such as claude.ai and ChatGPT, and the skill tells Hermes to leave them alone; to leave them out entirely, answer `select` and untick them.

Start a new Hermes session afterwards, or run `/reload-mcp` in an open one. Tokens are cached under `~/.hermes/mcp-tokens/` and refresh on their own. On a headless host, see Hermes' [OAuth over SSH guide](https://hermes-agent.nousresearch.com/docs/guides/oauth-over-ssh#mcp-servers).

## Try it

- "Find me the cheapest flight from Warsaw to London next Friday, back Sunday."
- "I have a week off in October. Where in Southern Europe can I fly from Berlin for a 4-night trip?"
- "Round trip Lisbon to New York, any 7 nights in November, cheapest dates."
- "A hotel in Paris for 12-14 November, two adults, breakfast included, under 400 EUR."
- "Two rooms in Rome for four adults, 3-6 December, near the Colosseum."
- "A hotel in Rome in April that I can reserve now and pay for later."
- "Watch this price and tell me when it drops."
- "Book option A for me."
- "Never show me red-eye flights."

## What happens when you book

Booking is real. Before anything is booked:

- **You choose.** The skill books only the offer you picked, at the price you saw.
- **You approve it on letsfg.co.** Hermes gives you a letsfg.co link to review and pay, or, for some bookings, LetsFG sends you an e-mail with an Approve button. Hermes cannot approve a booking for you.
- **Your card stays out of the chat.** You pay on letsfg.co, by card, Apple Pay or Google Pay.

Then LetsFG books it. If the price went up in the meantime, you are asked first. If the booking fails, you get a full refund. A flight booking takes 4 to 11 minutes, and Hermes relays the progress as it goes. Say "stop" while it runs and it stops, unless the seller has already been paid. A paid seat, an added bag or a higher price needs your yes too.

Hotel bookings work the same way. A refundable booking can be cancelled until its free-cancellation date: ask in the chat, confirm it from the e-mail, and everything you paid comes back.

The first booking for a new traveller needs the details an airline checkout asks for (name, date of birth, gender, nationality, contact, address). If the trip needs a passport, LetsFG asks you for it on letsfg.co after you have paid. Hermes asks you for them in the chat. They are saved on your LetsFG account, so next time a saved traveller is booked by name.

## Tools

Hermes exposes each tool as `mcp__letsfg__<tool>`. The server's own tool list is the source of truth; the main ones:

| Area | Tools | Access |
|---|---|---|
| Flights | `search_flights`, `search_flights_flexible_dates`, `search_multi_city_flights`, `get_flight_results`, `present_flight_options`, `get_flight_details`, `find_airports` | Read |
| Hotels | `search_hotels`, `get_hotel_results`, `present_hotel_options`, `get_hotel_details`, `resolve_hotel_city` | Read |
| Prices | `watch_price`, `check_price`, `find_deals`, `book_from_link`, `open_shared_trip` | Read |
| Destinations | `explore_destinations`, `present_destinations` | Read |
| Flight booking | `book_flight`, `answer_booking_question`, `stop_flight_booking` | **Write** |
| Flight booking status | `get_flight_booking` | Read |
| Hotel booking | `book_hotel`, `cancel_hotel_booking` | **Write** |
| Hotel booking status | `get_hotel_booking` | Read |
| Account | `get_traveller_profile`, `get_preferences` | Read |
| Account | `edit_my_details`, `change_payment_method`, `add_preference`, `remove_preference` | **Write** |

Bookings, hotel cancellations, and changes to saved traveller details and to the payment method are approved by the account's owner on letsfg.co or by e-mail, never by the assistant.

## Privacy and security

- Hosted-only connector: this folder is the whole plugin. It has no Python code, hooks or environment variables, and it does not update itself. Every tool call goes to `https://letsfg.co/mcp` over HTTPS.
- Access is scoped to the signed-in LetsFG account. Traveller details you give for a booking are stored on that account and used to book.
- Card details are never taken in the chat.
- Privacy policy: https://letsfg.co/en/privacy · Terms: https://letsfg.co/en/terms

## Troubleshooting

**No LetsFG tools in the session.** Run the sign-in command above, then start a new session. `hermes mcp test letsfg` should report the tools.

**`hermes mcp add` says "timed out after 30s", or the browser shows "This site can't be reached" after you approve.** Hermes stopped listening before you approved. Answer `n` to "Save config anyway?", then run the sign-in command above again, with `--connect-timeout 300`, and approve on the new page. (`hermes mcp login letsfg` only works once the server is saved.)

**`hermes mcp add` says "non-interactive environment".** It was run somewhere without a terminal (some desktop or agent-spawned shells). Answer `y` to save the config, then run `hermes mcp login letsfg`, which opens the sign-in anyway, and, if the entry was saved disabled, set `enabled: true` under `mcp_servers.letsfg` in `~/.hermes/config.yaml`.

**The Hermes log repeats `Portable MCP server 'letsfg' conflicts with native config; skipping`.** Harmless: Hermes uses your signed-in entry. Plugin 1.1.1 and older also declared the server, so Hermes found it twice each time it reloaded its config. Run `hermes plugins update letsfg` and restart Hermes.

**Tools fail with 401 or "unauthorized".** The sign-in lapsed. Run `hermes mcp login letsfg`, then start a new session.

**A booking asks you to pay.** Open the letsfg.co link it gives and pay there. The booking goes on by itself.

## Other clients

The same server works in any MCP client: add `https://letsfg.co/mcp` as a remote (Streamable HTTP) server with OAuth. Setup for agents: https://letsfg.co/for-agents

## Support

- E-mail: contact@letsfg.co
- Website: https://letsfg.co

## License

This folder (plugin manifests, skill and docs) is MIT licensed. The hosted LetsFG service and MCP server are separate and governed by the [LetsFG terms](https://letsfg.co/en/terms).
