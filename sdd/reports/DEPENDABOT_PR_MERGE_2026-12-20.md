# Dependabot PR Integration Audit Report (2026-12-20)

## Summary

Combined 22 of 24 open Dependabot PRs (`#2`-`#25`) for `XueHua-s/dsh_bybit_plugin` onto local `main` via `--no-ff` merges across three verified ecosystem branches, regenerated both CycloneDX SBOMs (`sbom.cdx.json` and `sbom.python.cdx.json`), and ran combined verification gates. Held 2 major bumps (`#18` `cryptography 51.0.1` and `#21` `typescript 7.0.2`) due to verified upstream incompatibilities.

**Publication status:** Local integration only. Nothing has been pushed to `origin`, no remote branches have been deleted, and no GitHub PRs have been merged or closed. Pending final pre-push audit by the review team.

## Git Lineage & Remote Scope

- Base commit (`origin/main` and starting local `main`): `47df4f954e83dde61c4ed095f4485dece2ea0916`
- Remote heads (`git ls-remote --heads origin`): `25` (`main` + 24 `dependabot/*` branches matching PRs `#2`-`#25`; zero unexpected branches)
- Open PRs (`gh pr list --state open --limit 100`): `24` (`#2`-`#25`); previously merged PRs: `1` (`#1`)
- Ecosystem branch merges onto local `main` (`git merge --no-ff`):
  1. `swarm/gh-actions` @ `fc5ec1e3833e3f0f42b5886d42688badda30ffd0` → merge commit `7e934f12e9d0439786024988d9f0e22c70f5e9ea` (5/5 PRs: `#2`-`#6`)
  2. `swarm/ts-deps` @ `ec1ac8c1e39b7f557183e7462d911dbd8d5b4e64` → merge commit `be789b87e4ebcf94acf30b5d9611a972ea1d0562` (8/9 PRs: `#8`, `#10`, `#11`, `#13`, `#16`, `#17`, `#19`, `#25`; `#21` held)
  3. `swarm/py-deps` @ `2ddfbd9537c44ba714d49c9d9c6ddfe974036afd` → merge commit `577d0fe93e9fa153cbad6fd9d727d642d7faae88` (9/10 PRs: `#7`, `#9`, `#12`, `#14`, `#15`, `#20`, `#22`, `#23`, `#24`; `#18` held)
- SBOM regeneration and this report are committed directly on top of `577d0fe93e9fa153cbad6fd9d727d642d7faae88`.
- Ancestor check (`git merge-base --is-ancestor <pr_head> HEAD` at `577d0fe`): **22/22 merged PR heads = YES**, **2/2 held PR heads (`#18`, `#21`) = NO**.

## Complete PR Matrix (`#1`-`#25`)

CI status snapshot captured directly via `gh pr list --state open --limit 100` prior to committing (`verify` = Nx/TS/Python/Bundle/security, `pg` = PostgreSQL schema, `macos` = macOS Keychain, `artifacts` = Verified Bundle/native downloads, `net` = non-blocking Bybit Testnet smoke). `net=FAILURE` (HTTP 403) occurs across all PRs and `main`.

