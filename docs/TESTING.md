# Testing Guide

This repository holds the Python SDK, the JS/TS SDK, the local MCP server, the ranking engine and the docs. The search and booking engine runs at letsfg.co and is tested there.

## Run the tests

```bash
cd sdk/python && pip install -e . && pip install pytest && pytest -m "not live"
cd sdk/js && npm install && npx tsc --noEmit && npm test
cd sdk/mcp && npm install && npx tsc --noEmit && npm test
```

All of them run offline. Tests marked `live` make real calls and are left out of CI.

## What CI checks

| Job | What it does | Blocks a merge? |
|---|---|---|
| `python-deterministic` | The Python tests, without `live` | Yes |
| `typescript-packages` | Type check and tests of the JS SDK and the MCP server | Yes |
| `test-coverage-gate` | A new source file needs a test file next to it | Yes |

For a rare exception, such as a change to configuration only, label the pull request `skip-test-gate`.

## Writing a change

- A change in behavior comes with a test that fails without it.
- A bug fix comes with the test that would have caught it.
- JS and MCP tests sit next to the source (`src/<file>.test.ts`). Python tests are in `sdk/python/tests/`.
- The MCP tests start the server as a subprocess and talk JSON-RPC to it, so they check what a client really sees.

## Trying an integration without real bookings

The [sandbox](api-sandbox.md) needs no key. It simulates search and booking with the same answers, states and timings as production, and you pick the outcome.
