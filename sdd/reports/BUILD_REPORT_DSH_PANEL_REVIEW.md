# DSH panel and Bundle 1.8.6 · 2026-12-14

## Scope and drift

The review covered a clipped DSH slot, bilingual display, form recovery, charts, status labels, release files and open-source hygiene. Three independent reviews examined market interactions, non-market states and release readiness. Integration included real React rendering in an isolated Chrome context. The supplied desktop screenshot, live account data, browser history, private configuration and agent tooling were excluded from the release inputs.

A second pass reproduced cancellation of an open settings form on the first delayed market response, raw funding ratios displayed as percentages, and stale marks appearing as observed values. Regression cases cover the form lifetime, 0.0025 → 0.2500%, the chart instrument, and missing paper marks. The native trading path and account permissions are unchanged.

## Verification log

| Check | Result |
| --- | --- |
| `pnpm exec nx show projects` and `pnpm exec nx graph --file=<temporary-path>` | 0. Nine projects including the plugin, SDK, contracts and six Python projects. |
| `pnpm run build`, `pnpm run verify`, `pnpm run typecheck:tests` | 0. The first source type checks during parallel development exited 2 until the React component signatures and style modules were integrated. |
| `node test/client-navigation.ts` from the plugin directory | 1 on the escaped ampersand in the English label. Compared like-for-like server-rendered text and reran with exit 0. |
| `node test/client-market-view.ts` and `node test/client-instruments.ts` | 0 after adjusting an invalid two-tick expectation for a 212-pixel chart. Also verified the wider two-tick case. |
| `node test/client-snapshot.ts`, `node test/render.ts`, `node test/client.ts` | 0. Includes malformed selection metadata, timeout, retry, stale responses and observation boundaries. |
| `node test/client-settings.ts`, `node test/client-paper.ts`, `node test/client-research.ts`, `node test/client-risk.ts` | The original regressions reproduced with exit 1. Final runs exited 0, including isolated timeout, retry, cleanup and stale response checks. |
| `pnpm --filter @bybit-quant/dsh-plugin run test:panel` | 0. Chinese and English, light and dark, 320–1280 px slot widths, independent host width, keyboard and pointer interaction, disclosure focus and scroll recovery. The first visual pass exposed wrapped ledger numbers and an English selector overlap. Reran after correction. |
| Additional isolated axe-core scan | 0. No violations reported for the tested WCAG A/AA rule tags in eight rendered states. Manual assistive technology evaluation remains outstanding. |
| `pnpm run format:check`, `git diff --check`, scoped `oxlint --deny-warnings` | 0. Checked modified panel sources, the browser test and renderer fixtures. |
| `pnpm run sbom` and `pnpm exec nx run quant-data:sbom --skip-nx-cache` | 0. npm inventory now includes the browser test dependency. Python SBOM unchanged. |
| `pnpm audit --audit-level high`, `pip-audit --skip-editable --timeout 45` with workspace extras, `pnpm run security:secrets` | 0. No known findings in scanned dependencies. Editable workspace packages were excluded from the Python advisory lookup. |
| `node scripts/test-ci-artifacts.ts` | 1 before the new negative cases were handled. Final exit 0 for path constraints, package notices and scanner checks. |
| `node scripts/ci-artifacts.ts --output <fresh-directory>` and `shasum -a 256 -c SHA256SUMS` | 0. Checked archive contents, matched all six bundled third-party licenses and verified the manifest and payloads. A temporary index cleanup initially ran from the output directory and was repeated from the repository. |
| `node scripts/check-bundle.ts --archive <candidate>` and `DSH_BUNDLE_ARCHIVE=<candidate> node scripts/plugin-manager-smoke.ts` | 0. Official DSH 0.3.0-rc.1, disposable home. Installed 1.8.6, exercised a generated upgrade fixture, rolled back to 1.8.6 and removed it while checking retained state. |

## Handoff

Use the [panel guide](../../docs/panel/README.md) and [contributor checks](../../CONTRIBUTING.md). The historical audit documents use portable path prefixes in the current tree. Existing Git history is unchanged. The release candidate is local. Active desktop upgrade, public release, external CI and real-account operations are outside these verification results.

## Source distribution rehearsal

- The ZIP file contains the workspace sources, manifests, license files, tests and documentation. It excludes Git history, untracked agent tooling, installed dependencies, private settings, screenshots supplied by the user and built outputs. The output of `gitleaks dir --no-banner --no-color --redact --ignore-gitleaks-allow .` in a fresh extraction returned 0.
- The first `pnpm install --offline --frozen-lockfile` exited 1 because the local store lacked a dependency. An unsupported fetch retry option exited 2. The normal `pnpm install --frozen-lockfile` completed without lockfile changes. From the extracted directory, `pnpm run verify`, `pnpm run typecheck:tests` and `pnpm --filter @bybit-quant/dsh-plugin run test:panel` all exited 0. The rebuilt client matched the archived bundle byte for byte.
- Additional fixture checks verified that the recovered settings page presents friendly market and interval labels, that its risk shortcut moves focus, and that a watchlist selection is visible before saving. The browser performs no write request. The final installer and screenshots use these display improvements.
- Local checks cover the DSH client, packaging, safety scans and the official disposable lifecycle. They do not cover external CI, all operating systems, a native screen reader, real credentials or exchange actions. The user-facing release archive includes the build manifest and checksums. The manifest records a local build with working-tree edits.
