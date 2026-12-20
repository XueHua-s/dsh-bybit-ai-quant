# Architecture

This guide describes the implementation present in the repository (DSH Bundle `1.8.6` · Python Engine `0.5.5`), not a speculative future design.

Bybit AI Quant splits presentation and AI orchestration from deterministic risk evaluation and native exchange execution. The DeepSeek Harness (DSH) Host and browser Client run in TypeScript; market ingestion, historical backtesting, durable ledgers, risk vetoes, and isolated account owners run in Python backed by NautilusTrader `1.231.0`.

## System overview

```mermaid
flowchart TD
    UI["DSH Browser Panel (React / TypeScript)"] --> HOST["DSH Host (@bybit-quant/dsh-plugin)"]
    SKILLS["6 Bilingual DSH Skills & AI Research Team"] --> HOST
    HOST --> SANDBOX["Isolated Docker Sandbox (no network, digest-pinned)"]
    HOST --> SDK["Generated SDK (@bybit-quant/quant-api-client + Ajv)"]
    SDK --> CAP["Authenticated Loopback HTTP & Unix Capability Sockets"]
    CAP --> MKT["Public Market Engine (quant-engine)"]
    CAP --> PAPER["Native Paper Owner (quant-engine-paper)"]
    CAP --> DEMO["Demo Owner (quant-engine-demo)"]
    CAP --> TEST["Testnet Owner (quant-engine-testnet)"]
    CAP --> MAIN["Mainnet Owner (quant-engine-mainnet-owner)"]
    MKT --> DATA["Durable Ledger (quant-data: SQLite / PostgreSQL + Alembic)"]
    PAPER --> EXEC["NautilusTrader Execution (quant-execution)"]
    DEMO --> EXEC
    TEST --> EXEC
    MAIN --> EXEC
    EXEC --> RISK["Pure Risk Veto (quant-risk: Decimal arithmetic)"]
    EXEC --> STRAT["Deterministic Strategies & Portfolio (quant-strategies, quant-portfolio)"]
    EXEC --> DATA
    MKT --> BYBIT["Bybit V5 Public REST & WebSocket"]
    EXEC --> BYBITP["Bybit V5 Signed Account & Private WebSocket"]
```

## Monorepo boundaries

The repository is an Nx + pnpm + uv workspace with nine discoverable projects (`pnpm exec nx show projects`):

| Project | Path | Language | Responsibility |
| --- | --- | --- | --- |
| `@bybit-quant/dsh-plugin` | `apps/dsh-plugin` | TypeScript | DSH Host, browser dashboard client, tools, six bilingual skills, OAuth/credential/backup/sandbox CLIs, and Cordis patch |
| `@bybit-quant/quant-contracts` | `packages/ts/quant-contracts` | TypeScript | Shared market, indicator, and cross-boundary DTO definitions |
| `@bybit-quant/quant-api-client` | `packages/ts/quant-api-client` | TypeScript | OpenAPI-generated engine and owner SDK with runtime validation (`createTradingReadClient`, `createDshApiClient`) |
| `quant-engine` | `python/apps/quant-engine` | Python | Long-running public market service, research CLI, native paper service, Demo/Testnet/Mainnet owners, and operator launchers |
| `quant-data` | `python/packages/quant-data` | Python | SQLAlchemy models, Alembic migrations (up to `0035_mainnet_proposal_timing`), SQLite backup/restore, and idempotent command/audit ledgers |
| `quant-risk` | `python/packages/quant-risk` | Python | Pure deterministic Decimal risk veto engine (exposure, reservations, loss/drawdown limits) with zero exchange or network access |
| `quant-execution` | `python/packages/quant-execution` | Python | NautilusTrader `1.231.0` backtest replay, isolated order-lifecycle sandboxes, and gated native adapters (`MIT AND LGPL-3.0-only`) |
| `quant-portfolio` | `python/packages/quant-portfolio` | Python | Deterministic target-exposure planning without exchange authority |
| `quant-strategies` | `python/packages/quant-strategies` | Python | Deterministic closed-candle, DCA, Ensemble, market-event, passive, and statistical-arbitrage strategy families |

Handwritten source files are kept under 500 lines each and use strict TypeScript (no `any`) or typed Python checked by Pyright and Ruff.

## Trust, credential, and execution boundaries

### Zero direct exchange writes in the DSH Host

The packed DSH Host JavaScript is checked by `pnpm bundle:check` to confirm it contains no Bybit order-mutation paths (`/v5/order/create`, `/v5/order/cancel`, `/v5/order/cancel-all`, `createOrder`, `cancelOrder`, `cancelAll`, `signedRequest`). `bybit_trade` previews order intent locally and returns `execution_authority_unavailable` when called with `dryRun: false`.

### Environment and credential separation

- New installations default to `env: testnet` and `aiBackgroundLoopEnabled: false`.
- Desktop OAuth connections store signing credentials in DSH's credential manager. Standalone terminal commands and native owners encrypt new credential files with AES-256-GCM, backed by macOS Keychain on macOS or an operator-supplied protected key file on headless hosts ([credential storage runbook](runbooks/credential-storage.md)).
- Default Host state paths are isolated per environment under `$DSH_HOME/bybit-quant/` (`demo/`, `testnet/` fallback when root files belong to another environment, and `live/`).
- Native account launchers (`quant-engine-bybit-owner`, `pnpm mainnet:owner`) pass credentials and individually approved actions to worker processes over separate inherited pipes or FIFOs rather than command-line arguments or Bundle patches.

