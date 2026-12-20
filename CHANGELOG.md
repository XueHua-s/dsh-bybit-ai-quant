# Changelog

All notable changes to Bybit AI Quant are documented here. Dates and version entries reflect repository builds and recorded acceptance reports; live exchange fill acceptance remains tracked separately in [the acceptance audit](sdd/reviews/FINAL_ACCEPTANCE_AUDIT.md).

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html) where applicable.

## [Unreleased]

### Added
- Project SVG icons ([docs/assets/icon.svg](docs/assets/icon.svg) and cohesive static [apps/dsh-plugin/icon.svg](apps/dsh-plugin/icon.svg)).
- Open-source community governance and templates: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [docs/maintenance.md](docs/maintenance.md), [docs/roadmap.md](docs/roadmap.md), [docs/architecture.md](docs/architecture.md), [docs/supported-matrix.md](docs/supported-matrix.md), [docs/releasing.md](docs/releasing.md), [.github/ISSUE_TEMPLATE/](.github/ISSUE_TEMPLATE/), [.github/PULL_REQUEST_TEMPLATE.md](.github/PULL_REQUEST_TEMPLATE.md), and [.github/dependabot.yml](.github/dependabot.yml).
- Machine-readable AI discovery indexes: [llms.txt](llms.txt) and [llms-full.txt](llms-full.txt).

### Changed
- Restructured [README.md](README.md) and [README.zh-CN.md](README.zh-CN.md) with centered project branding, badges, goal routing tables, offline panel screenshots, and explicit safety/acceptance summaries while preserving existing documentation anchors.
- Updated [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md) to align with the community triage policy, Code of Conduct, and PR checklist.

## [Bundle 1.8.6 / Engine 0.5.5] - 2026-12-14

### Added
- Bilingual dashboard panel walkthrough and offline Playwright-captured light/dark previews in [docs/panel/README.md](docs/panel/README.md), backed by `pnpm --filter @bybit-quant/dsh-plugin run test:panel`.
- Bundled third-party license verification (`apps/dsh-plugin/docs/THIRD_PARTY_NOTICES.txt`) checked during CI artifact packaging.

### Changed
- Improved Bybit panel layout, navigation, market chart readability, keyboard focus flow, and accessibility across wide and narrow DSH host slots.

## [Bundle 1.8.5 / Engine 0.5.5] - 2026-12-13

### Fixed
- Bind manual Mainnet approval to one observed contract and exchange manual Bybit OAuth authorization codes using the active PKCE verifier ([acceptance 1.8.5](sdd/reports/ACCEPTANCE_DSH_MANUAL_PKCE_1_8_5.md)).

## [Bundle 1.8.4 / Engine 0.5.5] - 2026-12-13

### Fixed
- Restore a keyboard-accessible scrollbar to the Bybit sidebar panel ([acceptance 1.8.4](sdd/reports/ACCEPTANCE_DSH_SCROLL_1_8_4.md)).

## [Bundle 1.8.3 / Engine 0.5.5] - 2026-12-12

### Added
- Verified standalone native engine downloads (all six workspace wheels plus hash-pinned `native-runtime-requirements.txt`) with `bybit-quant-execution >= 0.1.1` and `bybit-quant-data >= 0.2.2` ([acceptance 1.8.3](sdd/reports/ACCEPTANCE_1_8_3_2026-12-12.md)).

### Fixed
- Harden local Bybit OAuth and Mainnet handoff, proposal timing recovery (`0035_mainnet_proposal_timing`), and DSH reconciliation status reporting.

## [Bundle 1.7.8] - 2026-12-04

### Added
- Identify the public market data source beside chart prices and clear stale quotes on symbol, market, or interval changes ([acceptance 1.7.8](sdd/reports/ACCEPTANCE_1_7_8_2026-12-04.md)).

## [Bundle 1.7.7] - 2026-12-04

### Fixed
- Keep unfinished, failed, or timed-out AI research drafts labeled separately as **Frozen draft** without decision or trading authority ([acceptance 1.7.7](sdd/reports/ACCEPTANCE_1_7_7_2026-12-04.md)).

## [Bundle 1.7.6] - 2026-12-03

### Added
- Verified CI download bundles (`bybit-quant-ci-<sha>-<attempt>`) containing the DSH `.tgz`, six workspace wheels, CycloneDX SBOMs, hash-pinned runtime requirements, `manifest.json`, and `SHA256SUMS` after expanded Gitleaks scanning ([acceptance 1.7.6](sdd/reports/ACCEPTANCE_1_7_6_2026-12-03.md)).
- Tool contract validation and **Repository source evidence** covering 14 reviewed GitHub repositories, 26 snapshots, and 131 verified paths with independent SHA-256 and license proofs.

## [Bundle 1.7.0 – 1.7.5] - 2026-12-03

### Added
- AES-256-GCM encryption for standalone credentials and terminal OAuth (macOS Keychain or headless operator key file) plus explicit `protect` migration.
- Isolated Demo account dashboard, risk ledger separation, recent fills/history queries, narrow-screen scrollable tables, and separately approved Demo emergency stop.
- Protected autonomous Mainnet proposal loop design and local implementation coverage (subject to first-order local operator takeover and open venue acceptance).
- Frozen four-week out-of-sample BTCUSDT/ETHUSDT selector study (`selector-study-freeze` / `selector-study-replay`) and six bundled bilingual DSH skills.
