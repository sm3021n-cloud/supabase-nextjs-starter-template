# MT5 bridge integration

The browser never receives broker credentials. Configure `MT5_BRIDGE_URL` and
`MT5_BRIDGE_TOKEN` on the Next.js server; the app sends authenticated requests
to the bridge from `/api/mt5`. The bridge must run against the intended MetaTrader
5 account and must validate the bearer token on every request.

Live mode also requires a signed-in Supabase user. If the bridge settings are
missing or the bridge is unavailable, live mode remains disconnected and live
orders cannot be submitted.

## Bridge API contract

Set `MT5_BRIDGE_URL` to the bridge API base path, including a trailing slash,
for example `https://mt5-bridge.example/api/`. The app uses these relative paths:

| Request | Expected response |
| --- | --- |
| `GET account` | `{"balance": 25000, "marginUsed": 1200, "equity": 25012.5}` (`equity` optional) |
| `GET positions` | `{"positions": [{"ticket": "123456", "symbol": "EURUSD", "side": "Buy", "volume": 0.1, "entryPrice": 1.08, "profit": 12.5}]}` |
| `GET quote?symbol=EURUSD` | `{"bid": 1.08, "ask": 1.0802, "changePct": 0.1}` (`changePct` optional) |
| `POST orders` | Accepts `{"symbol": "EURUSD", "side": "Buy", "volume": 0.1}` and an `Idempotency-Key` header; return a JSON result, optionally including `orderId` |
| `DELETE positions/123456` | Closes the identified open position; receives an `Idempotency-Key` header |

Set `MT5_ALLOWED_USER_IDS` to a comma-separated allowlist of Supabase user UUIDs.
All other users, including signed-in users, are denied live account access and
order submission. All allowlisted users use the single account configured on
the bridge; only allow trusted users unless the bridge independently maps
identities to separate broker accounts. Do not rely on obscurity or the
client-side mode switch as authorization.

Supported order sides are `Buy` and `Sell`; volume is in broker lots and is
limited to 100. Symbols must be uppercase letters, digits, dots, underscores,
or hyphens, 3–16 characters. The sample watchlist maps forex and crypto pairs
to common MT5 symbols, but broker suffixes and contract specifications differ.
Change the mappings in `components/landing/forex-terminal.tsx` to match the
connected broker before enabling live orders.

The bridge should independently enforce account permissions, market hours,
volume steps, margin, price limits, and broker-specific risk controls. It should
also make order submission idempotent and return explicit failures. The UI
requires confirmation before sending a live order, but that confirmation is not
a substitute for server-side risk controls. Live quotes and account values come
from MT5; the chart itself is illustrative, not historical market data.
