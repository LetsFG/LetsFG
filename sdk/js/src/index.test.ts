import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  LetsFG,
  LetsFGError,
  AuthenticationError,
  PaymentRequiredError,
  OfferExpiredError,
  ValidationError,
  ErrorCode,
  ErrorCategory,
  offerSummary,
  cheapestOffer,
  HOTEL_BOOKING_FINAL_STATUSES,
  type FlightOffer,
  type FlightSearchResult,
  type SearchOptions,
} from './index.js';

// ── Class instantiation ───────────────────────────────────────────────────

describe('LetsFG class', () => {
  it('instantiates with no config', () => {
    const client = new LetsFG();
    assert.ok(client instanceof LetsFG);
  });

  it('instantiates with explicit config', () => {
    const client = new LetsFG({ apiKey: 'letsfg_xxxx', timeout: 5000 });
    assert.ok(client instanceof LetsFG);
  });

  it('exposes expected methods', () => {
    const client = new LetsFG();
    assert.equal(typeof client.search, 'function');
    assert.equal(typeof client.unlock, 'function');   // kept, but retired — see below
    assert.equal(typeof client.book, 'function');
    assert.equal(typeof client.getBooking, 'function');
    assert.equal(typeof client.answerBooking, 'function');
    assert.equal(typeof client.bookAndWait, 'function');
    assert.equal(typeof client.resolveLocation, 'function');
    assert.equal(typeof client.me, 'function');
    assert.equal(typeof client.setupPayment, 'function');
  });

  it('exposes static register method', () => {
    assert.equal(typeof LetsFG.register, 'function');
  });
});

// ── register() sends an explicit User-Agent ─────────────────────────────────
// Every other request in this file goes through requestWithHeaders(), which
// sets User-Agent: LetsFG-js/0.1.0. register() builds its own bare fetch()
// call and used to skip that header entirely -- Node's fetch silently fills
// in "node" as a default, which happened not to trip Cloudflare's WAF, but
// relying on that undocumented runtime default is the same fragile pattern
// that broke the Python SDK's PFS auth flow the same week (missing UA ->
// Cloudflare error 1010). Assert it explicitly instead of implicitly.
describe('register()', () => {
  it('sets an explicit User-Agent header', async () => {
    const originalFetch = globalThis.fetch;
    let capturedHeaders: Record<string, string> | undefined;
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      capturedHeaders = init?.headers as Record<string, string>;
      return {
        ok: true,
        json: async () => ({ agent_id: 'agt_test' }),
      } as Response;
    }) as typeof fetch;

    try {
      await LetsFG.register('test-agent', 'agent@example.com');
    } finally {
      globalThis.fetch = originalFetch;
    }

    assert.ok(capturedHeaders, 'fetch was not called');
    assert.ok(capturedHeaders!['User-Agent'], 'no User-Agent header was sent');
    assert.notEqual(capturedHeaders!['User-Agent'], 'node');
  });
});

