<div align="center">

<img src="./docs/assets/icon.svg" width="112" height="112" alt="Bybit AI Quant 图标">

# Bybit AI Quant

<p><strong>面向 DeepSeek Harness（DSH）的安全优先 Bybit 量化交易、多角色 AI 研究与风控门禁执行插件。</strong></p>

<p><strong><a href="#安装-bundle">安装 Bundle</a></strong> · <a href="./docs/panel/README.md">面板指南</a> · <a href="./docs/architecture.md">系统架构</a> · <a href="./docs/supported-matrix.md">功能支持矩阵</a> · <a href="./llms.txt">llms.txt</a> · <a href="./docs/roadmap.md">发展路线</a></p>

<p><a href="./README.md">English</a> · <a href="./README.zh-CN.md">简体中文</a></p>

[![CI](https://img.shields.io/github/actions/workflow/status/XueHua-s/dsh-bybit-ai-quant/ci.yml?branch=main&style=flat-square&logo=githubactions&label=CI)](https://github.com/XueHua-s/dsh-bybit-ai-quant/actions/workflows/ci.yml)
[![DSH Bundle](https://img.shields.io/badge/DSH%20Bundle-1.8.6-F7A600?style=flat-square)](#安装-bundle)
[![Python 引擎](https://img.shields.io/badge/Python%20Engine-0.5.5-3776AB?style=flat-square&logo=python&logoColor=white)](#安装已构建的原生引擎)
[![NautilusTrader](https://img.shields.io/badge/NautilusTrader-1.231.0-1FD69A?style=flat-square)](docs/architecture.md)
[![许可证](https://img.shields.io/badge/License-MIT%20%2F%20LGPL--3.0-blue?style=flat-square)](#许可证范围)

</div>

---

## 面向 DeepSeek Harness 的 Bybit 量化研究与受控交易

**Bybit AI Quant** 是基于 Nx + pnpm + uv 构建的 DeepSeek Harness（DSH）插件包与量化工作区，将 TypeScript Host / 浏览器仪表盘与基于 **NautilusTrader 1.231.0** 的独立 Python 引擎解耦。你可以在 DSH 内分析 Bybit V5 现货与 USDT 永续合约、开展带 GitHub 源码哈希取证的多角色 AI 研究、离线运行确定性策略回测，并按环境隔离监管内部模拟盘、Demo、Testnet 或 Mainnet 原生账户进程。

新安装默认使用 **Testnet** 且关闭后台循环。`bybit_trade` 在所有环境中仅作本地预演，打包后的 Host JavaScript 不含任何交易所写入路径；连接 Bybit OAuth 本身绝不授予实盘下单权限。

| 目标 | 从这里开始 |
| --- | --- |
| 安装 DSH 插件并连接 Bybit OAuth | [安装 Bundle](#安装-bundle) 与[安装包使用说明](apps/dsh-plugin/README.zh-CN.md) |
| 了解 K 线图表、观察列表、风控与账户面板 | [面板操作与离线截图](docs/panel/README.md) |
| 运行 AI 研究团队、内置技能与仓库取证 | [AI 研究团队与内置技能](#ai-研究团队与内置技能) 与[已审仓库清单](docs/research/github-repository-audit.md) |
| 在 NautilusTrader 中回测策略与因子 | [策略研究与审批手册](docs/runbooks/strategy-research-approval.md) 与[功能支持矩阵](docs/supported-matrix.md) |
| 运行内部模拟盘、Demo、Testnet 或主网进程 | [环境与安全边界](#环境与安全边界) 与[运维手册目录](docs/runbooks/) |
| 通过 TypeScript SDK 或 AI 编程助手集成 | [系统架构](docs/architecture.md)、[OpenAPI 契约](contracts/openapi/)、[llms.txt](llms.txt) 与 [llms-full.txt](llms-full.txt) |

## 面板预览

中英双语 DSH 侧边栏面板提供可交互 K 线图（独立开关 MA20/MA50、完整键盘导航）、分环境观察列表（最多 24 个品种）、策略中心、AI 研究团队、风控管理、账户与交易、设置与运行状态。任何图表筛选操作都不会改变 AI 决策或交易授权。

[![DeepSeek Harness 中的 Bybit AI Quant 中文浅色行情与 K 线面板离线测试截图](docs/panel/market-zh.png)](docs/panel/README.md)

*截图基于编译后的客户端与离线合成测试数据，所有请求均在浏览器本地拦截。详见[面板操作指南](docs/panel/README.md)中的键盘交互、窄屏表格与深色主题预览。*

## 环境与安全边界

| 交易环境 | 默认状态 | 行情来源 | 执行权限边界 | 凭证与状态存储 | 运维手册 |
| --- | --- | --- | --- | --- | --- |
| **Testnet**（`env: testnet`） | 新安装默认启用 | 普通图表默认读主网公开价；观察列表面板、研究团队与 `quant-engine` 读 Testnet 公开行情 | `bybit_trade` 仅本地预演（默认 24 USDT 上限）；原生执行须独立启动 `quant-engine-testnet`、操作员授权与策略审批 | DSH 凭证管理器或 AES-256-GCM（`$DSH_HOME/bybit-quant/`） | [Testnet 对账手册](docs/runbooks/testnet-reconciliation-owner.md) |
| **内部模拟盘**（`internal_paper`） | 按需启用 | 主网公开价（本地 JS 模拟）或每 60 秒刷新的 Testnet 合成报价（原生 Nautilus 服务） | 仅写入本地模拟账本；原生写入须显式开启 `paperControlEnabled` 并经 DSH 一次性审批 | `state.json` 或独立的已迁移 SQLite / PostgreSQL | [内部模拟盘手册](docs/runbooks/paper-service.md) |
| **Demo**（`env: demo`） | 按需启用 Demo Profile | 主网公开行情；由 `quant-engine-demo` 提供签名 Demo 账簿 | 面板只读；原生 IOC 限价、撤单与条件止盈止损须本地启动器单独授权；紧急停止须独立 `demoEntryControlSocket` 与 DSH 一次性审批 | `$DSH_HOME/bybit-quant/demo/` + 原生进程数据库 | [Demo 对账手册](docs/runbooks/demo-reconciliation-owner.md) |
| **Mainnet**（`env: live`） | 默认关闭 | 主网公开行情；由 `quant-engine-mainnet-owner` 提供签名主网账簿 | 默认以保护状态启动；拒绝带钱包划转权限的 OAuth 授权；首笔真实订单须本机操作员接管；自主循环每周期最多提交一笔已审策略清单内的限额提案，禁止反向翻仓 | `$DSH_HOME/bybit-quant/live/` + 已迁移数据库（`>= 0035_mainnet_proposal_timing`） | [主网对账与首单手册](docs/runbooks/mainnet-reconciliation-owner.md) |

- **凭证加密保护**：桌面端连接由 DSH 凭证管理器托管；终端命令与原生账户进程使用 **AES-256-GCM** 加密新凭证，macOS 将主密钥存入系统钥匙串，无桌面环境由部署者挂载受保护密钥文件。旧文件仍可兼容读取，并可通过 `protect` 命令就地迁移加密（[凭证保护与回滚手册](docs/runbooks/credential-storage.md)）。
- **确定性风控与幂等账本**：`quant-risk` 使用保守的 `Decimal` 算术将资金、持仓、挂单预留、保证金档位与亏损/回撤限额绑定到同一签名对账版本；`quant-data` 持久化幂等命令与只追加审计事件，使中断派发可按原始客户端订单 ID 安全对账。
- **应急停止与回滚**：策略回滚会立即停用调度、撤销授权、恢复上一份已审策略配置，并要求新的对账代次与重新授权。冻结与紧急撤单通过独立控制套接字与 DSH 一次性审批触发。

## 安装 Bundle

通过检查的 [CI 运行](https://github.com/XueHua-s/dsh-bybit-ai-quant/actions/workflows/ci.yml)会在 **Artifacts** 提供 `bybit-quant-ci-<实际检出 SHA>-<重试序号>` 下载（需必需验证、macOS 钥匙串、PostgreSQL、解包与 Gitleaks 扫描全部通过；GitHub 保留 14 天且需登录）。

将下载的 ZIP 解压到新目录，内含 `bybit-quant-dsh-plugin-1.8.6.tgz`、六个 `bybit_quant_*.whl` 工作区包、两份 CycloneDX SBOM、带哈希固定的 `native-runtime-requirements.txt`、`manifest.json` 和 `SHA256SUMS`。安装前先逐件校验：

```sh
sha256sum --check SHA256SUMS
# macOS 可改用：
shasum -a 256 --check SHA256SUMS
```

1. 将校验通过的 `bybit-quant-dsh-plugin-1.8.6.tgz` 放在长期保留目录中，在 DeepSeek Harness 打开 **插件 → 安装 Bundle** 并启用。
2. 打开 **Bybit → 设置 → 使用 Bybit OAuth 连接** 并按 UID 选择子账户。若浏览器未自动跳回，请在 5 分钟内将本次授权码填入 **兑换授权码**。需要本机 HTTP 代理时，为 DSH 配置启动环境，并为独立主网进程传入 `--proxy-url`。
3. 如需运行独立原生引擎，请按[安装已构建的原生引擎](#安装已构建的原生引擎)安装全部六个 wheel 与哈希依赖清单。

### 从源码构建

若暂无未过期的 CI 产物（需 Node.js `22.20.0`、`pnpm 12.6.0`、Python `3.12` + `uv`、`tar`、`unzip` 与 `gitleaks`）：

```sh
pnpm install --frozen-lockfile
uv sync --project python --locked --all-groups --extra postgres --extra vectorbt --extra qlib
artifact_dir="$(mktemp -d)/downloads"
node scripts/ci-artifacts.ts --output "$artifact_dir"
```

也可直接构建插件并在官方插件管理器中选择 `apps/dsh-plugin` 目录：

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm bundle:check
```

插件安装、升级、回退与卸载均须通过官方 Plugin Manager 执行，禁止手动修改受管理的 Harness Profile 文件（[Bundle 升级手册](docs/runbooks/dsh-bundle-upgrade.md)）。如需在临时 `DSH_HOME` 中复现完整的安装 → 升级 → 回退 → 卸载及状态哈希校验，可运行：

```sh
pnpm --dir apps/dsh-plugin run bundle:lifecycle
```

## AI 研究团队与内置技能

### 六项中英双语 DSH 技能

启用 DSH Skills 服务的 Profile 会自动发现以下六项双语技能，可通过官方 `skill` 工具按名称加载；所有实际操作仍受既有工具权限与操作员授权约束。

| 技能名称 | 用途 |
| --- | --- |
| [`bybit-quant-operations`](apps/dsh-plugin/skills/bybit-quant-operations/SKILL.md) | 诊断 Bundle 状态、交易环境、账户读取与原生服务健康度 |
| [`quantitative-market-analysis`](apps/dsh-plugin/skills/quantitative-market-analysis/SKILL.md) | 审查交易品种规则、流动性、盘口质量、指标与市场情绪 |
| [`quantitative-strategy-research`](apps/dsh-plugin/skills/quantitative-strategy-research/SKILL.md) | 基于限定研究证据提出并检验可证伪策略假设 |
| [`quantitative-backtesting`](apps/dsh-plugin/skills/quantitative-backtesting/SKILL.md) | 在显式成本、资金费率与时间切分下对比 Nautilus 回测 |
| [`portfolio-risk-management`](apps/dsh-plugin/skills/portfolio-risk-management/SKILL.md) | 核查已对账敞口、挂单预留、回撤基准与保护状态 |
| [`algorithm-repository-audit`](apps/dsh-plugin/skills/algorithm-repository-audit/SKILL.md) | 核对固定提交的上游源码、测试、许可证与兼容性 |

### 多角色 AI 研究团队与仓库来源取证

在 Testnet 模式下，`quant_start_research_team` 启动只读多角色研究流程（7 名分析师、组合经理冻结初稿、独立反方质询与到期价格跟踪），记录保存在 `research-team/`。仅已完成且具备终态提案的任务显示 **最终研究建议**；进行中、失败或超时任务仅保留单独标记的 **冻结初稿**，不具备决策或交易权限。

![安装后的 AI 研究团队面板展示合成任务中已接受、已尝试与未开始的角色状态](docs/research/research-team-zh.png)

打开 **Bybit → AI 研究团队 → 仓库来源取证**（或调用 `quant_get_research_reference`），可直接核验覆盖 **14 个已审仓库、26 个快照、131 个路径** 的固定提交源码（例如 TradingAgents `1.0.1` 的 `specs/skills/thesis-review/SKILL.md`）。源码、每份许可与声明分别按 SHA-256 独立校验，并严格标注为不可信外部数据（[已审来源清单](docs/research/github-repository-audit.md)）。

完整的 Bybit V5 只读工具、行情与状态工具、策略回测工具、AI 实验室工具与账本控制工具清单见[功能支持矩阵](docs/supported-matrix.md)；本地环回观察 API 与生成的 `@bybit-quant/quant-api-client` SDK 说明见[系统架构](docs/architecture.md)。

## 策略研究与 Nautilus 回测

所有离线策略评估均在 **NautilusTrader 1.231.0** 中执行，显式计入手续费、滑点、资金费率结算与严格按时间顺序切分的开发/样本外区间（[策略研究与审批手册](docs/runbooks/strategy-research-approval.md)）：

| 领域 | 已实现能力 |
| --- | --- |
| **内置策略家族** | 6 种已收盘 K 线策略（趋势强度、变化率、多周期动量、统计均值回归、波动率扩张、波动率状态）、固定 USDT **DCA 定投**、加权一致 **集成策略**、5 种 **市场事件策略**（资金费率基差、持仓量动量、爆仓失衡、盘口失衡、成交量分布）、挂单 **网格与做市**，以及 **双永续统计套利配对** |
| **因子、机器学习与强化学习** | 按时间隔离的 **Alpha158** 因子评估、参数敏感性网格（可选 **VectorBT** 初筛）、清除重叠标签的五因子岭回归、可选 **Qlib** 研究、组合清洗开发路径、**Double Q-learning** 敞口策略（`quant-engine-rl-study`）与 **杠杆保证金回放**（`quant-engine-margin-replay`） |
| **治理与隔离执行** | 可重启恢复的 SQLite / PostgreSQL 研究结果与模型注册库（`>= 0027_strategy_backtest_results`）、定期 Testnet 模型退化审查守护进程、前向模拟试运行（`candidate-paper-trial`）、限定范围 Testnet 审批与回滚（`approve-candidate`），以及无网络、镜像摘要固定的 Docker JavaScript 候选沙箱（`sandbox:run`） |

## 实测研究与验收证据

本项目如实公开包含负向结果在内的实测数据与复现命令，不以未经验证的回测宣传替代证据：

| 研究 / 验收项 | 实测结果 | 范围与证据 |
| --- | --- | --- |
| **四周冻结样本外动态选策**（`BTCUSDT` / `ETHUSDT`） | 扣成本后平均 **−0.895%**，同期现金 **0%**、同预算固定做多 **+1.722%** | 支持研究与模拟使用，未达到实盘准入基准（[复算证据 JSON](sdd/reports/evidence/selector-replay-1.7.2-2026-12-03.json)、[策略质量审查](sdd/reports/STRATEGY_QUALITY_REVIEW_2026-12-02.md)） |
| **仓库来源取证 vs 普通对话**（固定 5 题 Qwen3-4B 基线） | 普通对话 **0 / 4** 正例完整有据 | 面板与 `quant_get_research_reference` 按提交与 SHA-256 逐文件核验 14 仓库 / 26 快照（[1.7.6 验收](sdd/reports/ACCEPTANCE_1_7_6_2026-12-03.md)） |
| **历史主网 OAuth 检查** | 签名读取与 **16.6488 USDT** 保证金预演通过，订单与成交为 **0** | 因授权包含钱包划转权限，主网所有者按规则拒绝实盘派发（[2026-12-03 验收](sdd/reports/ACCEPTANCE_2026-12-03.md)） |
| **临时 DSH Plugin Manager 生命周期** | 安装、补丁升级、回退、拒绝更新自动恢复与卸载全部通过 | 已在 DSH `0.2.3-alpha.2` 与 Node.js `24.22.3` 验证并保全合成状态哈希（[Alpha 验收记录](sdd/reports/BUILD_REPORT_DSH_ALPHA_LIFECYCLE.md)） |

可用 `quant-engine-research selector-study-freeze` 与 `quant-engine-research selector-study-replay` 本地复算封存选策研究。完整项目验收矩阵见[当前验收审计](sdd/reviews/FINAL_ACCEPTANCE_AUDIT.md)。

## 安装已构建的原生引擎

Bundle `1.8.6` 配套的引擎 `0.5.5` 需要 `bybit-quant-execution >= 0.1.1` 与 `bybit-quant-data >= 0.2.2`（主网账户进程须应用 Alembic 迁移 `0035_mainnet_proposal_timing` 或更高版本）。在解压并校验 `SHA256SUMS` 的 CI 产物目录中，无需源码检出即可在全新 Python 3.12 环境中安装基础原生引擎（请保留旧环境以便回退）：

```sh
uv venv --python 3.12 .venv/bybit-native
uv pip install --python .venv/bybit-native/bin/python --no-deps --require-hashes -r native-runtime-requirements.txt
uv pip install --python .venv/bybit-native/bin/python --no-deps ./bybit_quant_*.whl
.venv/bybit-native/bin/python -I -m quant_engine.bybit_mainnet_launcher preflight --help
.venv/bybit-native/bin/quant-engine-research --help
```

### 启动独立公开 Testnet 行情引擎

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

在独立的非秘密配置 Bundle 中设置 `engineCapabilitySocket`（[桌面行情接入指南](docs/runbooks/desktop-public-market.md)）。所有原生服务仅监听本地环回地址，支持 SQLite（`pnpm db:upgrade` / `pnpm db:restore <备份文件> <新路径> --sha256 <哈希>`）与 PostgreSQL（`--postgres-service`）、Parquet/DuckDB 历史归档，以及基于 `compose.yaml` 的 OpenTelemetry + Prometheus 监控（[引擎手册](docs/runbooks/engine-service.md) · [本地基础设施手册](docs/runbooks/local-compose.md)）。

### 终端 OAuth 与环境变量凭证

无桌面环境可使用随包 OAuth 命令（默认 Testnet，`--env=live` 切换主网，使用 PKCE 与 `127.0.0.1` 回调）：

```sh
pnpm --filter @bybit-quant/dsh-plugin oauth -- start
pnpm --filter @bybit-quant/dsh-plugin oauth -- exchange
pnpm --filter @bybit-quant/dsh-plugin oauth -- accounts
pnpm --filter @bybit-quant/dsh-plugin oauth -- select <sub_member_id>
```

环境变量凭证同样受支持（Testnet：`BYBIT_API_KEY` / `BYBIT_API_SECRET`；Demo：`BYBIT_DEMO_API_KEY` / `BYBIT_DEMO_API_SECRET`；Mainnet：`BYBIT_MAINNET_API_KEY` / `BYBIT_MAINNET_API_SECRET`）。原生 Demo/Testnet 启动器使用 `quant-engine-bybit-owner`；主网操作员使用 `pnpm mainnet:owner link-dsh` 与 `pnpm mainnet:owner preflight`（[主网 OAuth 与预检](docs/runbooks/mainnet-reconciliation-owner.md#connect-with-bybit-oauth)）。

### 平台与依赖说明

- **Apple Silicon macOS 预编译包**：上游 `nautilus-trader 1.231.0` 的 CPython 3.12 Apple Silicon wheel 面向 **macOS 26 及以上**；macOS 15 会回退为源码编译并因上游缺少 Cargo 工作区成员而失败（[PyPI 元数据](https://pypi.org/pypi/nautilus-trader/1.231.0/json) · [macOS 15 实测](https://github.com/XueHua-s/dsh-bybit-ai-quant/actions/runs/47008041899/job/143918325378)）。
- **锁定 `fsspec` 安全覆盖**：上游 NautilusTrader `1.231.0` 固定了含公开漏洞的 `fsspec 2026.2.0`（[PYSEC-2026-4217](https://osv.dev/vulnerability/PYSEC-2026-4217)）。锁定后的 `uv` 工作区与 `native-runtime-requirements.txt` 已解析修复版 `fsspec 2026.6.0`；普通 `pip` 会拒绝该版本约束。
- **复算冻结研究**：复现已发布的 v4 选策研究需匹配相同的操作系统、架构、Python 版本及依赖（基础清单包含 `six==1.17.0`）。可选 PostgreSQL、VectorBT 与 Qlib 扩展需在源码目录通过锁定 `uv` 工作区安装。

## 架构与工作区结构

Nx 可自动发现全部 9 个项目及其跨语言依赖图（`pnpm exec nx show projects`、`pnpm graph`）。完整架构图与信任边界见[系统架构说明](docs/architecture.md)。

```text
apps/dsh-plugin/                DSH Host、React 浏览器面板、工具、6 项双语技能、CLI 与测试
packages/ts/quant-contracts/    共享 TypeScript 行情与指标 DTO
packages/ts/quant-api-client/   基于 OpenAPI 生成的引擎/账户 SDK 与 Ajv 运行时校验
python/apps/quant-engine/       独立行情引擎、研究 CLI，以及模拟/Demo/Testnet/主网进程
python/packages/quant-data/     SQLAlchemy 模型、Alembic 迁移与幂等命令账本
python/packages/quant-risk/     纯确定性 Decimal 风控否决包（无网络访问）
python/packages/quant-execution/ NautilusTrader 1.231.0 回放、隔离沙箱与门禁适配器
python/packages/quant-portfolio/ 确定性目标敞口规划包
python/packages/quant-strategies/ K 线、DCA、集成、市场事件、挂单与配对策略家族
contracts/                      版本化 OpenAPI v1 规范与 JSON Schema
docs/                           架构、功能矩阵、面板预览、运维手册与发展路线
sdd/                            Brainstorm、Define、Design 规格、交接与验收审计报告
```

## 已知限制

- **真实交易所成交验收仍处于开放状态**：隔离 Nautilus 沙箱已验证成交、撤单、减仓、平仓与租约丢失恢复，但 Testnet（签名下单预检收到 Bybit `10024`）、Demo 与 Mainnet 真实交易所成交验收仍待完成（[当前验收审计](sdd/reviews/FINAL_ACCEPTANCE_AUDIT.md)）。
- **主网首单须本机接管**：即使已配置独立主网进程与已审策略清单，首笔真实主网订单仍必须由操作员在本机接管并核对账本后，方可启用自主调度循环。
- **样本外策略收益未达实盘准入标准**：四周冻结动态选策收益（−0.895%）低于现金（0%）与被动做多（+1.722%）；所有研究结果不构成投资建议或实盘盈利保证。
- **范围边界**：杠杆历史回放仅按小时标记价模拟单个 USDT 永续持仓；仓库来源取证仅核验指定提交与文件的 SHA-256 及摘录，不构成法律合规意见或全仓库代码审计。

## 开发与验证

完成[贡献者环境准备](CONTRIBUTING.md#prepare-a-checkout)（Node.js `22.20.0`、`pnpm 12.6.0`、Python `3.12` + `uv`、`gitleaks`，以及用于面板浏览器测试的本机 Google Chrome）后执行：

```sh
pnpm install --frozen-lockfile
uv sync --project python --locked --all-groups
pnpm run verify             # 构建、Oxfmt、Oxlint、严格 TS、Bundle 校验、SDK 与单元测试
pnpm run typecheck:tests    # 测试代码严格类型检查
pnpm --filter @bybit-quant/dsh-plugin run test:panel  # Chrome Playwright 面板布局与交互测试
pnpm python:lint && pnpm python:typecheck && pnpm python:test
pnpm run check              # 完整本地验证（含 OpenAPI、依赖审计与 Gitleaks 扫描）
pnpm run sbom               # 重新生成 TypeScript CycloneDX SBOM
```

使用 `pnpm dev` 监听并实时构建 Host 与 Client；使用 `pnpm exec nx run @bybit-quant/dsh-plugin:test:network` 运行公开只读 Testnet 冒烟测试。如需启用仓库内置 Git 钩子（`.githooks`），请执行 `git config --local core.hooksPath .githooks`。CI 禁止连接主网或发送真实订单（[CI 工作流](.github/workflows/ci.yml) · [发布验证指南](docs/releasing.md)）。

## 常见问题（FAQ）

- **Bybit AI Quant（`dsh-bybit-ai-quant`）是什么？** 它是面向 **DeepSeek Harness（DSH）** 的开源插件包（`@bybit-quant/dsh-plugin`）与独立 Python 引擎（`bybit-quant-engine`，基于 **NautilusTrader 1.231.0**），集成 Bybit V5 标的动态发现、带 GitHub 源码取证的多角色 AI 研究、确定性回测，以及按环境隔离的内部模拟盘、Demo、Testnet 与 Mainnet 风控执行进程。
- **安装插件或连接 Bybit OAuth 会自动开启实盘交易吗？** 不会。新安装默认处于 `env: testnet` 且 `aiBackgroundLoopEnabled: false`。DSH Host 的 `bybit_trade` 工具在所有环境中均仅作本地预演（`dryRun: false` 返回 `execution_authority_unavailable`）。主网执行必须独立启动原生 Python 所有者进程、使用不含钱包划转权限的受限凭证与限时操作员授权，并由操作员在本机接管首笔真实订单。
- **支持哪些 Bybit 市场？** 通过 Bybit V5 Instrument Info 动态发现现货（Spot）与 USDT 线性永续合约，不硬编码单一币种；USDC 永续、反向合约与期权属于后续扩展范围（详见[功能支持矩阵](docs/supported-matrix.md)）。
- **与普通指标交易机器人有何区别？** 系统将控制平面（DSH Host、React 面板、AI 研究）与交易数据平面（Python 引擎、SQLAlchemy/Alembic 账本、`quant-risk` 的 `Decimal` 确定性风控否决引擎、NautilusTrader 执行层）彻底解耦；外部新闻、GitHub 代码与模型输出统一隔离为不可信数据，无法绕过风控校验。
- **如何在 DeepSeek Harness 中安装？** 下载已校验的 `bybit-quant-ci-*` 产物包（或从源码构建），通过 DSH 官方 Plugin Manager（`install_bundle`）安装，不要手动编辑 Harness Profile 中受管理的 `package.json` 或 `cordis.patch.yml`。详见[安装 Bundle](#安装-bundle) 与[升级回滚手册](docs/runbooks/dsh-bundle-upgrade.md)。
- **项目开源协议是什么？** 仓库根目录采用 **MIT** 协议；`python/packages/quant-execution` 为 `MIT AND LGPL-3.0-only`（因 `paper_sandbox.py` 改编自固定版本 NautilusTrader `1.231.0` 源码），详见[许可证范围](#许可证范围)。

## 项目与社区

- [GitHub Discussions](https://github.com/XueHua-s/dsh-bybit-ai-quant/discussions) — 安装答疑、使用交流与策略研究讨论。
- [发展路线（EN/ZH）](docs/roadmap.md) 与 [更新日志](CHANGELOG.md) — 已交付里程碑、版本记录、开放验收项与社区共建方向。
- [贡献指南](CONTRIBUTING.md) 与 [发布验证指南](docs/releasing.md) — 开发环境配置、面板测试、提交审核与产物校验流程。
- [维护与问题分流政策](docs/maintenance.md) — 问题路由、安全优先分级标准、依赖更新配置（[Dependabot](.github/dependabot.yml)）与发布卫生。
- [行为准则](CODE_OF_CONDUCT.md) 与[安全政策](SECURITY.md) — 社区规范与私密漏洞披露流程。
- [Issue 模板](.github/ISSUE_TEMPLATE/) 与 [Pull Request 检查清单](.github/PULL_REQUEST_TEMPLATE.md)。
- [代理协作规则](AGENTS.md)、[llms.txt](llms.txt) 与 [llms-full.txt](llms-full.txt) — 仓库工程边界与面向 AI 引擎的完整纯文本索引。

## 许可证范围

仓库根目录采用 **MIT** 许可证（[LICENSE](LICENSE)）。`python/packages/quant-execution` 为混合许可包，元数据声明为 `MIT AND LGPL-3.0-only`：其中 [paper_sandbox.py](python/packages/quant-execution/src/quant_execution/paper_sandbox.py) 改编自固定版本 NautilusTrader `1.231.0` 源码并保留 `LGPL-3.0-only`，其余原创执行代码采用 MIT。该包的源码与 wheel 均附带 [NOTICE.md](python/packages/quant-execution/NOTICE.md) 和 `LICENSES/`（含 LGPLv3 及其引用的 GPLv3 基础条款）；随附 GPL 文本不改变原创 MIT 文件或第三方依赖的原有许可。
