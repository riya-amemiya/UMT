# UMT

Amemiya Riya's useful functions collection

UMT = Useful My Tools

[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/riya-amemiya/UMT)

## Implementation Policy

- No dependencies
- Implement only the minimum functionality necessary to ensure extensibility

> [!NOTE]
> This project has multiple language implementations under `package`, but most of the language implementations other than the `main` package written in TypeScript were written by AI.

## Packages

TypeScript (`package/main`) is the source of truth. Other language ports should match its behavior and API where applicable.

| Package | Language | Path | Notes |
| --- | --- | --- | --- |
| [`umt`](package/main/README.md) | TypeScript | `package/main` | ESM-only from v5. Wiki docs are generated from JSDoc. |
| [`umt-python`](package/umt_python/README.md) | Python | `package/umt_python` | Port of the TypeScript API (`snake_case`). |
| [`umt_rust`](package/umt_rust/doc/index.md) | Rust | `package/umt_rust` | Port with `umt_`-prefixed functions. Nightly toolchain (edition 2024). |
| [`umt-plugin-wasm`](package/umt_wasm/doc/index.md) | WebAssembly | `package/umt_wasm` | wasm-bindgen wrappers over `umt_rust`. |
| [`umt-i18n`](package/umt_i18n/README.md) | TypeScript | `package/umt_i18n` | Nested-key translator (`UMT_i18n`). Not a port of `umt`. npm name `umt-i18n`. |
| [`umt-go`](package/umt_go/README.md) | Go | `package/umt_go` | Partial Go port. Import `github.com/riya-amemiya/umt-go/src/<pkg>`. CI is `go-package-ci.yml`. |

## Development

Per-package commands live in [AGENTS.md](AGENTS.md). Cloud Agent bootstrap is [`.cursor/install.sh`](.cursor/install.sh): it installs Bun, uv, Rust nightly, and Nix for `nix fmt`, then `bun install` / `uv sync` / `cargo +nightly fetch` for `package/main`, `package/umt_python`, and `package/umt_rust`. It does not set up Go, wasm, or i18n.

Build, test, and lint use each package's native toolchain. Do not wrap those commands in `nix develop`. Nix is only used for `nix fmt` (and the path-filtered [nix-fmt.yml](.github/workflows/nix-fmt.yml) workflow).

```bash
# TypeScript (Bun)
cd package/main
bun install
bun run test
bun run lint
bun run build

# Python (uv)
cd package/umt_python
make install
make test

# Rust (nightly, edition 2024)
cd package/umt_rust
cargo test
cargo fmt
cargo clippy

# Go
cd package/umt_go
make test

# i18n
cd package/umt_i18n
bun install
bun run test

# Format Nix files
nix fmt
```

## CI and troubleshooting

Workflows are path-filtered. Typical failures:

| Check | Workflow | What to do |
| --- | --- | --- |
| Main lint / build / 100% coverage | `main-package-bun.yml` | `cd package/main && bun run lint:ci && bun run test`. Tests are Vitest (`vitest.config.ts`). Coverage must be 100% statements, branches, functions, and lines or the job fails. On pull requests it also comments with the metric table, files under 100%, and the coverage table. `isBrowser` / `isNode` / `isBun` / `isNodeWebkit` and `src/tests/**` are excluded from coverage. A single file is `make test VITEST_ARGS=src/tests/unit/.../file.test.ts` (`bun run test <path>` is ignored by Make). |
| Node runtime matrix | `main-package-node.yml` | Node 22 / 24 / 26 / 27 via `npx vitest run`. Node 27 uses `allow-alpha: true`. Node 20 is not in this matrix. Mergify waits for 22 / 24 / 26 only. Node ESM consumers need the `.js` extensions on relative imports in `module/` (`tsc-alias --resolve-full-paths`, since `umt` 5.2.1). |
| Daily mutation test | `main-package-mutation.yml` | Runs on `main` every day at 18:17 UTC (03:17 JST), or manually with `workflow_dispatch`. Not a pull request check. One job per large folder of `src/`, plus one for the rest; a job fails when a mutant is not detected. The job log lists those mutants, and the HTML reports are attached to the run. Add a test for each one, or a `// Stryker disable next-line` comment with the reason when the mutant cannot change behavior. Property tests use a fixed seed here (`vitest.stryker.setup.ts`), so a local run gives the same result: `cd package/main && make test-mutation STRYKER_ARGS="--mutate 'src/Math/division.ts'"`. |
| Python format / lint / typecheck / test | `python-package-ci.yml` | `cd package/umt_python && make all`. Matrix 3.10–3.15. |
| Rust format / clippy / build | `rust-package-ci.yml` | `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo build`. **Does not run `cargo test`**. Run `cd package/umt_rust && cargo test` locally. |
| Wasm codegen drift | `wasm-plugin-ci.yml` `codegen-sync` | `cd package/umt_wasm && bun run gen` and commit `src/generated.rs` + `doc/generated.md`. |
| i18n lint / build / test | `i18n-package-ci.yml` | `cd package/umt_i18n && bun run lint:ci && bun run build && bun run test`. Tests are Jest. Mergify does not wait for these jobs. |
| Go format / vet / build / test | `go-package-ci.yml` | `cd package/umt_go && make fmt && git diff --exit-code && make check && make build && make test`. Format drift fails the job. Mergify does not wait for these jobs. |
| Nix formatting | `nix-fmt.yml` | `nix fmt` at repo root and in `package/main`, `package/umt_i18n`, `package/umt_wasm`. |
| PR body attribution | `pr-body.yml` | Strips Claude Code attribution lines from pull request bodies targeting `main` (`opened` / `edited` / `reopened` / `synchronize`). |
| PR benchmarks | `benchmark-pr.yml` | Add the `benchmark` label. Compares base vs head on Bun latest and Node 22 / 24 / 26, then updates a single PR comment. Manual `chunk` / `sort` runs use `main-package-benchmark.yml` (`workflow_dispatch`). |

