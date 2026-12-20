# Security Policy

Bybit AI Quant processes untrusted market data, external repository excerpts, AI model outputs, and exchange account telemetry alongside optional operator-authorized native execution services. Treat every external input and LLM response as untrusted data; never infer execution authorization from a connected OAuth session, a healthy market stream, or a research proposal.

## Supported versions

Security reports are assessed against the current repository source and the latest verified DSH Bundle (`1.8.6`) and Python engine (`0.5.5`) artifacts. There is no fixed support window or backport schedule.

## Reporting a vulnerability

Keep vulnerabilities and sensitive material out of public issues, pull requests, discussions, and build logs.

Preferred: submit a private report through [GitHub Security Advisories](https://github.com/XueHua-s/dsh-bybit-ai-quant/security/advisories/new) when private vulnerability reporting is enabled for this repository. If the form is unavailable, email `xuehualjx@gmail.com` with a concise subject such as `[SECURITY] bybit-quant`, without posting the finding publicly.

Include, when safe to share:

- Affected Bundle and engine versions (or commit SHA), operating system, and DSH version.
- Affected component (`dsh-plugin`, OAuth/credential vault, AI research sandbox, Python market engine, risk/data package, or native account owner) and selected trading environment.
- Expected vs. observed behavior and the smallest safe reproduction using synthetic data.

Do not include API keys, secrets, OAuth tokens, authorization codes, account UIDs, signed requests, database copies, or screenshots of a real account.

## Testing boundaries

Use disposable profiles, fixture accounts, and local transports. Do not contact Mainnet, access anyone else's data, place live orders, or modify account permissions to demonstrate a bug. A connected application and a healthy data feed do not authorize trading.

For suspected exposure of a real credential, revoke it immediately through Bybit's official account controls. Follow the [credential storage guide](docs/runbooks/credential-storage.md) before changing local records. Keep private incident evidence outside this repository.

## Response and disclosure

Maintainers will make a reasonable effort to acknowledge and investigate reports, but no response or resolution timeline is guaranteed. Please coordinate public disclosure with maintainers until an assessment and fix or mitigation are ready. For non-security reports, follow the [triage and maintenance policy](docs/maintenance.md).
