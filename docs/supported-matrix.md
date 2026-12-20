# Supported feature matrix & boundaries

This matrix summarizes the implemented capabilities, runtime tools, strategy families, storage backends, and explicit safety limits for **DSH Bundle 1.8.6** and **Python Engine 0.5.5**.

## Trading environments

| Environment | Default state | Market data source | Execution authority | Account / ledger storage | Runbook |
| --- | --- | --- | --- | --- | --- |
| **Testnet** (`env: testnet`) | Enabled on fresh install | Public Mainnet prices for ordinary charts; public Testnet for instruments panel, research team, and `quant-engine` | `bybit_trade` is preview-only; native Testnet execution requires `quant-engine-testnet`, operator launcher grant, and strategy approval | `$DSH_HOME/bybit-quant/` (or `testnet/`), plus migrated SQLite/PostgreSQL for native owner | [Testnet owner](runbooks/testnet-reconciliation-owner.md) |
| **Internal paper** (`internal_paper`) | Opt-in local simulation | Public Mainnet (legacy JS book) or synthetic Testnet quotes refreshed every 60 s (native Nautilus service) | Local synthetic ledger only; native mutations require explicit `paperControlEnabled` opt-in and one-time DSH approval | `state.json` (legacy) or dedicated migrated SQLite/PostgreSQL session | [Paper service](runbooks/paper-service.md) |
| **Demo** (`env: demo`) | Opt-in Demo Profile | Public Mainnet prices; signed Demo account book from `quant-engine-demo` | Read-only in dashboard; native IOC limit / cancel / conditional exit require local launcher approval; freeze/stop requires separate `demoEntryControlSocket` and one-time DSH approval | `$DSH_HOME/bybit-quant/demo/` + native owner DB | [Demo owner](runbooks/demo-reconciliation-owner.md) |
| **Mainnet** (`env: live`) | Disabled by default | Public Mainnet prices; signed Mainnet account book from `quant-engine-mainnet-owner` | Starts protected; requires trade-only OAuth subaccount, signed preflight, separate native owner, local user takeover for the first real order, reviewed immutable strategy roster, and expiring grant | `$DSH_HOME/bybit-quant/live/` + migrated DB (`>= 0035_mainnet_proposal_timing`) | [Mainnet owner](runbooks/mainnet-reconciliation-owner.md) |
| **Offline backtest** (`backtest`) | Always available locally | Recorded JSON/Parquet candle, market-event, order-book, and pair archives | Offline NautilusTrader `1.231.0` simulation only; zero network writes | Optional research artifact & model registry DB (`>= 0027_strategy_backtest_results`) | [Strategy research](runbooks/strategy-research-approval.md) |

## Bundled DSH tools

### Bybit V5 read-only tools

Public reads use Testnet in a Testnet Profile and public Mainnet in Demo or Live Profiles (returning `dataEnvironment`). Signed reads resolve credentials through the Host. Prices, quantities, and balances are decimal strings; rate limits report `rate_limited` or local `cooldown` with `retryAfterMs`.

| Tool | Capability |
| --- | --- |
| `bybit_test_connection` | Public server time by default; `scope: "signed"` checks V5 authenticated account read access |
| `bybit_get_account` | Unified Trading Account balances with optional `coin` filter |
| `bybit_list_instruments` | Spot or linear trading rules (`symbol`, `baseCoin`, linear `nextCursor`, spot `truncated` flag) |
| `bybit_get_market_data` | Ticker, oldest-first candles, order book, recent public trades, fractional funding history, or instrument rules |
| `bybit_get_positions` | Open linear positions by symbol or settlement coin (default `USDT`, supports `nextCursor`) |
| `bybit_get_orders` | Open spot or linear orders (supports `nextCursor`) |
| `bybit_market`, `bybit_instruments`, `bybit_account` | Compatibility read tools; `bybit_account` `key` view reports account type, access, IP binding, permissions, and expiry |

### Market analysis, indicators, and local paper tools

| Tool | Capability |
| --- | --- |
| `quant_signals`, `quant_backtest`, `quant_watchlist` | Deterministic technical indicators, single-asset long-only screening backtest (with fees/slippage), and exchange-verified AI symbol allow-list |
| `quant_analyze_market`, `quant_detect_market_regime` | Closed-candle (`15`, `60`, `240`, `D`) and order-book classification of trend, volatility, breakout, liquidity, and market stress |
| `quant_paper` | Local simulated USDT book |
| `quant_brief`, `quant_decide`, `quant_review` | Market brief generation, code-side limit enforcement on AI proposals, simulated journaling, and completed-simulation scoring |
| `bybit_trade` | Local order intent preview (`create`, `cancel`, `cancel-all`, `close`) capped by `maxOrderNotionalUsd` (default 24 USDT); `dryRun: false` always returns `execution_authority_unavailable` |