// ── search() sends the option names each lane reads ─────────────────────────
// The Bearer lane (/api/search, the website's route) reads `return_date`,
// `cabin`, `max_stops`, `sort_by`; the Developer API reads `return_from`,
// `cabin_class`, `max_stopovers`, `sort`. Each silently drops the other's
// names, so one shared body left cabin/stops/sort ignored on the Bearer lane
// and ran every API-key round trip as a one-way. Same cause as the MCP fix in
// #220; /api/search also ignores `limit`.
describe('search() option names per lane', () => {
  const options: SearchOptions = {
    returnDate: '2027-02-24', cabinClass: 'C', maxStopovers: 0, sort: 'duration', limit: 2,
  };

  async function capture(client: LetsFG): Promise<{ posts: Array<{ url: string; body: Record<string, unknown> }>; result: FlightSearchResult }> {
    const originalFetch = globalThis.fetch;
    const posts: Array<{ url: string; body: Record<string, unknown> }> = [];
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      if (init?.method === 'POST') posts.push({ url: String(url), body: JSON.parse(String(init.body)) });
      const payload = String(url).endsWith('/api/search')
        ? { search_id: 's1' }
        : { status: 'completed', search_id: 's1', offers: [1, 2, 3, 4, 5].map(n => ({ id: `o${n}`, price: n })) };
      return { ok: true, status: 200, json: async () => payload } as Response;
    }) as typeof fetch;
    try {
      const result = await client.search('BUD', 'LIS', '2027-02-17', options);
      return { posts, result };
    } finally {
      globalThis.fetch = originalFetch;
    }
  }

  it('Bearer lane: the names /api/search reads, and limit enforced client-side', async () => {
    const { posts, result } = await capture(new LetsFG({ bearerToken: 'tok', baseUrl: 'http://lfg.test' }));
    assert.equal(posts.length, 1);
    assert.ok(posts[0].url.endsWith('/api/search'));
    const body = posts[0].body;
    assert.equal(body.return_date, '2027-02-24');
    assert.equal(body.cabin, 'C');
    assert.equal(body.max_stops, 0);
    assert.equal(body.sort_by, 'duration');
    for (const ignored of ['return_from', 'cabin_class', 'max_stopovers', 'sort']) {
      assert.ok(!(ignored in body), `${ignored} is silently ignored by /api/search`);
    }
    assert.equal(result.offers.length, 2);
  });

  it('API-key lane: the names the Developer API reads', async () => {
    const saved = process.env.LETSFG_BEARER_TOKEN;
    delete process.env.LETSFG_BEARER_TOKEN;
    try {
      const { posts } = await capture(new LetsFG({ apiKey: 'letsfg_xxxx', baseUrl: 'http://lfg.test' }));
      assert.equal(posts.length, 1);
      assert.ok(posts[0].url.endsWith('/developers/api/v1/flights/search'));
      const body = posts[0].body;
      assert.equal(body.return_from, '2027-02-24');
      assert.equal(body.cabin_class, 'C');
      assert.equal(body.max_stopovers, 0);
      assert.equal(body.sort, 'duration');
      for (const ignored of ['return_date', 'cabin', 'max_stops', 'sort_by']) {
        assert.ok(!(ignored in body), `${ignored} is not a Developer API field`);
      }
    } finally {
      if (saved !== undefined) process.env.LETSFG_BEARER_TOKEN = saved;
    }
  });
});

// ── Input validation — auth guard ─────────────────────────────────────────

describe('auth guard', () => {
  it('unlock is retired: it throws locally and never reaches the network', async () => {
    // Retired 2026-09-08. It must throw for a caller WITH a key too — the point is that no
    // request is made at all, so the failure cannot be mistaken for an auth problem or a
    // transient 410 worth retrying.
    const client = new LetsFG({ apiKey: 'letsfg_xxxx_valid_looking_key' });
    await assert.rejects(
      () => client.unlock('offer_123'),
      (err: unknown) => {
        assert.ok(err instanceof LetsFGError);
        assert.match((err as LetsFGError).message, /retired|410/i);
        assert.match((err as LetsFGError).message, /book\(\)/);
        return true;
      },
    );
  });

  it('book on the Developer API refuses without a searchId rather than calling the old route', async () => {
    // Before 2026-09-08 searchId was ignored on this path and /bookings/book took an offer_id
    // alone. That route is gone; an offer is bookable only inside the search that produced it.
    const client = new LetsFG({ apiKey: 'letsfg_xxxx_valid_looking_key' });
    await assert.rejects(
      () => client.book('off_1', [{ given_name: 'A' } as never], 'a@b.c'),
      (err: unknown) => {
        assert.ok(err instanceof LetsFGError);
        assert.match((err as LetsFGError).message, /searchId is required/);
        return true;
      },
    );
  });

  it('book throws AuthenticationError when no API key', async () => {
    const client = new LetsFG({ apiKey: '' });
    await assert.rejects(
      () => client.book('offer_123', [], 'test@example.com'),
      (err: unknown) => err instanceof AuthenticationError,
    );
  });

  it('me throws AuthenticationError when no API key', async () => {
    const client = new LetsFG({ apiKey: '' });
    await assert.rejects(
      () => client.me(),
      (err: unknown) => err instanceof AuthenticationError,
    );
  });
});

// ── Error classes ─────────────────────────────────────────────────────────

