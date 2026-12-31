# Cursor — 5-Minute Quickstart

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

Connect the remote MCP server once and Cursor's agent can search and book flights and hotels: live fares from more than 200 airlines and bookable hotel rates, some to reserve now and pay later. Nothing to install.

## Option A: Remote MCP with the connect flow — **recommended**

### 1. Add to Cursor MCP config

Create `.cursor/mcp.json` in your project root (or the global config):

```json
{
  "mcpServers": {
    "letsfg": {
      "url": "https://letsfg.co/mcp"
    }
  }
}
```

### 2. Approve the connection

Cursor prompts you to authenticate the server. The consent step opens <https://letsfg.co/connect>: tap **Approve**. No sign-up form and no card.

You pay on letsfg.co when you book, by card, Apple Pay or Google Pay. The card details never reach your AI or LetsFG. The connection carries the token for you.

### 3. Reload Cursor

Press `Ctrl+Shift+P` → `Developer: Reload Window`. LetsFG tools appear in the MCP panel.

### 4. Search

> Find me flights from Berlin to Lisbon on April 10

Search is free, within search credits per account that refill through the day (`get_search_allowance` shows what is left).

---

## Option B: Local MCP server (`npx letsfg-mcp`)

Use this only if you cannot use a remote server. It needs the token from the connect flow in its environment — either the one issued through the connect flow above, or one minted in the terminal with **`letsfg auth`**, which opens the same letsfg.co/connect page and writes `~/.letsfg/config.json`.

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

Reload the window. The local server sends every request to the letsfg.co server-side engine with your token — no local browsers.

---

## Option C: Paid Developer API — *not for agents*

The same remote URL also accepts a Developer API key in an `X-API-Key` header, from the separate, prepaid product at [letsfg.co/developers](https://letsfg.co/developers). It creates a billing account and blocks search until you fund it. See [Onboarding and Billing](api-onboarding.md) if you are building a commercial integration.

---

## Use in Agent mode

Cursor's Agent mode can chain LetsFG tools automatically:

> "I need to fly from San Francisco to Tokyo next month. Find the cheapest option, show me the details, and book it for me."

The agent will:
1. `resolve_location("San Francisco")` → SFO
2. `search_flights("SFO", "TYO", "2026-05-01")`, then `get_flight_results` for the late-landing split tickets
3. Present options with prices
4. Ask for the traveller's real details (name as on the passport, date of birth, gender, nationality, email, phone, address)
5. `book_flight` — you review the trip, approve it and pay on letsfg.co. If the booking fails, you get a full refund
6. `get_flight_booking` every 20–30 s until `completed` with the PNR (a booking takes 4–11 minutes)

## Troubleshooting

**`payment_method_required` with an `add_card_url` or `pay_url`** → the booking waits for the payment. Open the letsfg.co link in the answer.

**"TOKEN_REVOKED"** → a token from a retired sign-in. Remove and re-add the server.

**A `402` on search** → you are on the Developer API key (Option C), not the connect flow. Remove the `X-API-Key` header to use the free lane, or top up once ($5 or more) with `POST /agents/top-up` if the error is `top_up_required`. If the error is `search_allowance_exhausted`, book a flight (which resets the 200 free searches) or top up to buy a block.

**Tools not appearing** → Check `.cursor/mcp.json` is valid JSON. Reload window.

**"Cannot start Python"** -> the local server needs Node (`npx`); the remote MCP URL needs nothing installed

**Windows: `spawn npx ENOENT`** → Use full path: `"C:\\Program Files\\nodejs\\npx.cmd"`
