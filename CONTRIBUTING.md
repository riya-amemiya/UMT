# Contributing to UMT

Please read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening an issue or
pull request.

## Setup

This repository holds several packages under `package/`. The TypeScript package
in `package/main` is the source of truth, and the other languages are ports
that keep its behavior and API where applicable. Each package uses its own
toolchain, and per-package commands are listed in [AGENTS.md](AGENTS.md).

Do not wrap build, test, or lint commands in `nix develop`. Nix is only used for
formatting.

## Checks

TypeScript with [Bun](https://bun.sh), run in `package/main`:

```sh
bun install
bun run test
bun run lint
bun run build
```

`bun run format` rewrites files with Biome. CI runs `bun run lint:ci`, and
coverage must stay at 100% for statements, branches, functions, and lines.
Tests are Vitest (`vitest.config.ts`). A single file is
`make test VITEST_ARGS=src/tests/unit/.../file.test.ts`; extra arguments after
`bun run test` are ignored by Make. `package/umt_i18n` and `package/umt_wasm`
still use Jest.

Python with [uv](https://github.com/astral-sh/uv), run in `package/umt_python`:

```sh
make install
make test
```

`make all` runs the format, lint, typecheck, and test targets.

Rust, run in `package/umt_rust`:

```sh
cargo test
cargo fmt
cargo clippy
```

Go, run in `package/umt_go`:

```sh
make test
```

`umt-i18n`, run in `package/umt_i18n`:

```sh
bun install
bun run test
```

Format Nix files at the repository root with:

```sh
nix fmt
```

## Pull requests

Target `main` and fill in the pull request template. Mergify merges pull
requests through its merge queue.

- Path-filtered CI for the files you touched must be green (see
  [README.md](README.md#ci-and-troubleshooting)). A docs-only change does not
  wait for Python or Rust jobs it did not trigger. Go and i18n pull requests
  still run `go-package-ci.yml` and `i18n-package-ci.yml`; Mergify does not
  currently wait for those jobs.
- Pull requests from contributors need an approving review from
  `riya-amemiya`.
- The maintainer's own pull requests enter the queue when they carry the
  `approve` label.
- Dependabot pull requests enter the queue once CI passes, without a review,
  as long as every commit is Dependabot's (or Mergify's) own. If the PR has
  unverified commits or a foreign author/committer, Mergify requires the same
  maintainer review as a contributor PR.

## Security

Report vulnerabilities as described in [SECURITY.md](SECURITY.md). Do not open
a public issue for a security problem.