describe('error classes', () => {
  it('LetsFGError carries statusCode and errorCode', () => {
    const err = new LetsFGError('test error', 503, {}, ErrorCode.SERVICE_UNAVAILABLE);
    assert.equal(err.statusCode, 503);
    assert.equal(err.errorCode, ErrorCode.SERVICE_UNAVAILABLE);
    assert.equal(err.errorCategory, ErrorCategory.TRANSIENT);
    assert.equal(err.isRetryable, true);
    assert.ok(err instanceof Error);
  });

  it('AuthenticationError sets correct category', () => {
    const err = new AuthenticationError('unauthorized');
    assert.equal(err.statusCode, 401);
    assert.equal(err.errorCode, ErrorCode.AUTH_INVALID);
    assert.equal(err.errorCategory, ErrorCategory.BUSINESS);
    assert.equal(err.isRetryable, false);
  });

  it('PaymentRequiredError detects declined vs required', () => {
    const required = new PaymentRequiredError('payment required');
    assert.equal(required.errorCode, ErrorCode.PAYMENT_REQUIRED);

    const declined = new PaymentRequiredError('payment declined');
    assert.equal(declined.errorCode, ErrorCode.PAYMENT_DECLINED);
  });

  it('OfferExpiredError is non-retryable', () => {
    const err = new OfferExpiredError('offer expired');
    assert.equal(err.statusCode, 410);
    assert.equal(err.isRetryable, false);
  });

  it('ValidationError defaults to INVALID_PARAMETER', () => {
    const err = new ValidationError('bad input');
    assert.equal(err.errorCategory, ErrorCategory.VALIDATION);
    assert.equal(err.errorCode, ErrorCode.INVALID_PARAMETER);
    assert.equal(err.isRetryable, false);
  });
});

// ── ErrorCode constants ───────────────────────────────────────────────────

describe('ErrorCode', () => {
  it('transient codes exist', () => {
    assert.ok(ErrorCode.SUPPLIER_TIMEOUT);
    assert.ok(ErrorCode.RATE_LIMITED);
    assert.ok(ErrorCode.SERVICE_UNAVAILABLE);
    assert.ok(ErrorCode.NETWORK_ERROR);
  });

  it('validation codes exist', () => {
    assert.ok(ErrorCode.INVALID_IATA);
    assert.ok(ErrorCode.INVALID_DATE);
    assert.ok(ErrorCode.INVALID_PASSENGERS);
  });

  it('business codes exist', () => {
    assert.ok(ErrorCode.AUTH_INVALID);
    assert.ok(ErrorCode.PAYMENT_REQUIRED);
    assert.ok(ErrorCode.OFFER_EXPIRED);
    assert.ok(ErrorCode.BOOKING_FAILED);
  });
});

// ── Utility functions ─────────────────────────────────────────────────────

describe('SearchOptions', () => {
  it('accepts departureTimeFrom and departureTimeTo', () => {
    const opts: SearchOptions = {
      departureTimeFrom: '06:00',
      departureTimeTo: '14:00',
    };
    assert.equal(opts.departureTimeFrom, '06:00');
    assert.equal(opts.departureTimeTo, '14:00');
  });

  it('works alongside other options', () => {
    const opts: SearchOptions = {
      adults: 2,
      cabinClass: 'C',
      departureTimeFrom: '08:00',
      departureTimeTo: '20:00',
      sort: 'price',
    };
    assert.equal(opts.adults, 2);
    assert.equal(opts.cabinClass, 'C');
    assert.equal(opts.departureTimeFrom, '08:00');
    assert.equal(opts.departureTimeTo, '20:00');
  });
});

function makeOffer(price: number, id = 'offer_1'): FlightOffer {
  return {
    id,
    price,
    currency: 'EUR',
    price_formatted: `EUR ${price.toFixed(2)}`,
    outbound: {
      segments: [{
        airline: 'FR', airline_name: 'Ryanair', flight_no: 'FR1234',
        origin: 'GDN', destination: 'BER',
        origin_city: 'Gdańsk', destination_city: 'Berlin',
        departure: '2026-06-10T06:00:00', arrival: '2026-06-10T07:30:00',
        duration_seconds: 5400, cabin_class: 'M', aircraft: 'B738',
      }],
      total_duration_seconds: 5400,
      stopovers: 0,
    },
    inbound: null,
    airlines: ['FR'],
    owner_airline: 'FR',
    bags_price: {},
    availability_seats: null,
    conditions: {},
    is_locked: false,
    fetched_at: '2026-06-01T12:00:00Z',
    booking_url: 'https://ryanair.com/book/GDN-BER',
  };
}

describe('offerSummary', () => {
  it('returns a non-empty string', () => {
    const summary = offerSummary(makeOffer(49.99));
    assert.ok(typeof summary === 'string' && summary.length > 0);
    assert.ok(summary.includes('49.99'));
    assert.ok(summary.includes('GDN'));
    assert.ok(summary.includes('BER'));
  });

  it('includes airline and stop count', () => {
    const summary = offerSummary(makeOffer(100));
    assert.ok(summary.includes('FR'));
    assert.ok(summary.includes('0 stop'));
  });
});