| PR | Branch | Package Change | Head SHA | Status | CI Snapshot & Notes |
| --- | --- | --- | --- | --- | --- |
| `#1` | `codex/bybit-ai-quant-sdd` | Foundation PR (pre-existing) | `2397c3feb2142a9b1848b68d2b525ca14683ba05` | already merged | Merged `2026-12-20T12:45:38Z` (ancestor of `47df4f9`). |
| `#2` | `dependabot/github_actions/actions/setup-python-7` | `actions/setup-python` `5` → `7` | `73e4aac8af32b9ad53e6c84a0f8e60147e07d28f` | merged | `verify=FAILURE`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SKIPPED`, `net=FAILURE`. `setup-python@v7` succeeded; failure was unrelated timing race in `test_native_restart_reconciles_original_fill_without_rearming_execution` (see Notes). |
| `#3` | `dependabot/github_actions/pnpm/action-setup-6` | `pnpm/action-setup` `4` → `6` | `40bb7e4ac916deb781edd26cca91f84a63137112` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. |
| `#4` | `dependabot/github_actions/actions/checkout-7` | `actions/checkout` `4` → `7` | `99c425ad777c0c34236e0f12146f7814f171345c` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. Adjacent-line conflict resolved in `swarm/gh-actions`. |
| `#5` | `dependabot/github_actions/actions/setup-node-7` | `actions/setup-node` `4` → `7` | `59d894ca0a8ca38c3cf74e880e7e27fb48646074` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. |
| `#6` | `dependabot/github_actions/astral-sh/setup-uv-7` | `astral-sh/setup-uv` `6` → `7` | `1688b588c337d16987e9936bf4496741d478a588` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. |
| `#7` | `dependabot/uv/python/opentelemetry-exporter-otlp-proto-common-1.46.2` | `opentelemetry-exporter-otlp-proto-common` `1.45.2` → `1.46.2` | `a69477880091d0dc298e45ed8a6efcbf8a5072bf` | merged | `verify=IN_PROGRESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=-`, `net=FAILURE`. Also bumps transitive `opentelemetry-proto` `1.45.2` → `1.46.2`. |
| `#8` | `dependabot/npm_and_yarn/vitest-5.1.2` | `vitest` `^4.0.0` (`4.1.12`) → `^5.1.2` (`5.1.2`) | `8aad9400b3ef6231aa4b7a588d08bec470b9c440` | merged | `verify=IN_PROGRESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=-`, `net=FAILURE`. Verified locally (`7/7` files, `52/52` tests). |
| `#9` | `dependabot/uv/python/fastapi-0.168.1` | `fastapi` `0.163.1` → `0.168.1` | `b04d8e694b009b64834b339a6ebbe9b1946a4ef9` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. |
| `#10` | `dependabot/npm_and_yarn/types/react-19.3.4` | `@types/react` `^19.3.0` → `^19.3.4` | `02ecfa0ffffdf93e6a3e0b0e765ed4ee00486bd3` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. |
| `#11` | `dependabot/npm_and_yarn/playwright-core-1.66.0` | `playwright-core` `1.62.1` → `1.66.0` | `f4bced533db8c651214f204cdef8b7e39666d72e` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. |
| `#12` | `dependabot/uv/python/httpx-0.29.0` | `httpx` `0.28.1` → `0.29.0` | `b71824d10a08d32d4d93e50c9adeaf6743b2a4dc` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. Dev dep. |
| `#13` | `dependabot/npm_and_yarn/lefthook-2.3.3` | `lefthook` `2.2.2` → `2.3.3` | `6571fd149bc5697a0103376f672dd96614cd23df` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. Verified live during git hooks. |
| `#14` | `dependabot/uv/python/pydantic-2.14.4` | `pydantic` `2.14.3` → `2.14.4` | `fd39b67ec80c7d4d6cfb3d52723e4069a2210eb7` | merged | `verify=IN_PROGRESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=-`, `net=FAILURE`. Also bumps `pydantic-core` `2.50.4` → `2.50.5`. |
| `#15` | `dependabot/uv/python/psycopg-3.3.10` | `psycopg` `3.3.8` → `3.3.10` | `00a023dbecdfdfecb768629ee92e5b4dc5720b16` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. |
| `#16` | `dependabot/npm_and_yarn/tsdown-0.23.10` | `tsdown` `^0.23.7` → `^0.23.10` | `7c29c73c16e92dc671db9d4f94962204c66caf90` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. |
| `#17` | `dependabot/npm_and_yarn/oxfmt-0.83.0` | `oxfmt` `0.80.0` → `0.83.0` | `2cc6f8225dc75d42eab993cd680ea6fc34bac86a` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. |
| `#18` | `dependabot/uv/python/cryptography-51.0.1` | `cryptography` `50.0.2` → `51.0.1` | `4a4c4a86ad184cba1fcb7ad92238d7544a4d842a` | **held** | `verify=FAILURE`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SKIPPED`, `net=FAILURE`. See Blocker Analysis below. |
| `#19` | `dependabot/npm_and_yarn/oxlint-1.98.0` | `oxlint` `^1.94.0` → `^1.98.0` | `dce770fab49c70a15c09abbad0c709d3a37b1012` | merged | `verify=IN_PROGRESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=-`, `net=FAILURE`. Adjacent-line conflict resolved in `swarm/ts-deps`. |
| `#20` | `dependabot/uv/python/pandas-3.1.2` | `pandas` `3.1.1` → `3.1.2` | `6ca580ec5041fe5fcf28acba2511ecd1f96e39cf` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. |
| `#21` | `dependabot/npm_and_yarn/typescript-7.0.2` | `typescript` `^5.9.3` → `^7.0.2` | `91f68e7a563d78adfc7436f04a35b0f5b2fb59c0` | **held** | `verify=FAILURE`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SKIPPED`, `net=FAILURE`. See Blocker Analysis below. |
| `#22` | `dependabot/uv/python/msgspec-0.23.0` | `msgspec` `0.22.0` → `0.23.0` | `1147cc15b276a91f10e2699c86372da040cd917d` | merged | `verify=IN_PROGRESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=-`, `net=FAILURE`. |
| `#23` | `dependabot/uv/python/sqlalchemy-2.1.10` | `sqlalchemy` `2.1.8` → `2.1.10` | `ee4ef10600b7d35b498368051da5f729cc0ca47b` | merged | `verify=SUCCESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=SUCCESS`, `net=FAILURE`. |
| `#24` | `dependabot/uv/python/websockets-17.4` | `websockets` `15.0.1` → `17.4` | `16528bda7ba6ba19c4418a14389cdc6ee97ec4ce` | merged + adapted | `verify=IN_PROGRESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=-`, `net=FAILURE`. Adapted in `2ddfbd9` (`bybit_websocket.py:101`). |
| `#25` | `dependabot/npm_and_yarn/types/node-22.20.8` | `@types/node` `^22.20.5` → `^22.20.8` | `f94e5b10e8b8c26a36a5bf11dbf6b4c32f3ff854` | merged | `verify=IN_PROGRESS`, `pg=SUCCESS`, `macos=SUCCESS`, `artifacts=-`, `net=FAILURE`. Adjacent-line conflict resolved in `swarm/ts-deps`. |

