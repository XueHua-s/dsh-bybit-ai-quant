# Bybit AI Quant roadmap · 发展路线

Build a verifiable, safety-first Bybit quantitative research and trading plugin for DeepSeek Harness (DSH) where every strategy claim, risk boundary, and lifecycle operation is backed by reproducible local evidence.

构建面向 DeepSeek Harness（DSH）的可验证、安全优先的 Bybit 量化研究与受控交易插件，使每一项策略结论、风控边界与安装升级步骤都有可复现的本地证据支撑。

## 1. Safe DSH Bundle, dashboard, and credential foundation · 安全的 DSH 插件包、面板与凭证基础

**Shipped (Bundle 1.8.6 · Engine 0.5.5)** · [Panel guide](panel/README.md) · [Credential storage](runbooks/credential-storage.md) · [Bundle upgrade](runbooks/dsh-bundle-upgrade.md)

- Ship a self-contained `@bybit-quant/dsh-plugin` Bundle installed and upgraded exclusively through the official DSH Plugin Manager, with `env: testnet` and `aiBackgroundLoopEnabled: false` by default.
- Provide a bilingual (EN/ZH) dark/light interactive dashboard covering candlestick charts (MA20/MA50, keyboard navigation), instruments/watchlist (up to 24 symbols per environment), AI Research Team, Strategy Center, Risk Management, Account & Trading, Settings, and System Status.
- Isolate credentials via the DSH credential store on desktop and AES-256-GCM (macOS Keychain or operator key file) for standalone CLI and native owners.
- Package reproducible CI artifacts (`.tgz`, six Python wheels, hash-pinned `native-runtime-requirements.txt`, CycloneDX SBOMs, `manifest.json`, and `SHA256SUMS`) with unpacked Gitleaks scanning.

已交付通过官方 Plugin Manager 安装、升级与回滚的 DSH Bundle、中英双语仪表盘、AES-256-GCM 凭证保护与可逐件校验 SHA-256 的 CI 产物包。

## 2. Verifiable AI research team, skills, and repository evidence · 可取证 AI 研究团队、技能与仓库核验

**Shipped (Bundle 1.8.6)** · [Bundled skills](../apps/dsh-plugin/skills/) · [Reviewed repositories](research/github-repository-audit.md) · [Research team design](../sdd/features/DESIGN_DSH_RESEARCH_TEAM.md)

- Bundle six bilingual DSH skills covering operations, market analysis, strategy research, backtesting, portfolio risk, and upstream algorithm repository auditing.
- Run a structured multi-role AI Research Team (seven analysts, portfolio manager frozen draft, independent counterargument challenge, and follow-up price observation) strictly scoped to read-only research access.
- Verify pinned GitHub source files, licenses, and SHA-256 digests across 14 reviewed repositories and 26 snapshots via **Repository source evidence** and `quant_get_research_reference`.
- Isolate generated JavaScript research candidates in a digest-pinned, network-disabled Docker sandbox (`sandbox:run`).

已交付 6 项中英文 DSH 技能、多角色研究与独立反方质询流程、14 仓库 / 26 快照的源码哈希核验，以及无网络隔离容器沙箱。

## 3. Offline Nautilus backtesting, multi-strategy catalog, and risk-gated owners · 离线 Nautilus 回测、多策略目录与风控门禁进程

**Shipped (Engine 0.5.5)** · [Strategy research & approval](runbooks/strategy-research-approval.md) · [Architecture](architecture.md) · [Feature matrix](supported-matrix.md)

- Run deterministic historical replays in NautilusTrader 1.231.0 across six closed-candle strategies, DCA, Ensemble, market-event strategies, passive grid/market-making tapes, and statistical-arbitrage pairs, with optional VectorBT screening, Qlib Alpha158 factors, and Double Q-learning studies.
- Separate engine-owned risk vetoes (`quant-risk`), durable idempotent command ledgers (`quant-data`, SQLite and PostgreSQL with Alembic backup/restore), and OpenTelemetry metrics from the DSH Host.
- Provide isolated local account owners for Internal Paper, Demo, Testnet, and Mainnet, exposed via authenticated loopback OpenAPI contracts and the generated `@bybit-quant/quant-api-client` SDK.

已交付 NautilusTrader 离线回放、多类内置策略与因子研究工作流、独立确定性风控与可回滚数据库账本，以及按环境隔离的原生账户进程。

## 4. Open acceptance gates and community growth · 开放验收项与社区共建

**In progress** · [Current acceptance audit](../sdd/reviews/FINAL_ACCEPTANCE_AUDIT.md) · [Contributing](../CONTRIBUTING.md) · [Request a feature](https://github.com/XueHua-s/dsh-bybit-ai-quant/issues/new?template=feature_request.yml)

- **Venue-authenticated execution acceptance**: isolated Nautilus sandboxes verify fills, cancellations, reductions, closes, and lease-loss recovery, while live venue fill acceptance on Testnet (blocked by Bybit preview code `10024`), Demo, and Mainnet (first real order requires local operator takeover and trade-only OAuth scope) remains explicitly open.
- **Strategy quality bar**: the frozen four-week BTCUSDT/ETHUSDT dynamic selector returned −0.895% net vs. 0% cash and +1.722% passive long; improving out-of-sample risk-adjusted expectancy before live admission remains an active research priority.
- **Platform packaging**: track upstream NautilusTrader prebuilt wheel coverage (currently macOS 26+ for Apple Silicon CPython 3.12) and Linux/macOS runtime ergonomics.
- **Community workflows**: accept focused community PRs for panel accessibility, additional verified research datasets, new deterministic strategy modules (under `python/packages/quant-strategies`), and clearer operator runbooks.

当前仍明确保持开放的验收项包括：Testnet/Demo/Mainnet 真实交易所成交验收（主网首单须本机操作员接管且使用仅交易权限的 OAuth 子账户）、样本外策略收益达标验证，以及面向社区贡献者的新策略、面板交互与跨平台安装体验改进。
