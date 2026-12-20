# Contributing to Bybit AI Quant

Start with [the project rules](AGENTS.md), [architecture](docs/architecture.md), and the [feature matrix](docs/supported-matrix.md). See the [maintenance and triage policy](docs/maintenance.md), the [Code of Conduct](CODE_OF_CONDUCT.md), and the [Security Policy](SECURITY.md) before opening an issue or pull request.

The DSH plugin lives in `apps/dsh-plugin`. Shared TypeScript modules live under `packages/ts`. Native services and their libraries live under `python/apps` and `python/packages`.

## Prepare a checkout

Use the Node version in `.node-version`, pnpm from the root package manifest and Python 3.12 with uv. The secret scanner and pre-push checks require Gitleaks. The CI workflow records the tool versions it uses.

```sh
pnpm install --frozen-lockfile
uv sync --project python --locked --all-groups
pnpm exec nx show projects
pnpm run verify
pnpm run typecheck:tests
```

## Test panel changes

After building, run the browser check with a locally installed Google Chrome. The runner uses Playwright Core, an isolated browser context, fixture data and intercepted requests. It does not need a DSH login or an exchange connection. The test checks the rendered bundle in wide and narrow host slots. The optional output directory receives local screenshots.

```sh
pnpm run build
pnpm --filter @bybit-quant/dsh-plugin run test:panel
BQ_PANEL_SCREENSHOTS="$(mktemp -d)" pnpm --filter @bybit-quant/dsh-plugin run test:panel
```

Use the [panel guide](docs/panel/README.md) to check copy and interaction details. Add Chinese and English strings together. Cover keyboard focus, loading, cancellation, stale and incomplete evidence, narrow tables and error recovery. Keep native execution separate from browser controls.

## Before requesting review

Use the [pull request template](.github/PULL_REQUEST_TEMPLATE.md) and check the items below:

- Describe the problem, how to reproduce it with fixtures, the expected result and the tests you ran. Record skipped checks and their prerequisites. Keep screenshots free of personal names, workspaces and account information.
- Update `README.md`, `README.zh-CN.md`, `CHANGELOG.md`, `docs/supported-matrix.md`, `docs/architecture.md`, `llms.txt`, and `llms-full.txt` when public workflows, tools, or boundaries change. Reserve package version increases for approved releases following the [release guide](docs/releasing.md).
- Run `pnpm run security:secrets` and `pnpm run security:deps`. If dependencies change, regenerate both SBOMs with `pnpm run sbom` and `pnpm exec nx run quant-data:sbom`. Check third-party notices against the shipped JavaScript.
- Verify an installable change with `pnpm --filter @bybit-quant/dsh-plugin run bundle:lifecycle` using a disposable profile. Keep real credentials, local ledgers, private profiles and authorization material out of fixtures and patches.
- For native changes, run `pnpm python:lint`, `pnpm python:typecheck` and `pnpm python:test`. Never send an order or connect to a Mainnet account during tests. Use isolated fixtures for financial actions.

To enable the opt-in repository Git hooks (pre-commit and pre-push checks via `.githooks`), run `git config --local core.hooksPath .githooks`.

Discuss a possible vulnerability privately using [the security reporting guide](SECURITY.md).