Mergify (`.mergify.yml`) will not merge to `main` until the **path-filtered** checks it lists are green. A Python-only PR still needs the Python matrix; a docs-only PR that does not touch those paths skips the corresponding jobs and does not wait for them. Go and i18n workflows still run on matching pull requests, but Mergify does not require them. Node 27.x is in the Node matrix and is not a Mergify condition.

Review and queue rules (see [CONTRIBUTING.md](CONTRIBUTING.md)):

- Contributor pull requests need an approving review from `riya-amemiya`.
- The maintainer's own pull requests enter the queue when they carry the `approve` label.
- Dependabot pull requests queue on green CI **without** a review, unless the PR has unverified commits or a commit whose author/committer is not Dependabot or Mergify. Those foreign-commit Dependabot PRs need the same maintainer review as a contributor PR.

Dependabot may propose `typescript` 7.x in `package/main`, `package/umt_i18n`, and `package/umt_wasm`. Keep `typescript` at **6.0.3** until `typescript-eslint` supports it: 7.x currently breaks `bun run lint:ci`. `package/umt_i18n` and `package/umt_wasm` still load `jest.config.ts` through Jest (`ts-node` 10.9.2 cannot parse it under TypeScript 7). `package/main` tests are Vitest and no longer go through Jest. See [package/main/COMPATIBILITY.md](package/main/COMPATIBILITY.md).

## Compatibility

- TypeScript `umt` 6.0.0 is ESM-only (same as v5). See [package/main/COMPATIBILITY.md](package/main/COMPATIBILITY.md) for the 6.0.0 upgrade notes. Supported runtimes are Node 22 / 24 / 26; CI also runs Node 27.x with `allow-alpha`. Bun latest collects coverage.
- Python requires 3.10+. CI currently runs 3.10–3.15.
- Go IP / CIDR signatures are not the TypeScript ones (CIDR strings, dotted `GetNetworkAddress`). See [package/umt_go/README.md](package/umt_go/README.md).
- Decimal-safe `addition` / `subtract` / `multiplication`. TypeScript `division` is binary (optional remainder pair); Go `Division` is variadic. `countOccurrences` is non-overlapping (empty search → `0`). `gcd` / `lcm` scale decimals in TypeScript / Python (Rust / Go are binary integers). `factorial` / `nCr` / `nPr` overflow and invalid-input sentinels differ by language (`NaN` / `0` / `-1`). String distances: TypeScript is UTF-16 units; Python / Rust / Go are Unicode scalars. `addBusinessDays` / `businessDaysBetween` skip listed weekday holidays (start excluded, end included); Go has `IsBusinessDay` only. See [package/main/README.md](package/main/README.md).
- `isPrime` is false for non-integers and `n < 2`. `factorize` is a flat prime-factor list (`factorize(12)` is `[2, 2, 3]`; `0` / `1` / `-1` → `[]`; other negatives use the absolute value). `primeFactorization` returns `{ number, count }` and is empty for `n ≤ 1` including negatives. Go `Factorize` returns **all divisors** (`[1, 2, 3, 4, 6, 12]`); Go `PrimeFactorization` is the flat list and does take the absolute value. Wasm generates `factorize` / `isPrime` from Rust and skips `primeFactorization`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md). Report vulnerabilities through [SECURITY.md](SECURITY.md), not a public issue.
