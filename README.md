<div align="center">

<img src="./docs/assets/icon.svg" width="112" height="112" alt="Bybit AI Quant logo">

# Bybit AI Quant

<p><strong>Safety-first Bybit quantitative trading, multi-role AI research, and risk-gated execution plugin for DeepSeek Harness (DSH).</strong></p>

<p><strong><a href="#install-the-bundle">Install Bundle</a></strong> · <a href="./docs/panel/README.md">Panel guide</a> · <a href="./docs/architecture.md">Architecture</a> · <a href="./docs/supported-matrix.md">Feature matrix</a> · <a href="./llms.txt">llms.txt</a> · <a href="./docs/roadmap.md">Roadmap</a></p>

<p><a href="./README.zh-CN.md">简体中文</a> · <a href="./README.md">English</a></p>

[![CI](https://img.shields.io/github/actions/workflow/status/XueHua-s/dsh-bybit-ai-quant/ci.yml?branch=main&style=flat-square&logo=githubactions&label=CI)](https://github.com/XueHua-s/dsh-bybit-ai-quant/actions/workflows/ci.yml)
[![DSH Bundle](https://img.shields.io/badge/DSH%20Bundle-1.8.6-F7A600?style=flat-square)](#install-the-bundle)
[![Python Engine](https://img.shields.io/badge/Python%20Engine-0.5.5-3776AB?style=flat-square&logo=python&logoColor=white)](#offline-native-execution-and-verification-limits)
[![NautilusTrader](https://img.shields.io/badge/NautilusTrader-1.231.0-1FD69A?style=flat-square)](docs/architecture.md)
[![License](https://img.shields.io/badge/License-MIT%20%2F%20LGPL--3.0-blue?style=flat-square)](#license-scope)

</div>

---

## Quantitative trading and AI research for Bybit in DeepSeek Harness

**Bybit AI Quant** is a DeepSeek Harness (DSH) Bundle and Nx + pnpm + uv monorepo combining a TypeScript Host and browser dashboard with an independent Python engine backed by **NautilusTrader 1.231.0**. Analyze Bybit V5 spot and USDT perpetual markets, run multi-role AI research with verifiable GitHub source proofs, backtest deterministic strategies offline, and supervise risk-gated Paper, Demo, Testnet, or Mainnet account owners.

Fresh installations default to **Testnet** with the background loop off. `bybit_trade` is preview-only in every environment, packed Host JavaScript contains no Bybit order-mutation paths, and Bybit OAuth alone never authorizes live execution.

| Goal | Where to start |
| --- | --- |
| Install the DSH plugin and connect Bybit OAuth | [Install the Bundle](#install-the-bundle) and [installed Bundle guide](apps/dsh-plugin/README.md) |
| Explore charts, watchlists, risk, and account panels | [Panel guide and offline previews](docs/panel/README.md) |
| Run AI research, bundled skills, and source checks | [AI research team and bundled skills](#ai-research-team-and-bundled-skills) and [reviewed repositories](docs/research/github-repository-audit.md) |
| Backtest strategies and factors in NautilusTrader | [Strategy research runbook](docs/runbooks/strategy-research-approval.md) and [feature matrix](docs/supported-matrix.md) |
| Operate native Paper, Demo, Testnet, or Mainnet owners | [Environments and safety boundaries](#environments-and-safety-boundaries) and [operator runbooks](docs/runbooks/) |
| Integrate via TypeScript SDK or an AI coding agent | [Architecture](docs/architecture.md), [OpenAPI contracts](contracts/openapi/), [llms.txt](llms.txt), and [llms-full.txt](llms-full.txt) |

## Dashboard preview

The bilingual (English and Chinese) DSH sidebar dashboard provides interactive candlestick charts with independent MA20/MA50 toggles, full keyboard navigation, per-environment watchlists (up to 24 instruments), Strategy Center, AI Research Team, Risk Management, Account & Trading, Settings, and System Status. Chart settings never alter AI decisions or trading permissions.

[![Bybit AI Quant dark-theme market chart and candlestick dashboard in DeepSeek Harness using offline fixture data](docs/panel/market-en.png)](docs/panel/README.md)

*Preview captured from the compiled client with offline synthetic fixture data and locally intercepted requests. See the [panel guide](docs/panel/README.md) for keyboard controls, narrow-screen tables, and light-theme previews.*

## Environments and safety boundaries

| Environment | Default | Market feed | Execution authority | Credentials & state | Runbook |
| --- | --- | --- | --- | --- | --- |
| **Testnet** (`env: testnet`) | Enabled on install | Public Mainnet prices for ordinary charts; public Testnet for watchlist panel, research team, and `quant-engine` | `bybit_trade` previews only (24 USDT ceiling); native execution requires `quant-engine-testnet`, launcher grant, and strategy approval | DSH credential store or AES-256-GCM (`$DSH_HOME/bybit-quant/`) | [Testnet owner](docs/runbooks/testnet-reconciliation-owner.md) |
| **Internal paper** (`internal_paper`) | Opt-in local simulation | Public Mainnet (local JS book) or synthetic Testnet quotes refreshed every 60 s (native Nautilus service) | Local simulated ledger only; native mutations require explicit `paperControlEnabled` and one-time DSH approval | `state.json` or dedicated migrated SQLite/PostgreSQL DB | [Paper service](docs/runbooks/paper-service.md) |
| **Demo** (`env: demo`) | Opt-in Demo Profile | Public Mainnet prices; signed Demo book from `quant-engine-demo` | Read-only dashboard; native IOC limit / cancel / conditional exit require launcher approval; emergency stop uses a separate `demoEntryControlSocket` and one-time DSH approval | `$DSH_HOME/bybit-quant/demo/` + native owner DB | [Demo owner](docs/runbooks/demo-reconciliation-owner.md) |
| **Mainnet** (`env: live`) | Disabled by default | Public Mainnet prices; signed Mainnet book from `quant-engine-mainnet-owner` | Starts protected; rejects wallet-transfer OAuth scopes; first real order requires local operator takeover; unattended loop allows at most one bounded proposal per cycle from the immutable reviewed roster with no position reversal | `$DSH_HOME/bybit-quant/live/` + migrated DB (`>= 0035_mainnet_proposal_timing`) | [Mainnet owner](docs/runbooks/mainnet-reconciliation-owner.md) |

- **Credential protection**: Desktop connections use DSH's credential manager. Standalone terminal commands and native owners encrypt new credentials with **AES-256-GCM**, storing the master key in macOS Keychain or an operator-supplied protected key file on headless hosts. Older plaintext files remain readable and can be migrated with `protect` ([credential storage runbook](docs/runbooks/credential-storage.md)).
- **Risk and reconciliation**: `quant-risk` evaluates conservative `Decimal` gross exposure, pending order reservations, margin tiers, and loss/drawdown limits against the same signed account revision; `quant-data` persists idempotent commands and append-only audit events so interrupted dispatches reconcile by original client order ID.
- **Emergency stop and rollback**: Strategy rollback revokes the active grant, disables scheduling, restores the prior reviewed policy, and requires a fresh generation and grant. Separate control sockets handle freeze/stop with one-time DSH approval.

## Install the Bundle

A successful [CI run](https://github.com/XueHua-s/dsh-bybit-ai-quant/actions/workflows/ci.yml) publishes a `bybit-quant-ci-<checkout SHA>-<attempt>` archive under **Artifacts** after workspace verification, macOS Keychain, PostgreSQL, unpacking, and Gitleaks scans pass (GitHub retains artifacts for 14 days and requires sign-in).

Extract the ZIP into a new directory. It contains `bybit-quant-dsh-plugin-1.8.6.tgz`, six `bybit_quant_*.whl` workspace wheels, both CycloneDX SBOMs, hash-pinned `native-runtime-requirements.txt`, `manifest.json`, and `SHA256SUMS`. Verify every file before installing:

```sh
sha256sum --check SHA256SUMS
# macOS alternative:
shasum -a 256 --check SHA256SUMS
```

1. Keep the verified `bybit-quant-dsh-plugin-1.8.6.tgz` in a persistent directory, then open DeepSeek Harness **Plugins → Install Bundle** and enable it.
2. Open **Bybit → Settings → Connect with Bybit OAuth** and select your subaccount by UID. If the browser callback does not return automatically, paste the current attempt's code into **Exchange code** within five minutes. On proxy networks, configure DSH's launch environment and pass `--proxy-url` to the independent Mainnet owner.
3. For standalone native engines, install the six verified wheels and hash-pinned requirements following [native engine installation](#offline-native-execution-and-verification-limits).

### Build from source

When no unexpired CI artifact is available (requires Node.js `22.20.0`, `pnpm 12.6.0`, Python `3.12` with `uv`, `tar`, `unzip`, and `gitleaks`):

```sh
pnpm install --frozen-lockfile
uv sync --project python --locked --all-groups --extra postgres --extra vectorbt --extra qlib
artifact_dir="$(mktemp -d)/downloads"
node scripts/ci-artifacts.ts --output "$artifact_dir"
```

Or build the DSH plugin directly and select `apps/dsh-plugin` in the official Plugin Manager:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm bundle:check
```

Use only the official Plugin Manager for install, upgrade, rollback, and uninstall — never hand-edit managed Harness profile files ([upgrade runbook](docs/runbooks/dsh-bundle-upgrade.md)). To verify the full install → upgrade → rollback → uninstall lifecycle in a disposable `DSH_HOME` (preserving synthetic credential, OAuth, and state hashes), run:

```sh
pnpm --dir apps/dsh-plugin run bundle:lifecycle
```

## AI research team and bundled skills

### Six bundled bilingual DSH skills

Profiles with the DSH Skills service automatically discover six English/Chinese skills loadable through the official `skill` tool. Existing tool permissions and operator grants govern every action.

| Skill | Purpose |
| --- | --- |
| [`bybit-quant-operations`](apps/dsh-plugin/skills/bybit-quant-operations/SKILL.md) | Diagnose the Bundle, trading environment, account reads, and native service status |
| [`quantitative-market-analysis`](apps/dsh-plugin/skills/quantitative-market-analysis/SKILL.md) | Inspect instruments, liquidity, order-book quality, indicators, and sentiment |
| [`quantitative-strategy-research`](apps/dsh-plugin/skills/quantitative-strategy-research/SKILL.md) | Form and test falsifiable hypotheses with scoped research evidence |
| [`quantitative-backtesting`](apps/dsh-plugin/skills/quantitative-backtesting/SKILL.md) | Compare Nautilus backtests with explicit fees, funding, and chronological splits |
| [`portfolio-risk-management`](apps/dsh-plugin/skills/portfolio-risk-management/SKILL.md) | Audit reconciled exposure, order reservations, drawdown references, and protected state |
| [`algorithm-repository-audit`](apps/dsh-plugin/skills/algorithm-repository-audit/SKILL.md) | Verify pinned upstream code, tests, licenses, and compatibility |

### Multi-role AI research team and repository source evidence

In Testnet mode, `quant_start_research_team` launches a read-only multi-role workflow (seven analysts, a portfolio manager frozen draft, an independent counterargument challenge, and a follow-up price observation) persisted under `research-team/`. Only completed jobs with a terminal proposal show a **Final research proposal**; in-progress, failed, or timed-out jobs retain a separately labeled **Frozen draft** without decision or trading authority.

![Installed AI research team panel showing accepted, attempted, and unstarted analyst roles in a synthetic job](docs/research/research-team-en.png)

Open **Bybit → AI Research Team → Repository source evidence** (or call `quant_get_research_reference`) to inspect pinned GitHub commits across **14 reviewed repositories, 26 snapshots, and 131 verified paths** — including TradingAgents `1.0.1` (`specs/skills/thesis-review/SKILL.md`). Source files, licenses, and notices are verified independently by SHA-256 and labeled as untrusted data ([reviewed sources](docs/research/github-repository-audit.md)).

See the [supported feature matrix](docs/supported-matrix.md) for the complete catalog of Bybit V5 read tools, market-regime tools, strategy tools, AI lab tools, and ledger/control tools, and [architecture](docs/architecture.md) for the authenticated loopback Observation API and generated `@bybit-quant/quant-api-client` SDK.

## Strategy research and Nautilus backtesting

All offline strategy evaluations run deterministically in **NautilusTrader 1.231.0** with explicit fees, slippage, funding settlements, and chronological development/holdout splits ([strategy research runbook](docs/runbooks/strategy-research-approval.md)):

| Area | Included capabilities |
| --- | --- |
| **Built-in strategy families** | 6 closed-candle strategies (trend strength, rate of change, multi-timeframe momentum, statistical mean reversion, volatility expansion, volatility regimes), scheduled fixed-USDT **DCA**, weighted-agreement **Ensemble**, 5 **market-event** strategies (funding basis, OI momentum, liquidation imbalance, order-book imbalance, trade volume profile), passive **Grid** & **Market Making**, and **statistical-arbitrage pairs** |
| **Factor, ML & RL studies** | Chronological **Alpha158** factor scoring, parameter sensitivity grids (optional **VectorBT** screening), purged 5-factor ridge models, optional **Qlib** studies, combinatorially purged development paths, **Double Q-learning** exposure policies (`quant-engine-rl-study`), and **leveraged margin replay** (`quant-engine-margin-replay`) |
| **Governance & isolation** | Persistent SQLite/PostgreSQL research artifact & model registry (`>= 0027_strategy_backtest_results`), scheduled Testnet degradation review worker, prospective paper trials (`candidate-paper-trial`), scoped Testnet approval/rollback (`approve-candidate`), and network-disabled digest-pinned Docker execution for generated JavaScript candidates (`sandbox:run`) |

## Measured research evidence

Bybit AI Quant reports empirical results — including negative results — alongside reproducible commands and evidence artifacts rather than backtest marketing claims:

| Study / verification | Measured result | Scope & evidence |
| --- | --- | --- |
| **4-week frozen out-of-sample dynamic selector** (`BTCUSDT` / `ETHUSDT`) | **−0.895%** net avg return vs. **0%** cash and **+1.722%** passive long | Supports research/paper use; fell short of live admission benchmarks ([replay JSON](sdd/reports/evidence/selector-replay-1.7.2-2026-12-03.json), [review](sdd/reports/STRATEGY_QUALITY_REVIEW_2026-12-02.md)) |
| **Repository source evidence vs. ordinary chat** (5-question Qwen3-4B baseline) | **0 / 4** positive cases substantiated by ordinary chat without verifier | Panel & `quant_get_research_reference` verify exact pinned commits, SHA-256 digests, and licenses across 14 repos / 26 snapshots ([acceptance 1.7.6](sdd/reports/ACCEPTANCE_1_7_6_2026-12-03.md)) |
| **Historical Mainnet OAuth check** | Signed reads & **16.6488 USDT** margin simulation accepted; **0** orders placed | Grant included wallet transfers, so the owner correctly denied live dispatch ([acceptance 2026-12-03](sdd/reports/ACCEPTANCE_2026-12-03.md)) |
| **Disposable DSH Plugin Manager lifecycle** | Install, patch upgrade, rollback, auto-restore, and uninstall passed | Verified on DSH `0.2.3-alpha.2` with Node.js `24.22.3` preserving synthetic state hashes ([alpha lifecycle report](sdd/reports/BUILD_REPORT_DSH_ALPHA_LIFECYCLE.md)) |

Reproduce the frozen selector study locally with `quant-engine-research selector-study-freeze` and `quant-engine-research selector-study-replay`. See the [current acceptance audit](sdd/reviews/FINAL_ACCEPTANCE_AUDIT.md) for the complete status matrix.

## Offline native execution and verification limits

Engine `0.5.5` for Bundle `1.8.6` requires `bybit-quant-execution >= 0.1.1` and `bybit-quant-data >= 0.2.2` (Alembic revision `0035_mainnet_proposal_timing` for the Mainnet owner). Install all six verified wheels from one CI download into a fresh Python 3.12 environment without a repository checkout, and retain the previous environment for rollback:

```sh
uv venv --python 3.12 .venv/bybit-native
uv pip install --python .venv/bybit-native/bin/python --no-deps --require-hashes -r native-runtime-requirements.txt
uv pip install --python .venv/bybit-native/bin/python --no-deps ./bybit_quant_*.whl
.venv/bybit-native/bin/python -I -m quant_engine.bybit_mainnet_launcher preflight --help
.venv/bybit-native/bin/quant-engine-research --help
```

### Start the independent public Testnet market engine

```sh
uv sync --project python --locked
ENGINE_DB="$(mktemp -d)/market.sqlite"
sqlite3 "$ENGINE_DB" 'PRAGMA user_version=0;'
pnpm db:upgrade "$ENGINE_DB"
bq_ipc_root=/tmp
if [ "$(uname -s)" = Darwin ]; then bq_ipc_root=/private/tmp; fi
ENGINE_SOCKET="$(mktemp -d "$bq_ipc_root/bqm.XXXXXX")/engine.sock"
uv run --project python --locked quant-engine --database "$ENGINE_DB" \
  --capability-socket "$ENGINE_SOCKET" --symbols BTCUSDT ETHUSDT
```

Configure `engineCapabilitySocket` in a nonsecret configuration-only Bundle ([desktop market runbook](docs/runbooks/desktop-public-market.md)). All native services bind to loopback addresses, support SQLite (`pnpm db:upgrade` / `pnpm db:restore <backup> <new-db> --sha256 <hash>`) and PostgreSQL (`--postgres-service`), store optional Parquet/DuckDB historical archives, and export OpenTelemetry metrics to the local Compose stack ([engine runbook](docs/runbooks/engine-service.md) · [local Compose](docs/runbooks/local-compose.md)).

### Terminal OAuth and environment credentials

For headless or terminal-only setup (Testnet default; pass `--env=live` for Mainnet, using PKCE on `127.0.0.1`):

```sh
pnpm --filter @bybit-quant/dsh-plugin oauth -- start
pnpm --filter @bybit-quant/dsh-plugin oauth -- exchange
pnpm --filter @bybit-quant/dsh-plugin oauth -- accounts
pnpm --filter @bybit-quant/dsh-plugin oauth -- select <sub_member_id>
```

Environment variables remain supported (`BYBIT_API_KEY` / `BYBIT_API_SECRET` for Testnet, `BYBIT_DEMO_API_KEY` / `BYBIT_DEMO_API_SECRET` for Demo, `BYBIT_MAINNET_API_KEY` / `BYBIT_MAINNET_API_SECRET` for Mainnet). Native Testnet/Demo operators use `quant-engine-bybit-owner`; Mainnet operators use `pnpm mainnet:owner link-dsh` and `pnpm mainnet:owner preflight` ([Mainnet runbook](docs/runbooks/mainnet-reconciliation-owner.md#connect-with-bybit-oauth)).

### Platform and dependency notes

- **macOS Apple Silicon wheels**: Upstream `nautilus-trader 1.231.0` CPython 3.12 wheels target **macOS 26+**. A macOS 15 runner falls back to source compilation and fails on a missing upstream Cargo workspace member ([PyPI metadata](https://pypi.org/pypi/nautilus-trader/1.231.0/json) · [macOS 15 run](https://github.com/XueHua-s/dsh-bybit-ai-quant/actions/runs/47008041899/job/143918325378)).
- **Locked `fsspec` security override**: Upstream NautilusTrader `1.231.0` pins `fsspec 2026.2.0` ([PYSEC-2026-4217](https://osv.dev/vulnerability/PYSEC-2026-4217)). The locked `uv` workspace and `native-runtime-requirements.txt` resolve patched `fsspec 2026.6.0`; plain `pip` rejects the conflict.
- **Replaying frozen studies**: Reproducing the published v4 selector study requires matching OS/arch, Python version, and pinned dependencies (including `six==1.17.0` included in base requirements). Optional PostgreSQL, VectorBT, and Qlib extras require the source checkout and locked `uv` workspace.

## Architecture and workspace layout

Nx discovers all nine projects and their real cross-language dependency graph (`pnpm exec nx show projects`, `pnpm graph`). See [docs/architecture.md](docs/architecture.md) for the full component diagram and trust boundaries.

```text
apps/dsh-plugin/                DSH Host, React browser client, tools, 6 skills, CLIs, tests
packages/ts/quant-contracts/    Shared TypeScript market and indicator DTOs
packages/ts/quant-api-client/   OpenAPI-generated engine & owner SDK + Ajv runtime validation
python/apps/quant-engine/       Market engine, research CLI, paper/Demo/Testnet/Mainnet owners
python/packages/quant-data/     SQLAlchemy models, Alembic migrations, durable command ledger
python/packages/quant-risk/     Pure deterministic Decimal risk veto engine (no network access)
python/packages/quant-execution/ NautilusTrader 1.231.0 replay, sandboxes & gated adapters
python/packages/quant-portfolio/ Deterministic target-exposure planning
python/packages/quant-strategies/ Closed-candle, DCA, Ensemble, venue, passive & pair strategies
contracts/                      Versioned OpenAPI v1 specs & JSON schemas
docs/                           Architecture, feature matrix, panel previews, runbooks, roadmap
sdd/                            Brainstorm, Define, Design specs, handoffs, and acceptance audits
```

## Known limitations

- **Live venue fill acceptance remains open**: Isolated Nautilus sandboxes verify fills, cancellations, reductions, closes, and lease-loss recovery, while live venue fills remain pending on Testnet (signed order preview returned Bybit code `10024`), Demo, and Mainnet ([acceptance audit](sdd/reviews/FINAL_ACCEPTANCE_AUDIT.md)).
- **Mainnet first-order takeover**: Even with an active Mainnet owner and reviewed strategy roster, the first real Mainnet order requires local operator takeover and manual ledger verification before enabling unattended cycles.
- **Out-of-sample strategy bar**: The frozen dynamic selector underperformed cash and passive long benchmarks (`−0.895%` vs. `0%` / `+1.722%`); research outputs are not financial advice or proof of live profitability.
- **Scope limits**: Leveraged historical replay models a single USDT perpetual position at hourly mark observations; repository source evidence verifies exact pinned files and SHA-256 digests, not legal compliance or full-repository audits.

## Development and verification

After completing the [contributor setup](CONTRIBUTING.md#prepare-a-checkout) (Node.js `22.20.0`, `pnpm 12.6.0`, Python `3.12` + `uv`, `gitleaks`, and local Google Chrome for panel tests):

```sh
pnpm install --frozen-lockfile
uv sync --project python --locked --all-groups
pnpm run verify             # Build, Oxfmt, Oxlint, strict TS, Bundle check, SDK & unit tests
pnpm run typecheck:tests    # Strict typecheck across test suites
pnpm --filter @bybit-quant/dsh-plugin run test:panel  # Chrome Playwright panel checks
pnpm python:lint && pnpm python:typecheck && pnpm python:test
pnpm run check              # Full local suite including OpenAPI, dep audits & Gitleaks scan
pnpm run sbom               # Regenerate TypeScript CycloneDX SBOM
```

Use `pnpm dev` to watch and rebuild Host/Client entries, and `pnpm exec nx run @bybit-quant/dsh-plugin:test:network` for the public read-only Testnet smoke. To enable opt-in repository Git hooks (`.githooks`), run `git config --local core.hooksPath .githooks`. CI never connects to Mainnet or submits real orders ([CI workflow](.github/workflows/ci.yml) · [release guide](docs/releasing.md)).

## FAQ

- **What is Bybit AI Quant (`dsh-bybit-ai-quant`)?** It is an open-source **DeepSeek Harness (DSH)** Bundle (`@bybit-quant/dsh-plugin`) paired with an independent Python engine (`bybit-quant-engine`) built on **NautilusTrader 1.231.0**. It combines dynamic Bybit V5 market discovery, multi-role AI research with GitHub source verification, deterministic replay/backtesting, and risk-gated execution across Paper, Demo, Testnet, and Mainnet owners.
- **Does installing the plugin or connecting Bybit OAuth enable live trading?** No. Fresh installations default to `env: testnet` with `aiBackgroundLoopEnabled: false`. The DSH Host `bybit_trade` tool is strictly preview-only (`dryRun: false` returns `execution_authority_unavailable`). Mainnet execution requires a separately launched native Python owner, restricted OAuth/API permissions without wallet transfer access, expiring operator grants, and local operator takeover for the first real order.
- **Which Bybit markets are supported?** Spot and USDT linear perpetual contracts are discovered dynamically from Bybit V5 instrument info (no hardcoded single symbol). USDC linear, inverse, and options remain future scope ([feature matrix](docs/supported-matrix.md)).
- **How does it differ from a simple RSI/MACD trading bot?** Control plane (DSH Host, React panel, AI research) and trading data plane (Python engine, SQLAlchemy/Alembic ledger, `quant-risk` Decimal veto engine, NautilusTrader execution) are strictly decoupled. External news, GitHub code, and LLM prose are isolated as untrusted inputs and cannot bypass deterministic risk checks.
- **How do I install it in DeepSeek Harness?** Download the verified `bybit-quant-ci-*` artifact bundle (or build from source) and install it through DSH's official Plugin Manager (`install_bundle`). Never edit managed Harness Profile `package.json` or `cordis.patch.yml` files by hand. See [Install the Bundle](#install-the-bundle) and [upgrade runbook](docs/runbooks/dsh-bundle-upgrade.md).
- **Is it free and open source?** Yes. The repository root license is **MIT**; `python/packages/quant-execution` is `MIT AND LGPL-3.0-only` because `paper_sandbox.py` adapts pinned NautilusTrader `1.231.0` source (see [License scope](#license-scope)).

## Project and community

- [GitHub Discussions](https://github.com/XueHua-s/dsh-bybit-ai-quant/discussions) — Q&A, installation help, and strategy research discussions.
- [Roadmap (EN/ZH)](docs/roadmap.md) and [Changelog](CHANGELOG.md) — shipped milestones, version history, open acceptance gates, and community priorities.
- [Contributing](CONTRIBUTING.md) and [Release guide](docs/releasing.md) — development setup, panel testing, review requirements, and artifact verification.
- [Maintenance and triage policy](docs/maintenance.md) — issue routing, safety-first triage order, dependency hygiene ([Dependabot config](.github/dependabot.yml)), and release hygiene.
- [Code of Conduct](CODE_OF_CONDUCT.md) and [Security Policy](SECURITY.md) — community standards and private vulnerability reporting.
- [Issue templates](.github/ISSUE_TEMPLATE/) and [Pull Request checklist](.github/PULL_REQUEST_TEMPLATE.md).
- [Agent instructions](AGENTS.md), [llms.txt](llms.txt), and [llms-full.txt](llms-full.txt) — workspace rules and machine-readable project documentation.

## License scope

The repository root license is **MIT** ([LICENSE](LICENSE)). `python/packages/quant-execution` is a mixed-license package declared as `MIT AND LGPL-3.0-only`: [paper_sandbox.py](python/packages/quant-execution/src/quant_execution/paper_sandbox.py) adapts pinned NautilusTrader `1.231.0` source and retains `LGPL-3.0-only`, while other original execution code is MIT. Its [NOTICE.md](python/packages/quant-execution/NOTICE.md) and `LICENSES/` ship with source and wheel distributions, including LGPLv3 and incorporated GPLv3 base terms; accompanying GPL text does not relicense original MIT files or third-party dependencies.
