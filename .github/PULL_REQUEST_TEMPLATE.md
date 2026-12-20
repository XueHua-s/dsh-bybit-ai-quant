## Summary

<!-- Describe the problem, the change, and the user-visible effect. Link a related issue when applicable. -->

## Scope and safety impact

- Affected project(s): <!-- e.g., @bybit-quant/dsh-plugin, @bybit-quant/quant-api-client, quant-engine, quant-risk, quant-data, docs, CI -->
- Safety & compatibility impact: <!-- State any change to defaults, OAuth/credential boundaries, migrations, OpenAPI contracts, Bundle format, or execution gates. -->
- Fixture reproduction: <!-- Describe how to verify the change using synthetic fixtures or public Testnet data only. Never include secrets or real account data. -->

## Review checklist

- [ ] Handwritten source files remain within the 500-line limit, use strict TypeScript without `any`, and keep logic at the owning boundary ([architecture](https://github.com/XueHua-s/dsh-bybit-ai-quant/blob/main/docs/architecture.md), [AGENTS.md](https://github.com/XueHua-s/dsh-bybit-ai-quant/blob/main/AGENTS.md)).
- [ ] Behavior changes include fixture-based regression tests covering expected outputs and error/refusal paths; no test connects to Mainnet or submits live orders.
- [ ] Applicable bilingual docs (`README.md`, `README.zh-CN.md`), `CHANGELOG.md`, UI strings (EN/ZH), `docs/supported-matrix.md`, `docs/architecture.md`, `llms.txt`, `llms-full.txt`, and runbooks are updated together.
- [ ] Dependency changes include regenerated SBOMs (`pnpm run sbom` and `pnpm exec nx run quant-data:sbom`) and checked third-party notices.
- [ ] No credentials, `.env` files, personal account screenshots, unrelated lockfile churn, or unverified publication/deployment claims.

## Verification

<!-- List exact commands, exit status, and any skipped or blocked checks with reasons. -->

| Check | Result or reason not run |
| --- | --- |
| `pnpm run verify && pnpm run typecheck:tests` | |
| `pnpm --filter @bybit-quant/dsh-plugin run test:panel` | |
| `pnpm python:lint && pnpm python:typecheck && pnpm python:test` | |
| `pnpm run security:secrets && pnpm run security:deps` | |
| `pnpm --filter @bybit-quant/dsh-plugin run bundle:lifecycle` (for packaging/manifest changes) | |

## Screenshots or output (optional)

<!-- Attach fixture-only panel screenshots or concise command output. Remove personal paths, workspaces, and account identifiers. -->