describe('cheapestOffer', () => {
  it('returns null for empty results', () => {
    const result = { offers: [] } as unknown as FlightSearchResult;
    assert.equal(cheapestOffer(result), null);
  });

  it('returns the lowest-price offer', () => {
    const offers = [makeOffer(120, 'a'), makeOffer(80, 'b'), makeOffer(200, 'c')];
    const result = { offers } as unknown as FlightSearchResult;
    const cheapest = cheapestOffer(result);
    assert.equal(cheapest?.id, 'b');
    assert.equal(cheapest?.price, 80);
  });

  it('handles single offer', () => {
    const result = { offers: [makeOffer(50, 'only')] } as unknown as FlightSearchResult;
    assert.equal(cheapestOffer(result)?.id, 'only');
  });
});

// ── Hotels: the live hold-then-capture contract (2026-09-14) ─────────────────
// Since 2026-09-11 POST /hotels/book reads expected_cost, currency and fx_rate; the retired deposit
// contract (expectedBalance) got a 422 on every call. And 'attention' is final: polling it only ran
// the clock out.
describe('hotels', () => {
  const OFFER = { session_id: 'sess_offer', combination_id_v2: 'c2hash', price: 183.4, currency: 'USD',
    fx_rate: 0.2741, expected_cost: 627.03 };
  const PARAMS = {
    sessionId: OFFER.session_id, hotelCode: 1234, combinationIdV2: OFFER.combination_id_v2,
    expectedPrice: OFFER.price, expectedCost: OFFER.expected_cost, currency: OFFER.currency, fxRate: OFFER.fx_rate,
    cityId: 141297, cityName: 'Warsaw, Poland', checkIn: '2026-11-10', checkOut: '2026-11-12',
    guests: [{ title: 'Mr', first_name: 'Jan', last_name: 'Kowalski' }],
    email: 'jan@letsfg.test', phone: '512345678',
  };

  function mockFetch(responses: Array<Record<string, unknown>>) {
    const calls: Array<{ url: string; method: string; body: Record<string, unknown> | null }> = [];
    const original = globalThis.fetch;
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      calls.push({ url, method: String(init?.method), body: init?.body ? JSON.parse(String(init.body)) : null });
      const data = responses[Math.min(calls.length - 1, responses.length - 1)];
      return { ok: true, status: 200, json: async () => data } as Response;
    }) as typeof fetch;
    return { calls, restore: () => { globalThis.fetch = original; } };
  }

  it('bookHotel sends the offer contract the API reads, and never expected_balance', async () => {
    const m = mockFetch([{ booking_job_id: 'hb_1', status: 'in_progress' }]);
    try {
      await new LetsFG({ apiKey: 'letsfg_xxxx_valid_looking_key' }).bookHotel({ ...PARAMS, idempotencyKey: 'k1' });
    } finally { m.restore(); }
    const body = m.calls[0].body!;
    assert.match(m.calls[0].url, /\/hotels\/book$/);
    assert.equal(body.expected_price, 183.4);
    assert.equal(body.expected_cost, 627.03);
    assert.equal(body.currency, 'USD');
    assert.equal(body.fx_rate, 0.2741);
    assert.equal(body.idempotency_key, 'k1');
    assert.ok(!('expected_balance' in body));
  });

  it('a PLN offer sends no fx_rate', async () => {
    const m = mockFetch([{ booking_job_id: 'hb_1', status: 'in_progress' }]);
    try {
      await new LetsFG({ apiKey: 'letsfg_xxxx_valid_looking_key' }).bookHotel({ ...PARAMS, currency: 'PLN', fxRate: null });
    } finally { m.restore(); }
    assert.equal(m.calls[0].body!.currency, 'PLN');
    assert.ok(!('fx_rate' in m.calls[0].body!));
  });

  it('a caller on the retired contract is told locally and nothing is sent', async () => {
    const m = mockFetch([{}]);
    const { expectedCost: _dropped, ...old } = PARAMS;
    try {
      await assert.rejects(
        () => new LetsFG({ apiKey: 'letsfg_xxxx_valid_looking_key' })
          .bookHotel({ ...old, expectedBalance: 600 } as never),
        (err: unknown) => {
          assert.ok(err instanceof LetsFGError);
          assert.match((err as LetsFGError).message, /expectedCost/);
          assert.match((err as LetsFGError).message, /retired/);
          return true;
        },
      );
    } finally { m.restore(); }
    assert.equal(m.calls.length, 0);
  });

  it('searchHotels asks for USD unless told otherwise', async () => {
    const m = mockFetch([{ hotels: [] }, { hotels: [] }]);
    try {
      const c = new LetsFG({ apiKey: 'letsfg_xxxx_valid_looking_key' });
      await c.searchHotels({ cityId: 1, cityName: 'Warsaw', checkIn: '2026-11-10', checkOut: '2026-11-12' });
      await c.searchHotels({ cityId: 1, cityName: 'Warsaw', checkIn: '2026-11-10', checkOut: '2026-11-12', currency: 'EUR' });
    } finally { m.restore(); }
    assert.equal(m.calls[0].body!.currency, 'USD');
    assert.equal(m.calls[1].body!.currency, 'EUR');
  });

  it('bookHotelAndWait stops at attention and never polls it again', async () => {
    const m = mockFetch([
      { booking_job_id: 'hb_1', status: 'in_progress' },
      { status: 'in_progress' },
      { status: 'attention', error: 'We are confirming', confirmation: 'ABC123' },
      { status: 'succeeded' },
    ]);
    let result: Record<string, unknown>;
    try {
      result = await new LetsFG({ apiKey: 'letsfg_xxxx_valid_looking_key' })
        .bookHotelAndWait({ ...PARAMS, pollIntervalMs: 1, maxWaitMs: 1000 });
    } finally { m.restore(); }
    assert.equal(result!.status, 'attention');
    assert.equal(result!.confirmation, 'ABC123');
    assert.equal(m.calls.length, 3, 'one book + two polls');
  });

  it('every final status is named once', () => {
    assert.deepEqual([...HOTEL_BOOKING_FINAL_STATUSES], ['succeeded', 'failed', 'attention']);
  });
});