## Compatibility Changes & Lockfile / SBOM Deltas

### `websockets 17.4` Compatibility Fix (`#24`)

- `python/apps/quant-engine/pyproject.toml`: widened `websockets>=15,<16` → `websockets>=15,<18` (and bumped `opentelemetry-exporter-otlp-proto-common==1.45.2` → `1.46.2` from `#7`).
- `python/apps/quant-engine/src/quant_engine/bybit_websocket.py:101` (commit `2ddfbd9`, 105 lines total): `websockets 17` widened `Response.body` to `bytes | bytearray`, which `pyright` caught at the `http_cooldown_seconds(..., body=...)` boundary. Changed:
  - `body=response.body,` → `body=bytes(response.body),`
  - Preserves immutable `bytes` input contract without loosening types or adding `# type: ignore`.

### Exact Python Lockfile Delta (`python/uv.lock`)

Direct TOML diff against `origin/main:python/uv.lock` confirms **11** third-party packages bumped, **0** added, **0** removed, **0** downgraded, **0** multi-version duplicates (earlier `py-deps` note referencing `12` counted the editable rebuild of `bybit-quant-engine==0.5.5` shown by `uv sync`):

1. `fastapi`: `0.163.1` → `0.168.1`
2. `httpx`: `0.28.1` → `0.29.0`
3. `msgspec`: `0.22.0` → `0.23.0`
4. `opentelemetry-exporter-otlp-proto-common`: `1.45.2` → `1.46.2`
5. `opentelemetry-proto`: `1.45.2` → `1.46.2` (transitive from `#7`)
6. `pandas`: `3.1.1` → `3.1.2`
7. `psycopg`: `3.3.8` → `3.3.10`
8. `pydantic`: `2.14.3` → `2.14.4`
9. `pydantic-core`: `2.50.4` → `2.50.5` (transitive from `#14`)
10. `sqlalchemy`: `2.1.8` → `2.1.10`
11. `websockets`: `15.0.1` → `17.4`

