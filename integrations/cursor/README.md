# LetsFG for Cursor

Search and book flights and hotels from Cursor's chat.

This plugin connects Cursor to the LetsFG MCP server at `https://letsfg.co/mcp`.

## What it does

**Flights**
- Live fares from more than 200 airlines, with bag prices and each flight's on-time record.
- Checks every airport in both cities, and separate tickets when they are better (always marked as such).
- Flexible dates, multi-city trips and "somewhere warm in January".

**Hotels**
- Live rates with the total price, rooms, reviews and cancellation terms.
- **Reserve now, pay later** on selected refundable rooms: no payment, no card, no deposit. Not paid by the date shown? It is cancelled and you owe nothing.
- **Price drops:** while a refundable stay can still be cancelled for free, LetsFG may move it to a lower price for the same room and give you part of the saving.

**Price watch**
- Follow the price of a flight or a stay you are not ready to book.

**Booking**
- Nothing is booked until you approve it on letsfg.co, from the review LetsFG shows in the chat (some bookings send an e-mail instead).
- Payment happens on letsfg.co, outside the editor. Cursor never sees your card details. If a booking fails, you get a full refund.
- Flights and hotels are separate bookings, not a package.

## Install

Install **LetsFG** from the Cursor plugin marketplace. The repository's root `.cursor-plugin/marketplace.json` points Cursor to this folder. The first time a LetsFG tool runs, Cursor opens letsfg.co to sign you in. That's a one-tap consent, and no card is needed to search.

### Manual setup

Add this to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global):

```json
{
  "mcpServers": {
    "letsfg": {
      "type": "http",
      "url": "https://letsfg.co/mcp"
    }
  }
}
```

## Try it

- "Find me the cheapest way to fly from London to Milan next Friday. Check every airport and include a checked bag."
- "Find a 4-star hotel in Paris for two nights in mid-December for 2 adults, with the total price and free cancellation."
- "A hotel in Rome in April that I can reserve now and pay for later."
- "Which of these flights is usually on time?"

## What's in this folder

| File | Purpose |
|---|---|
| `.cursor-plugin/plugin.json` | Plugin manifest |
| `mcp.json` | Remote MCP server (`https://letsfg.co/mcp`, OAuth sign-in) |
| `assets/logo.png` | Logo |

No keys or tokens are bundled. Sign-in uses OAuth 2.1 with PKCE against letsfg.co.

## Links

- Website: https://letsfg.co
- For AI agents: https://letsfg.co/for-agents
- Contact: contact@letsfg.co

## License

MIT