### AI research team, sentiment, and repository evidence

| Tool | Capability |
| --- | --- |
| `quant_start_research_team`, `quant_get_research_team` | Multi-role Testnet research workflow (7 analysts, portfolio manager frozen draft, independent counterargument challenge, follow-up price observation, final proposal with expiry) |
| `quant_analyze_sentiment` | Public Testnet funding + open interest combined with recent Cointelegraph headlines and Hacker News comments labeled as untrusted external excerpts |
| `quant_get_research_reference` | Exact commit, file, license, and SHA-256 verification across 14 reviewed GitHub repositories, 26 snapshots, and 131 paths (including TradingAgents skills) |

### Independent market engine and strategy research tools

| Tool | Capability |
| --- | --- |
| `quant_get_engine_status`, `quant_get_market_snapshot`, `quant_get_market_orderbook`, `quant_get_market_liquidations`, `quant_get_market_trades` | Public Testnet WebSocket telemetry through the generated SDK (up to 50 order-book levels per side, up to 60 unique matched trades in the last minute) |
| `quant_get_instrument_metadata` | Versioned public Testnet spot and USDT perpetual precision and venue order limits with stale markers |
| `quant_get_venue_strategy_evidence` | Live public Linear Testnet evidence for funding basis, open-interest momentum, liquidation imbalance, order-book imbalance, and trade volume profile |
| `quant_list_strategies`, `quant_get_strategy_details`, `quant_run_backtest`, `quant_compare_strategies`, `quant_get_strategy_performance` | Strategy catalog discovery, single-version Nautilus backtests, 2–4 strategy side-by-side comparison on shared archives/costs/splits, and persistent performance lookup |
| `quant_select_strategy` | Protected Testnet observation selector returning advisory choice or abstention |
| `quant_research_factor`, `quant_generate_strategy_candidate`, `quant_evaluate_strategy_candidate`, `quant_evaluate_model`, `quant_get_research_report` | Chronological Alpha158 factor scoring, versioned candidate parameter creation, disjoint holdout comparison, registered model evaluation, and digest lookup |

### Trading ledger, paper, Testnet, Demo, and Mainnet controls

| Tool | Capability |
| --- | --- |
| `quant_get_portfolio`, `quant_get_positions`, `quant_get_orders` | Explicit `environment` (`internal_paper`, `demo`, `testnet`, `mainnet`) snapshot with source, capture time, and session generation |
| `quant_get_paper_status`, `quant_start_paper`, `quant_stop_paper`, `quant_submit_paper_order`, `quant_get_paper_command` | Native synthetic Nautilus paper process observation and opt-in control |
| `quant_start_paper_trading`, `quant_stop_trading`, `quant_emergency_stop` | One-time DSH-approved session start/freeze/emergency stop for configured paper, Demo, Testnet, or Mainnet control sockets |
| `quant_get_demo_observation`, `quant_get_demo_order`, `quant_get_demo_cancellation` | Read-only Demo reconciliation and durable order/cancellation receipt lookup |
| `quant_get_testnet_observation`, `quant_get_testnet_strategy_plan`, `quant_request_testnet_strategy`, `quant_get_testnet_strategy_receipt` | Testnet reconciliation, regime-aware strategy planning, armed-cycle strategy submission, and durable receipt lookup |
| `quant_get_mainnet_observation`, `quant_get_mainnet_strategy_plan`, `quant_request_mainnet_strategy`, `quant_get_mainnet_strategy_receipt`, `quant_enable_live_trading`, `quant_reduce_mainnet_position` | Protected Mainnet observation, reviewed-roster bounded proposals (at most one per cycle, no position reversal), expiring live grant activation, and separately approved manual reduce-only/conditional exits |

## Bundled bilingual DSH skills