Preserved pins: `cryptography==50.0.2`, `mlflow==3.18.0`, `opentelemetry-api==1.45.2`, `opentelemetry-sdk==1.45.2`.

### SBOM Regeneration

- `sbom.cdx.json` (`pnpm run sbom`, `tools.components[0]` = `pnpm 12.6.0`): `238` → `234` components (`+0` added names, `-1` removed name `dts-resolver` via `rolldown-plugin-dts` bump, `89` version changes reflecting the 8 merged TS PRs, platform bindings, and transitive bumps). Zero `file://`, `/Users/`, or username leaks.
- `sbom.python.cdx.json` (`pnpm exec nx run quant-data:sbom`, `cyclonedx-py 8.0.1`): `252` → `252` components (`+0` added, `-0` removed, exactly `11` changed versions matching the `uv.lock` TOML diff above). Zero `file://`, `/Users/`, or username leaks.

## Blocker Analysis (Held PRs)

### PR `#18`: `cryptography` `50.0.2` → `51.0.1` (`4a4c4a86ad184cba1fcb7ad92238d7544a4d842a`)

- **Reason held:** Hard upstream dependency cap in `mlflow`. Both locked `mlflow 3.18.0` and PyPI latest `mlflow 3.18.2` require `cryptography<51,>=43.0.0`, while `pyqlib==0.9.7` requires `mlflow` (verified by `py-deps` and `verifier` in board `#14`/`#15`).
- **Observed failure:** Forcing `cryptography==51.0.1` causes `uv` to silently downgrade `mlflow 3.18.0` → `1.27.0` (removing `mlflow-skinny`/`mlflow-tracing`, swapping `databricks-sdk 0.171.0` → `databricks-cli 0.18.0`, and introducing known CVEs such as critical `CVE-2024-27133` / `GHSA-3v79-q7ph-j75h` reported by `py-deps`). GitHub Actions run `50627083799` / job `156217323581` fails `test_research_qlib_study.py` with `ImportError: cannot import name 'service' from 'google.protobuf'` at `mlflow/protos/service_pb2.py:11`.
- **Current exposure:** `cryptography==50.0.2` has 0 known vulnerabilities (`pip-audit` exit 0; OSV query `{}` reported by `py-deps`).
- **Unblock criterion:** Revisit once `mlflow` releases a version allowing `cryptography>=51`.

### PR `#21`: `typescript` `5.9.3` → `7.0.2` (`91f68e7a563d78adfc7436f04a35b0f5b2fb59c0`)

- **Reason held:** Upstream incompatibility with `openapi-typescript@7.13.0` (latest on npm; `peerDependencies: { "typescript": "^5.x" }`).
- **Observed failure:** GitHub Actions run `50627095449` / job `156217360785` crashes in `@bybit-quant/quant-api-client:generate:check` with `TypeError: Cannot read properties of undefined (reading 'createKeywordTypeNode')` at `openapi-typescript@7.13.0_typescript@7.0.2/node_modules/openapi-typescript/dist/lib/ts.mjs:11:28`. `typescript@7.0.2` (native rewrite) exports only `./lib/version.cjs` at `"."` without the JS compiler API (`ts.factory` / `ts.SyntaxKind`).
- **Unblock criterion:** Revisit once `openapi-typescript` (or an adopted replacement) supports TypeScript 7's API without split-version override hacks.

## Combined Verification Evidence

Local environment: Node `v26.14.0`, pinned `pnpm 12.6.0` (invoked via scratch `sh` wrapper around `~/Library/pnpm/.tools/pnpm/12.6.0/node_modules/pnpm/bin/pnpm.mjs` to avoid macOS `ENOEXEC`), Python `3.12.16`, `uv 0.13.8`.