// A declined card is said in the API's own words (2026-10-17). /api/agent-book answers a decline 402 in `message`
// (why, then the pay-another-way and change-card lines) with no `detail`, so the error read "API error (402)" and the
// CLI printed exactly that.
describe('book() on a declined card', () => {
  it('throws PaymentRequiredError carrying the decline message and the pay link', async () => {
    const originalFetch = globalThis.fetch;
    const answer = {
      error: 'payment_declined',
      message: 'Not booked - your Visa was declined for 412.30 EUR: there was not enough money on the card. Nothing was booked and nothing was charged.\nPay for this booking another way (any card, Apple Pay, Google Pay or Revolut Pay): https://letsfg.co/pay/b_1_3ds',
      decline_reason: 'insufficient_funds',
      pay_url: 'https://letsfg.co/pay/b_1_3ds',
      charged: 0,
    };
    globalThis.fetch = (async () => ({ ok: false, status: 402, json: async () => answer }) as Response) as typeof fetch;
    try {
      const client = new LetsFG({ bearerToken: 'tok', baseUrl: 'http://lfg.test' });
      await assert.rejects(
        client.book('wo_1', [{ given_name: 'Ada', family_name: 'Lovelace' } as never], 'ada@example.com', '', '', 'ws_1'),
        (e: unknown) => {
          assert.ok(e instanceof PaymentRequiredError);
          assert.equal(e.errorCode, ErrorCode.PAYMENT_DECLINED);
          assert.ok(e.message.includes('declined') && e.message.includes(answer.pay_url), e.message);
          assert.equal(e.response.pay_url, answer.pay_url);
          return true;
        },
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

// ── A Developer API account opens with its first top-up (2026-12-31) ────────
describe('top-up first', () => {
  const withFetch = async (status: number, body: unknown, run: () => Promise<unknown>) => {
    const real = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = (async () => { calls += 1; return new Response(JSON.stringify(body), { status }); }) as typeof fetch;
    try { await run(); } finally { globalThis.fetch = real; }
    return calls;
  };

  it('a refusal nested in detail reads as its sentence', async () => {
    const body = { detail: { error: 'top_up_required', message: 'Top up this account first ($5 or more).' } };
    await withFetch(402, body, () => assert.rejects(
      () => new LetsFG({ apiKey: 'letsfg_x' }).me(), (e: Error) => e.message === 'Top up this account first ($5 or more).'));
  });

  it('the card methods throw without calling the server', async () => {
    const client = new LetsFG({ apiKey: 'letsfg_x' });
    const calls = await withFetch(200, {}, async () => {
      await assert.rejects(() => client.connectPayment(), /Top up/);
      await assert.rejects(() => client.setupPayment(), /Top up/);
    });
    assert.equal(calls, 0);
  });
});
