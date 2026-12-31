---
hide:
  - toc
---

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

<section class="docs-hero">
  <div class="docs-hero-inner">
    <p class="docs-kicker">Official LetsFG documentation</p>
    <h1>Search live fares from more than 200 airlines and bookable hotel rates, server-side at letsfg.co — and book. Free to connect, no card needed. Move to the Developer API for direct booking, hotels and volume access.</h1>
    <p class="docs-lead">LetsFG has two paths. Connect the MCP server at <code>letsfg.co/mcp</code> once — approving it at <code>letsfg.co/connect</code> takes one tap and needs no card — and search for free and book from ChatGPT, Claude, Perplexity, Cursor, Windsurf or the SDK. It is one step in the big assistants: LetsFG is an <a href="https://chatgpt.com/plugins/plugin_asdk_app_6aafcdf439548191a43b4ed668fc4a9c">official ChatGPT app</a>, is in <a href="https://claude.ai/directory/letsfg">Claude's connector directory</a> (verified by Anthropic) and is an <a href="https://www.perplexity.ai/plugins/connectors/letsfg">official Perplexity plugin</a>. People planned more than 57,000 trips with AI on LetsFG in 2026. If you want account-managed access, hotels, or billing controls, register on the developer surface at letsfg.co, top up $5 or more, and search and book with your developer key. Flight search there is look-to-book: 200 searches free after every booking.</p>
    <div class="docs-command"><span class="docs-command-prompt">$</span> pip install letsfg</div>
    <div class="docs-action-row">
      <a href="getting-started/" class="docs-button docs-button--primary">Get started</a>
      <a href="api-guide/" class="docs-button docs-button--ghost">Public API guide</a>
      <a href="https://letsfg.co/developers/api/docs" class="docs-button docs-button--ghost" target="_blank">Swagger</a>
      <a href="https://letsfg.co/en/developers" class="docs-button docs-button--ghost" target="_blank">Developers page</a>
    </div>
    <div class="docs-chip-row">
      <span class="docs-chip">Server-side search engine at letsfg.co</span>
      <span class="docs-chip">Canonical API at letsfg.co/developers/api</span>
      <span class="docs-chip">Free token from the connect flow, or look-to-book on the Developer API</span>
      <span class="docs-chip">CLI, SDK, and MCP</span>
    </div>
  </div>
</section>

## Two paths to LetsFG

LetsFG has two access paths — pick the one that matches your setup:

| Path | How | Speed | Search cost | Booking |
|------|-----|-------|-------------|---------|
| **MCP / SDK** (connect at [letsfg.co/connect](https://letsfg.co/connect)) | Server-side search + booking, flights and hotels; one-tap MCP consent, no card | 8–10 s to first results; longer to `completed`, longer again on a split | Free, within search credits | The traveller approves and pays on letsfg.co; the price shown is the total |
| **Developer API** ([letsfg.co/developers](https://letsfg.co/developers)) | Runs on our servers; top up $5 or more to open it | 2–5 s (discover) · 8–10 s to first results (full search) | Look-to-book: 200 free per booking, then $0.01 | `POST /flights/book` — fare held, taken only against a real PNR. No booking fee, no transaction fee |

**When to choose each:**
- Use **MCP / SDK** if you want free search and booking — add `https://letsfg.co/mcp` to your assistant and approve it once. Building an app or an agent: **[MCP: connect an app or agent](mcp.md)**. Then search for free, and book with `book_flight` / `book_hotel`. The traveller reviews the booking in the chat, approves it and pays on letsfg.co (some bookings are approved from an e-mail LetsFG sends). If a booking fails, they get a full refund.
- Use the **Developer API** if you're building a product or want account-level billing controls. Hotels work on either path. Look-to-book search (200 free after every booking, then $0.01), results in seconds, and `POST /flights/book` with no booking fee and no transaction fee.

---

## What travellers get

- **Live fares from more than 200 airlines**, with bags, cabin, refund rules and each flight's on-time record.
- **Hotels**, with free cancellation dates, meals, reviews and one total price.
- **Reserve now, pay later:** on selected refundable rooms, no payment, no card and no deposit today. Not paid by the date shown? The room is cancelled and nothing is owed.
- **Hotel price drops:** while a refundable stay can still be cancelled for free, LetsFG may move it to a lower price for the same room and give part of the saving back.
- **Price watch, flexible dates, multi-city trips** and "somewhere warm in January" searches.
- **Nothing booked without approval.** A higher price is always asked first, and a failed booking is refunded in full.

All of it is on the MCP. See [MCP: connect an app or agent](mcp.md).

## Pick your lane

<div class="docs-mode-grid">
  <article class="docs-mode-card">
    <p class="docs-card-kicker">MCP / SDK mode</p>
    <h2>Search free and book after a one-time connect</h2>
    <p>Add the MCP server at <code>letsfg.co/mcp</code> and approve it. The consent step opens <code>letsfg.co/connect</code>: one tap, no card. The traveller pays on letsfg.co when they book. All search runs server-side at letsfg.co — no local browsers required.</p>
    <ul class="docs-check-list">
      <li><code>search_flights</code>, <code>book_flight</code> and <code>get_flight_booking</code> over the MCP; <code>bt.search()</code> / <code>bt.book()</code> with the same token in <code>LETSFG_BEARER_TOKEN</code></li>
      <li>Search is free, within search credits per account that refill through the day</li>
      <li>Best for agents, chat apps and apps with their own users</li>
    </ul>
    <a href="getting-started/#option-a-free-search-and-booking-with-the-token-from-the-connect-flow" class="docs-text-link">Go to setup</a>
  </article>

  <article class="docs-mode-card">
    <p class="docs-card-kicker">Public developer API</p>
    <h2>Use the website-owned contract</h2>
    <p>Use this when you want managed cloud search, billing controls, the public OpenAPI contract, or hosted onboarding through letsfg.co.</p>
    <ul class="docs-check-list">
      <li>Register first and keep the returned <code>X-API-Key</code></li>
      <li>Top up $5 or more with <code>POST /agents/top-up</code>: it opens the account and stays on your balance</li>
      <li>Search is look-to-book: 200 free after every booking, then blocks of 500 for $5.00</li>
    </ul>
    <a href="api-guide/" class="docs-text-link">Go to public API guide</a>
  </article>
</div>

<div class="docs-callout">
  <strong>Important:</strong> the public developer API is not anonymous search. Search requests are rejected until the developer account has an API key and has topped up once ($5 or more). The money stays on the prepaid balance.
</div>

## Public API onboarding

<div class="docs-step-strip">
  <span class="docs-step">1. Register</span>
  <span class="docs-step-arrow">/</span>
  <span class="docs-step">2. Top up $5 or more</span>
  <span class="docs-step-arrow">/</span>
  <span class="docs-step">3. Search</span>
  <span class="docs-step-arrow">/</span>
  <span class="docs-step">4. Check account state</span>
</div>

The canonical public surfaces are:

- API root: [letsfg.co/developers/api](https://letsfg.co/developers/api)
- OpenAPI JSON: [letsfg.co/developers/api/openapi.json](https://letsfg.co/developers/api/openapi.json)
- Swagger UI: [letsfg.co/developers/api/docs](https://letsfg.co/developers/api/docs)

## Hotels

Hotels are live: real bookable inventory, every rate type (refundable and non-refundable), booked like a flight. Either credential reaches them: the token from the connect step or a Developer API key. Over the MCP some refundable rooms can also be [reserved now and paid later](mcp.md#reserve-now-pay-later). Start at [Hotels over the MCP](mcp.md#hotels), or [Hotels on the Developer API](hotels.md).

## Start from the right page

<div class="docs-resource-grid">
  <a class="docs-resource-card" href="getting-started/">
    <p class="docs-card-kicker">Start</p>
    <h3>Getting started</h3>
    <p>Install once, choose the correct mode, and run the first search without mixing local and public flows.</p>
  </a>

  <a class="docs-resource-card" href="api-guide/">
    <p class="docs-card-kicker">Contract</p>
    <h3>Public API overview</h3>
    <p>See the canonical URLs, the paid search lifecycle, and the exact pages to follow for onboarding, search, and errors.</p>
  </a>

  <a class="docs-resource-card" href="api-onboarding/">
    <p class="docs-card-kicker">Billing</p>
    <h3>Onboarding and billing</h3>
    <p>Register, top up to open the account, understand the look-to-book allowance, and rotate keys safely.</p>
  </a>

  <a class="docs-resource-card" href="api-search/">
    <p class="docs-card-kicker">Search</p>
    <h3>Search and results</h3>
    <p>Resolve locations, build search payloads, understand passenger IDs, and store the fields you actually need.</p>
  </a>

  <a class="docs-resource-card" href="api-errors/">
    <p class="docs-card-kicker">Ops</p>
    <h3>Errors and limits</h3>
    <p>Map account state to 401, 402, 403, 409, and 429 responses before you ship the paid API flow.</p>
  </a>

  <a class="docs-resource-card" href="openapi/">
    <p class="docs-card-kicker">Schema</p>
    <h3>OpenAPI and Swagger</h3>
    <p>Use the website-owned machine-readable schema instead of the old raw repository copy.</p>
  </a>

  <a class="docs-resource-card" href="packages/">
    <p class="docs-card-kicker">Tooling</p>
    <h3>Packages and SDKs</h3>
    <p>See what ships in the Python SDK, JS SDK, local MCP server, and remote MCP endpoint without mixing their search modes.</p>
  </a>

  <a class="docs-resource-card" href="agent-guide/">
    <p class="docs-card-kicker">Agents</p>
    <h3>AI agent guide</h3>
    <p>Build agents that use the Bearer token for free search and the Developer API when managed cloud access matters.</p>
  </a>

  <a class="docs-resource-card" href="cli-reference/">
    <p class="docs-card-kicker">CLI</p>
    <h3>CLI reference</h3>
    <p>Check command flags, environment variables, and how the CLI maps to local and public flows.</p>
  </a>
</div>