| Command | Exit | Key Output / Notes |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | `0` | Supply-chain policies verified; lockfile up to date; `+29 -104` packages synced. |
| `uv lock --project python --check` | `0` | `Resolved 254 packages in 9ms`. |
| `uv sync --project python --locked --all-groups --extra postgres --extra vectorbt --extra qlib` | `0` | Rebuilt editable `bybit-quant-engine==0.5.5` + updated exact 11 bumped packages. |
| `pnpm run sbom` | `0` | `Wrote CycloneDX SBOM with 234 npm components`. |
| `pnpm exec nx run quant-data:sbom` | `0` | Updated `sbom.python.cdx.json` (252 components, 11 bumped). |
| `pnpm exec nx show projects` | `0` | All 9 projects discovered (`quant-strategies`, `quant-execution`, `quant-portfolio`, `@bybit-quant/quant-api-client`, `@bybit-quant/quant-contracts`, `quant-data`, `quant-risk`, `quant-engine`, `@bybit-quant/dsh-plugin`). |
| `pnpm run format:check` | `0` | `All matched files use the correct format. Finished in 26ms on 380 files`. |
| `pnpm run lint` | `0` | Nx 2/2 cached + `oxlint scripts packages/ts/quant-contracts` (0 errors, 0 warnings). Full direct `oxlint apps/dsh-plugin packages/ts/quant-api-client scripts packages/ts/quant-contracts`: `83 warnings and 0 errors` across 392 files / 132 rules. |
| `pnpm exec nx run @bybit-quant/quant-api-client:build` | `0` | Executed before `typecheck` (see cold-checkout note below). |
| `pnpm run build` | `0` | Built `@bybit-quant/dsh-plugin` + 2 deps (`947ms` / `799ms` cached). |
| `pnpm run typecheck` | `0` | 3 projects + 3 deps clean. |
| `pnpm run typecheck:tests` | `0` | `tsc -p apps/dsh-plugin/tsconfig.tests.json --noEmit` clean (3/4 deps cached). |
| `pnpm run typecheck:tooling` | `0` | `tsc -p scripts/tsconfig.json` clean. |
| `pnpm run bundle:check` | `0` | `216 JavaScript files, no exchange writer markers`; isolated Host import & Skills ok. |
| `pnpm run sdk:check` | `0` | `openapi-typescript@7.13.0` + `typescript@5.9.3` clean. |
| `pnpm run test:unit` | `0` | Passed (incl. 9 signal, 17 AI track, 8 AI universe, 5 decision writer, 12 OAuth mock, 7 credential vault groups, 98 trade cutover, 29 integration). |
| `pnpm run sdk:test` | `0` | `vitest v5.1.2`: `7/7` test files, `52/52` tests passed (Nx cache hit from `swarm-ts-deps`). |
| `pnpm run test:tooling` | `0` | `12` isolated git-hook fixture checks + CI artifact checks passed. |
| `pnpm run security:secrets` | `0` | `[git-hooks] check-secrets checks passed.` |
| `uv run --project python --locked ruff check python/packages python/apps` | `0` | `All checks passed!` |
| `uv run --project python --locked ruff format --check python/packages python/apps` | `0` | `508 files already formatted`. |
| `uv run --project python --locked pyright python/packages/quant-data/src ... python/apps/quant-engine` | `0` | `0 errors, 0 warnings, 0 informations`. |
| `pnpm run openapi:check` | `0` | All 6 contracts (`engine`, `paper`, `demo`, `testnet`, `mainnet`, `dsh`) passed. |
| `uv run --project python --locked --no-sync pip-audit --skip-editable --timeout 60` | `0` | `No known vulnerabilities found` (6 editable workspace packages skipped as expected). |
| `BYBIT_QUANT_TEST_VAULT_BACKEND=file uv run --project python --locked --no-sync pytest -q python/apps/quant-engine/tests/test_credential_store_interop.py` | `0` | `2 passed in 0.35s`. |
| `uv run --project python --locked --no-sync pytest -q python/apps/quant-engine/tests/test_research_qlib_study.py` | `0` | `3 passed, 8 warnings in 5.12s` (`Pandas4Warning`). |
| `uv run --project python --locked --no-sync pytest -q python/apps/quant-engine/tests/test_bybit_public_websocket_limits.py` | `0` | `5 passed in 1.33s`. |
| `uv run --project python --locked --no-sync pytest -q python/packages/*/tests` | `0` | `520 passed, 24 skipped, 38 warnings in 41.19s` (explicit 5 package paths). |
| `gitleaks stdin --redact --no-banner --ignore-gitleaks-allow` on `origin/main..HEAD` | `0` | `scanned ~252135 bytes`, `no leaks found`. |
| `gitleaks stdin --redact --no-banner --ignore-gitleaks-allow` on working-tree SBOM diff | `0` | `scanned ~69422 bytes`, `no leaks found`. |
| `pnpm audit --audit-level high` | `0` | `1 moderate` advisory (`semver`, see Notes); 0 high/critical. |
| `ruby -ryaml` safe_load + Psych AST duplicate-key check on `.github/workflows/ci.yml` | `0` | `jobs (5): verify, macos-keychain, postgres-schema, ci-artifacts, network`; `0` duplicate keys. |