| Skill | Scope |
| --- | --- |
| `bybit-quant-operations` | Diagnose Bundle health, environment configuration, account reads, and service status |
| `quantitative-market-analysis` | Review instruments, liquidity, order-book quality, indicators, and sentiment |
| `quantitative-strategy-research` | Form and test falsifiable hypotheses with scoped research evidence |
| `quantitative-backtesting` | Compare Nautilus backtests with explicit costs, funding, and chronological splits |
| `portfolio-risk-management` | Inspect reconciled exposure, order reservations, drawdown references, and protected state |
| `algorithm-repository-audit` | Verify pinned upstream code, tests, licenses, and compatibility |

## Built-in strategy families and offline research CLIs

| Category | Included strategies / workflows | Validation engine |
| --- | --- | --- |
| Closed-candle strategies | Trend strength, rate of change, multi-timeframe momentum, statistical mean reversion, volatility expansion, volatility regimes | NautilusTrader `1.231.0` |
| Allocation & composite | Scheduled fixed-USDT **DCA** (linear perpetual offline research) and weighted-agreement **Ensemble** | NautilusTrader `1.231.0` |
| Market-event strategies | Funding basis, open-interest momentum, liquidation imbalance, order-book imbalance, trade volume profile (`venue-capture` / `venue-replay`) | NautilusTrader `1.231.0` |
| Passive order-book strategies | **Grid** and **Market Making** on captured depth/trade tapes | NautilusTrader `1.231.0` |
| Relative-value strategies | **Statistical-arbitrage pair** of two USDT perpetuals (`--pair-dataset`) with leg-level fills and funding | NautilusTrader `1.231.0` |
| Parameter & factor studies | Frozen cohort comparison, parameter sensitivity grids (optional VectorBT shortlist), 5-factor purged ridge model, optional Qlib Alpha158 study, combinatorially purged development paths, Double Q-learning exposure policy (`quant-engine-rl-study`), leveraged margin replay (`quant-engine-margin-replay`) | NautilusTrader + optional VectorBT / Qlib |
| Continuous model governance | Immutable model registry, out-of-sample degradation review, supervised scheduled Testnet review worker, prospective candidate paper trials (`candidate-paper-trial`), and Testnet approval/rollback (`approve-candidate`) | `quant-engine-research` + `quant-data` |

## Runtime, platform, and storage requirements

| Component | Requirement / boundary |
| --- | --- |
| Node.js & pnpm | Node.js `>= 22.19` (`.node-version` pins `22.20.0`), `pnpm@12.6.0` |
| Python & uv | CPython `3.12` managed via `uv` (`--locked`) |
| NautilusTrader wheel on macOS | Published `nautilus-trader==1.231.0` Apple Silicon CPython 3.12 wheel targets **macOS 26+**. On macOS 15, pip/uv falls back to source compilation which fails on a missing upstream Cargo workspace member. |
| `fsspec` security override | Locked `uv` workspace resolves `fsspec==2026.6.0` (patching `PYSEC-2026-4217` in NautilusTrader's `2026.2.0` pin); install base runtime with `--no-deps --require-hashes -r native-runtime-requirements.txt`. |
| Databases | SQLite (with SHA-256 verified backup/restore via `pnpm db:upgrade` / `pnpm db:restore`) and PostgreSQL (`--postgres-service`, Alembic revision `0035_mainnet_proposal_timing` for Engine `0.5.5` Mainnet owner) |
| Observability | Optional local OTLP/HTTP collector and Prometheus alerts via `compose.yaml` |
| Security tooling | `gitleaks` on `PATH` for `pnpm run security:secrets` and CI artifact packaging |

## Explicit non-goals and open limits

- **No silent live execution**: Installing the Bundle, connecting Bybit OAuth, or passing local tests never authorizes live trading or submits exchange orders.
- **No direct order transport in DSH Host**: Exchange writes are structurally excluded from the packed TypeScript Host bundle.
- **No position reversal in Mainnet autonomous loop**: Same-direction reductions and flattening use capped reduce-only IOC orders; opposite-side targets are refused until a subsequent cycle confirms a flat position.
- **Pending venue acceptance**: Isolated Nautilus sandboxes verify fills, cancellations, reductions, closes, and lease-loss recovery, whereas live venue fill acceptance on Testnet (blocked by Bybit preview code `10024`), Demo, and Mainnet (first order requires local operator takeover with trade-only OAuth scope) remains open in [the acceptance audit](../sdd/reviews/FINAL_ACCEPTANCE_AUDIT.md).
- **Evidence limits**: Repository source verification checks exact pinned files and hashes, not full legal compliance or complete repository audits. Leveraged historical replay models a single USDT perpetual position at hourly mark prices.