### Untrusted data isolation

News headlines, Hacker News comments, GitHub repository source excerpts, READMEs, market feeds, and LLM responses are treated as untrusted data:

- **Repository source evidence** reads pinned commits and reports independent SHA-256 verification per source file, license, and notice.
- **AI Research Team** jobs run with read-only research access, persist reports beside the Host state file (`research-team/`), freeze the portfolio draft, and require an independent counterargument challenge before producing a terminal research proposal.
- **Generated JavaScript candidates** execute only through `sandbox:run` inside a network-disabled, read-only, non-root Docker container pinned to a specific Node.js image digest with bounded CPU, memory, PID, time, and stdout/stderr capture limits.

### Engine-owned risk admission and reconciliation

Native Paper, Demo, Testnet, and Mainnet owners enforce atomic admission before handing any durable command to NautilusTrader:

1. Verify account identity, exclusive database lease, reconciliation generation, and fresh market/funding timestamps.
2. Re-evaluate conservative Decimal gross exposure, existing positions, outstanding order reservations, venue margin tiers, leverage, and instrument precision/minimum notional rules against the active operator grant.
3. Persist an idempotent command keyed by the original client/request ID so interrupted dispatches reconcile safely on restart without duplicate orders.
4. For Mainnet, the scheduler starts disabled, the owner starts protected, wallet-transfer OAuth permissions are denied, the first real order requires local operator takeover, and unattended cycles may submit at most one bounded proposal per cycle from the owner's immutable reviewed strategy roster (with same-direction reduce-only IOC caps and no position reversal).

## OpenAPI contracts and observation API

Six versioned OpenAPI schemas under `contracts/openapi/` define the authenticated loopback read and control surfaces:

- `quant-engine.v1.json` — Public Testnet market snapshots, 50-level order books, trades, liquidations, instrument metadata, strategy catalog, and backtest performance.
- `quant-paper.v1.json` — Synthetic Nautilus paper session status, account/positions/orders/risk reads, and opt-in paper controls.
- `quant-demo.v1.json` — Isolated Demo owner status, signed account book, recent fills, history, and separate entry-control freeze/stop.
- `quant-testnet.v1.json` — Testnet reconciliation, strategy roster plans, bounded strategy requests/receipts, and separate entry-control freeze/stop.
- `quant-mainnet.v1.json` — Protected Mainnet reconciliation, proposal queue/veto status, reviewed roster proposals, and emergency stop controls.
- `quant-dsh.v1.json` — DSH Web Profile endpoints (`/api/v1/bybit/connect`, `/api/v1/agents/status`, `/api/v1/decisions`).

`createTradingReadClient` in `@bybit-quant/quant-api-client` supports paginated committed events (`events({ after: '0' })`) and Server-Sent Events (`Accept: text/event-stream`, `Last-Event-ID`), returning HTTP `409` on obsolete cursors.

## Storage, migrations, and observability

- **SQLite & PostgreSQL**: Engine services support both local SQLite databases and PostgreSQL (`--postgres-service`). `pnpm db:upgrade` creates a verified SHA-256 backup before applying Alembic migrations; `pnpm db:restore` verifies the receipt checksum into a new target path ([migration backup ADR](../sdd/reports/ADR_MIGRATION_BACKUP.md)).
- **Historical archives**: Closed research datasets can be stored in Parquet, queried with DuckDB, and replayed deterministically with original evidence digests.
- **Metrics & alerts**: Market engine, account owners, and DSH Host can export OpenTelemetry metrics to a local OTLP collector and Prometheus stack defined in `compose.yaml` ([local Compose runbook](runbooks/local-compose.md)).

## Verification layers

- **Static & unit**: `pnpm run verify` runs `tsdown` build, Oxfmt, Oxlint, strict TypeScript typechecking, `bundle:check`, OpenAPI SDK check, and TypeScript/SDK/tooling unit tests.
- **Browser panel**: `pnpm --filter @bybit-quant/dsh-plugin run test:panel` runs Playwright Core against locally installed Chrome with intercepted fixture requests in wide and narrow DSH host slots.
- **Python & Nautilus**: `pnpm python:lint`, `pnpm python:typecheck`, and `pnpm python:test` validate Ruff formatting/linting, Pyright types, `quant-risk`, `quant-data`, `quant-strategies`, and NautilusTrader `BacktestEngine` / sandbox process suites.
- **Packaging & lifecycle**: `node scripts/ci-artifacts.ts --output <dir>` builds, unpacks, verifies notices/SBOMs, and Gitleaks-scans all CI download payloads; `pnpm --filter @bybit-quant/dsh-plugin run bundle:lifecycle` tests install, upgrade, rollback, and uninstall in disposable DSH CLI and SDK profiles.
- **Security**: `pnpm run security:secrets` (Gitleaks on git history, staged diff, and workspace) and `pnpm run security:deps` (`pnpm audit` + `pip-audit`). CI never connects to Mainnet or submits real orders.