Prior branch-level evidence cited (not re-run on combined tree):

- `quant-engine/tests` full suite: `729 passed, 64 skipped, 1915 warnings in 724.14s` on `swarm/py-deps` (`2ddfbd9`, board `#14`); local PostgreSQL 17 and hosted macOS Keychain suites are covered by GitHub CI (`pg=SUCCESS` and `macos=SUCCESS` on all 24 PRs).
- `pnpm --filter @bybit-quant/dsh-plugin run test:panel`: passed (`zh` & `en`) on `swarm/ts-deps` (`ec1ac8c`, board `#7`).
- `test_research_parameter_sensitivity.py -k vectorbt_shortlist`: `1 passed, 9 deselected` on `swarm/py-deps` (`2ddfbd9`, board `#14`).
- Upstream `action.yml` compatibility (`node24` runtime, inputs accepted) for `#2`-`#6`: verified by `gh-actions` (`#6`) and `verifier` (`#8`).

## Pre-Existing Non-Blocking Notes & Follow-Ups

1. **`semver` moderate advisory (`GHSA-rfgr-cjwv-66j6`):** ReDoS in range parsing (`>=7.0.0 <7.8.6`, patched `>=7.8.6`) via `.>nx>semver` and `.>@cyclonedx/cyclonedx-npm>normalize-package-data>semver`. Pre-existing; passes `--audit-level high`.
2. **OpenTelemetry version skew:** `opentelemetry-api` and `opentelemetry-sdk` remain pinned at `==1.45.2` while `opentelemetry-exporter-otlp-proto-common` and `opentelemetry-proto` moved to `1.46.2` (`#7`). Compatible today; align in a follow-up PR.
3. **`starlette.testclient` warning:** `StarletteDeprecationWarning: Using httpx with starlette.testclient is deprecated; install httpx2 instead.` (observed in `py-deps` `#14`).
4. **`Pandas4Warning`:** `Timestamp.utcnow is deprecated` originates inside `nautilus-trader` `engine.run()` during historical/simulation/pair/passive/qlib replay tests.
5. **Cold-checkout Nx ordering:** `packages/ts/quant-api-client/project.json` `typecheck` target omits `dependsOn: ["build"]`, so running `typecheck` before `build` on a fresh checkout can fail until `dist/` is built.
6. **Pre-existing test timing race:** `python/apps/quant-engine/src/quant_engine/strategy_runtime_metrics.py:37-41` reads `self._sample` without a lock and can return `"unavailable"` during shutdown/drain, causing the unrelated PR `#2` CI flake in `test_native_restart_reconciles_original_fill_without_rearming_execution` (`AssertionError: assert 'unavailable' == 'idle'`).
7. **Stale `pnpm-workspace.yaml` entries:** Lines 12-31 (`minimumReleaseAgeExclude`) still list `oxlint@1.94.0` and `@oxlint/binding-*@1.94.0`. Harmless; left untouched to stay minimal.
8. **Non-blocking Testnet smoke:** `Bybit Testnet smoke (non-blocking)` fails with HTTP 403 (`temporary_http_access http=403`) across all PRs and `main`.
9. **Local macOS pnpm shim:** `~/Library/pnpm/.tools/pnpm/12.6.0/bin/pnpm` is shebang-less and fails `spawnSync` with `ENOEXEC`; `git commit` hooks used `npm_config_manage_package_manager_versions=false` (never `--no-verify`).
