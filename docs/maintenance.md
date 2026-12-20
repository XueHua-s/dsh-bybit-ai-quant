# Triage and maintenance

This is the working maintenance policy for the repository source tree. It does not assert GitHub branch-protection rules, required status checks, assigned reviewers, or service-level commitments.

## Route and triage reports

| Report | Where it goes | What to do |
| --- | --- | --- |
| Suspected security vulnerability or credential leak | [Private reporting](../SECURITY.md#reporting-a-vulnerability) | Do not post reproduction details, tokens, or account artifacts in a public issue, discussion, or PR. |
| Conduct concern | [Code of Conduct enforcement contact](../CODE_OF_CONDUCT.md#enforcement) | Keep private incident details out of the public issue tracker. |
| Reproducible bug in a documented feature | [Bug report form](../.github/ISSUE_TEMPLATE/bug_report.yml) | Include Bundle and engine versions, affected component, trading environment, safe synthetic reproduction steps, expected vs. observed behavior, and OS/runtime versions. |
| New capability, strategy family, or workflow | [Feature request form](../.github/ISSUE_TEMPLATE/feature_request.yml) | Check the [feature matrix](supported-matrix.md) and [roadmap](roadmap.md) first, describe the use case, and explain how Testnet-first and risk boundaries are preserved. |
| Usage or setup question | [README](../README.md), [panel guide](panel/README.md), and [runbooks](runbooks/) first | If GitHub Discussions is enabled, ask there. Otherwise open a focused documentation issue when existing guides are unclear or incomplete. |

Check for duplicates first. During triage, classify reports as a confirmed bug/regression, a safety boundary issue, a documentation correction, an enhancement, or needing more information. Request missing reproduction details rather than guessing.

Triage priority order:

1. Credential isolation, execution-authority safety, and durable ledger integrity.
2. Regressions in documented Testnet, paper, backtesting, or DSH Bundle lifecycle behavior.
3. Documentation accuracy, UX accessibility, and reproducible developer ergonomics.
4. New strategies, indicators, research connectors, and optional integrations.

State the reason when closing an issue; reopen when new reproducible evidence changes the diagnosis. No response or implementation timeline is guaranteed.

## Review and maintain

- Review focused pull requests against [Contributing](../CONTRIBUTING.md), [AGENTS.md](../AGENTS.md), and the [PR checklist](../.github/PULL_REQUEST_TEMPLATE.md). Confirm module ownership, safety boundaries, tests, and bilingual documentation parity. Do not treat a green CI run as automatic approval, and do not count skipped or blocked checks as passed.
- Review dependency update PRs and security advisories with `pnpm run security:deps` and `pnpm run security:secrets`. [Dependabot config](../.github/dependabot.yml) describes the requested pnpm/npm, Python uv, and GitHub Actions update schedules; it does not prove the remote GitHub service is enabled. Keep any narrow vulnerability override (such as the locked `fsspec` resolution for NautilusTrader) documented with its advisory link and revisit condition.
- When public behavior, supported features, or versions change, update [CHANGELOG.md](../CHANGELOG.md), `README.md`, `README.zh-CN.md`, `docs/supported-matrix.md`, `llms.txt`, `llms-full.txt`, and any affected runbook together, and verify `apps/dsh-plugin/README.md` / `README.zh-CN.md` version lines match the packaged Bundle and engine versions.
- For a release candidate, follow the [release and artifact verification guide](releasing.md), verifying `node scripts/ci-artifacts.ts --output <dir>` and disposable Plugin Manager checks (`pnpm --filter @bybit-quant/dsh-plugin run bundle:lifecycle`). Do not claim published releases, Mainnet fills, or remote GitHub settings without recorded evidence.
