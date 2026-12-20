# Release and artifact verification guide

This guide describes how maintainers prepare, verify, and distribute a new **Bybit AI Quant** DSH Bundle and Python engine artifact set. No command in this repository publishes to npm, PyPI, or GitHub Releases automatically; publication always requires explicit maintainer review and action.

## Version sources of truth

Keep package versions and bundled guides aligned before cutting a release:

| Component | Version source | Notes |
| --- | --- | --- |
| DSH Bundle (`@bybit-quant/dsh-plugin`) | [apps/dsh-plugin/package.json](../apps/dsh-plugin/package.json) | Checked by `pnpm bundle:check` and `scripts/ci-artifacts.ts` |
| Python engine (`bybit-quant-engine`) | [python/apps/quant-engine/pyproject.toml](../python/apps/quant-engine/pyproject.toml) | Wheel version must match bundled guides |
| Python workspace libraries | `python/packages/*/pyproject.toml` | Engine `0.5.5` requires `bybit-quant-execution >= 0.1.1` and `bybit-quant-data >= 0.2.2` |
| Bundled install guides | [apps/dsh-plugin/README.md](../apps/dsh-plugin/README.md) & [README.zh-CN.md](../apps/dsh-plugin/README.zh-CN.md) | Version line must match `Bundle <bundle> · Python engine <engine>` / `Python 引擎 <engine>` |
| Public repository docs | [README.md](../README.md), [README.zh-CN.md](../README.zh-CN.md), [CHANGELOG.md](../CHANGELOG.md), [llms.txt](../llms.txt), [llms-full.txt](../llms-full.txt) | Update versions, badges, and user-visible release notes together |

Do not bump package versions during unrelated refactors or documentation-only pull requests.

## Full local verification before packaging

From a clean checkout with Node.js `22.20.0`, `pnpm 12.6.0`, Python `3.12` + `uv`, `tar`, `unzip`, `gitleaks`, Docker (for sandbox/Compose checks), and local Google Chrome (for panel tests):

```sh
pnpm install --frozen-lockfile
uv sync --project python --locked --all-groups --extra postgres --extra vectorbt --extra qlib
pnpm run check
pnpm --filter @bybit-quant/dsh-plugin run test:panel
pnpm run sbom
pnpm exec nx run quant-data:sbom
```

Confirm that:

- `pnpm run security:secrets` and `pnpm run security:deps` exit `0`.
- `apps/dsh-plugin/docs/THIRD_PARTY_NOTICES.txt` matches the exact bundled JavaScript dependencies checked by `scripts/ci-artifacts.ts`.
- `python/packages/quant-execution/NOTICE.md` and `LICENSES/` remain accurate if NautilusTrader or execution dependencies changed.
- No test contacted Mainnet or submitted live exchange orders.

## Build and verify the finite download set without publishing

`scripts/ci-artifacts.ts` creates the exact uploadable artifact directory outside the repository checkout, unpacks every archive, verifies `THIRD_PARTY_NOTICES.txt`, generates both CycloneDX SBOMs, exports hash-pinned third-party runtime requirements, runs Gitleaks across every expanded payload, and writes `manifest.json` plus `SHA256SUMS`:

```sh
artifact_dir="$(mktemp -d)/downloads"
node scripts/ci-artifacts.ts --output "$artifact_dir"
(cd "$artifact_dir" && shasum -a 256 --check SHA256SUMS)
```

Expected files in `$artifact_dir`:

- `bybit-quant-dsh-plugin-<version>.tgz`
- Six `bybit_quant_<name>-<version>-py3-none-any.whl` wheels (`data`, `engine`, `execution`, `portfolio`, `risk`, `strategies`)
- `native-runtime-requirements.txt` (public exact third-party pins + SHA-256 hashes, including the `fsspec` override for `PYSEC-2026-4217`)
- `sbom.cdx.json` and `sbom.python.cdx.json`
- `manifest.json` and `SHA256SUMS`

## Exercise the disposable DSH Plugin Manager lifecycle

Verify install, patch upgrade, rollback, auto-restore after a rejected update, and removal against the exact packed `.tgz` without touching an active Harness profile:

```sh
DSH_BUNDLE_ARCHIVE="$artifact_dir/bybit-quant-dsh-plugin-$(node -p "require('./apps/dsh-plugin/package.json').version").tgz" \
  pnpm --dir apps/dsh-plugin run bundle:lifecycle
```

Verify the standalone Python runtime install into a fresh virtual environment from the extracted artifact directory:

```sh
tmp_venv="$(mktemp -d)/venv"
uv venv --python 3.12 "$tmp_venv"
uv pip install --python "$tmp_venv/bin/python" --no-deps --require-hashes -r "$artifact_dir/native-runtime-requirements.txt"
uv pip install --python "$tmp_venv/bin/python" --no-deps "$artifact_dir"/bybit_quant_*.whl
"$tmp_venv/bin/python" -I -m quant_engine.bybit_mainnet_launcher preflight --help
"$tmp_venv/bin/quant-engine-research" --help
```

## CI artifacts and GitHub Releases

1. Open a PR targeting `main` and wait for all required jobs in [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) (`verify`, `macos-keychain`, PostgreSQL, and artifact packaging) to pass on a clean commit.
2. Download the verified `bybit-quant-ci-<checkout SHA>-<attempt>` artifact from the workflow run and verify `SHA256SUMS`.
3. Record an acceptance report under `sdd/reports/` summarizing exact commands, exit codes, digests, and any open limits.
4. When publishing a GitHub Release on `main`, attach only the verified artifact payloads, `manifest.json`, and `SHA256SUMS`, link the matching [CHANGELOG.md](../CHANGELOG.md) entry, and restate any remaining open venue-acceptance limits. Never force-push tags or rewrite published digests.

For end-user installation, upgrade, and rollback in DeepSeek Harness, see [docs/runbooks/dsh-bundle-upgrade.md](runbooks/dsh-bundle-upgrade.md).
