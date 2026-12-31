# Claude — 5-Minute Quickstart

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

Add LetsFG once and Claude can search and book flights and hotels: live fares from more than 200 airlines, with each
flight's on-time record, and bookable hotel rates. Nothing to install.

## Option A: Claude's connector directory — **recommended**

### 1. Add the connector

**claude.ai / Claude Desktop:** LetsFG is in Claude's official connector directory, verified by Anthropic for
quality and security. Open **[claude.ai/directory/letsfg](https://claude.ai/directory/letsfg)** and add it. No URL to paste.
Once added, it works in the Claude phone app too.

**Claude Code:**

```bash
claude mcp add --transport http letsfg https://letsfg.co/mcp
```

### 2. Approve the connection

Click **Connect**. The consent step opens <https://letsfg.co/connect>: tap **Approve**. No sign-up form and no card.

You pay on letsfg.co when you book, by card, Apple Pay or Google Pay. The card details never reach your AI or LetsFG. The connection carries the token for you.

### 3. Search

> Find me the cheapest flight from London to Barcelona next Friday

> A hotel in Rome in April that I can reserve now and pay for later

> Watch this price and tell me when it drops

Search is free, within search credits per account that refill through the day (`get_search_allowance` shows what is left).

### 4. Book

> Book the 06:25 one for Ada Lovelace

Claude asks for the traveller's real details (name as on the passport, date of birth, gender, nationality, email, phone, address), then calls `book_flight` and shows you the trip to review. You approve it and pay on letsfg.co. If the price went up, you are asked first; if the booking fails, you get a full refund. A booking takes 4–11 minutes; Claude polls `get_flight_booking` until it reports `completed` with the airline's booking reference.

---

## Option B: Local MCP server (`npx letsfg-mcp`)

Use this only if your client cannot connect to a remote MCP server. It needs the token from the connect flow in its environment — either the one issued through the connect flow above, or one minted in the terminal with **`letsfg auth`**, which opens the same letsfg.co/connect page and writes `~/.letsfg/config.json`.

Open `Settings → Developer → Edit Config` or edit the file directly:

- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "letsfg": {
      "command": "npx",
      "args": ["-y", "letsfg-mcp"],
      "env": {
        "LETSFG_BEARER_TOKEN": "your_token"
      }
    }
  }
}
```

> **Windows `ENOENT` fix:** Replace `"npx"` with `"C:\\Program Files\\nodejs\\npx.cmd"`.

Restart Claude Desktop. The local server sends every request to the letsfg.co server-side engine with your token — no local browsers.

---

## Option C: Paid Developer API — *not for agents*

The same remote URL also accepts a Developer API key (`X-API-Key` header) from the separate, prepaid product at [letsfg.co/developers](https://letsfg.co/developers). It creates a billing account and blocks search until you fund it. See [Onboarding and Billing](api-onboarding.md) if you are building a commercial integration.

---

## What you can do

| Say this | What happens |
|----------|-------------|
| "Find flights from London to Barcelona next Friday" | `search_flights` → offers with prices; `get_flight_results` collects the late-landing split tickets |
| "What's the cheapest way to get from NYC to Tokyo?" | `find_airports` → `search_flights` |
| "Book the first one for Ada Lovelace" | `book_flight` → you review, approve and pay on letsfg.co → `get_flight_booking` until `completed` with a PNR |
| "Search hotels in Barcelona for Apr 1-5" | `search_hotels` → `get_hotel_results` → rooms + prices |
| "A hotel I can reserve now and pay later" | `search_hotels` with `reserve_now_pay_later` → rooms with a last day to pay. No card to reserve |
| "Watch this price" | `watch_price`, then `check_price` from a daily scheduled task |
| "Am I connected?" | `get_traveller_profile` → saved travellers |

## Troubleshooting

**`payment_method_required` with an `add_card_url` or `pay_url`** → the booking waits for the payment. Open the letsfg.co link in the answer.

**"TOKEN_REVOKED"** → a token from a retired sign-in. Disconnect and reconnect the connector.

**A `402` on search** → you are on the Developer API key (Option C), not the connect flow. Remove the `X-API-Key` header to use the free lane, or top up once ($5 or more) with `POST /agents/top-up` if the error is `top_up_required`. If the error is `search_allowance_exhausted`, book a flight (which resets the 200 free searches) or top up to buy a block.

**"Cannot start Python"** -> the local server needs Node (`npx`); the remote MCP URL needs nothing installed

**No tools showing** → Restart Claude Desktop. Check the MCP icon in the bottom-left.
