# AGENTS.md

This file contains instructions and guidelines for AI agents working on the UMT (Universal Math Tool) repository.

## Overview

UMT is a collection of useful utility functions. The primary implementation and source of truth is the TypeScript package located in `package/main`. Other language implementations (`package/umt_python`, `package/umt_rust`) are ports that must maintain strict parity with the TypeScript version's behavior and API where applicable.

## General Rules

1.  **Source of Truth**: `package/main` (TypeScript) defines the expected behavior. When in doubt, consult its implementation and tests.
2.  **No TODOs**: Do not leave TODO comments in the code.
3.  **No Git Conflict Markers**: Ensure all conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`) are resolved and removed. Their presence will fail CI immediately.
4.  **Verification**: Always verify changes by running the appropriate test and lint commands for the specific package.
5.  **No benchmark comments**: Do not put timing numbers, "~Nx faster", ns/call, op counts, or runtime versions in source comments. Put measurements in the PR description only. Comments should explain non-obvious behavior, not recap a microbenchmark.
6.  **Nix is formatter-only**: Use `nix fmt` for Nix (and root YAML) formatting. Do not wrap build, test, or lint in `nix develop`.

## Package: main (TypeScript)

Located in `package/main`.

*   **Runtime**: Uses [Bun](https://bun.sh/).
*   **Setup**: `bun install`
*   **Testing**: `bun run test` (runs Vitest). A single file is `make test VITEST_ARGS=src/tests/unit/.../file.test.ts` (`bun run test <path>` is ignored by Make). CI Node matrix is 22 / 24 / 26 / 27 (`allow-alpha` on 27). Mergify waits for 22 / 24 / 26 only.
*   **Linting**: `bun run lint` (runs ESLint, Biome, and TSC)
*   **Formatting**: `bun run format` (runs Biome)
*   **Nix**: `nix fmt` only. Scripts call `make` directly.
*   **TypeScript pin**: Keep `typescript` at 6.0.3 in `package/main`, `package/umt_i18n`, and `package/umt_wasm`. TypeScript 7.x currently breaks `typescript-eslint` (`lint:ci`). `package/umt_i18n` and `package/umt_wasm` still load `jest.config.ts` through Jest (`ts-node` cannot parse it under TypeScript 7). `package/main` tests are Vitest. See `package/main/COMPATIBILITY.md`.
*   **Lint**: In `package/main`, keep `unicorn/no-new-array` and `unicorn/prefer-spread` off. Pre-sized buffers (`new Array(n)` / `new Uint8Array(n)`) are intentional (`fromBase64`, `decodeBase32`, `encodeBase32`, `encodeHex`, `decodeHex`, width-conversion tables). Keep `unicorn/prefer-options-parameter` off (unicorn 81 recommended).
*   **Pipe**: `pipe(value)` is the fluent `Pipe` class; `pipe(value, fn, ...)` is data-first (TypeScript 5.3.0). Operators (`filter`, `transform`, `fold`, …) live in `src/Pipe` / `umt/Pipe` and are TypeScript-only. Python / Rust `pipe` / `umt_pipe` stay fluent-only. Go `Pipe` is data-first `any` and returns the value even with no functions. Wasm skips `umt_pipe`.
*   **Build**: `make build` runs `tsc-alias --resolve-full-paths` so published ESM relative imports have `.js` extensions (needed by Node.js ESM).
*   **parseDate**: Cache compiled format matchers (`Map` keyed by format string in TypeScript; module-level `re.compile` / `LazyLock` in Python / Rust). Do not compile a new regex on every call.

**Note**: The `types` directory primarily contains type definitions. Porting logic from `types` is only necessary if it corresponds to runtime logic. Type-level tests live in `src/tests/unit/types/` and must cover every `src/types` export.

## Package: umt_python (Python)

Located in `package/umt_python`.

### Tooling
*   **Manager**: Uses [uv](https://github.com/astral-sh/uv).
*   **Commands** (run from `package/umt_python`):
    *   `make test`: Runs `uv run pytest`.
    *   `make lint`: Runs `uv run ruff check` and format checks.
    *   `make format`: Runs `uv run ruff format`.
    *   `make typecheck`: Runs `uv run pyright`.

### Coding Standards & Parity
*   **Typing**:
    *   Use `int | float` (Python 3.10+ pipe syntax) for numeric arguments.
    *   Avoid `typing.Any`; use `object` if necessary (Ruff `ANN401`).
    *   Explicitly check `isinstance(n, bool)` and return `False` in numeric validation functions, as Python treats `bool` as `int`.
*   **Math**:
    *   Use `decimal.Decimal` (initialized from strings) for exact arithmetic to match JavaScript's behavior and avoid floating-point errors.
    *   Use `math.isqrt` for integer square roots.
    *   When using `math.comb` or `math.perm`, explicitly cast results to `float` and ensure `NaN` handling matches the TS implementation.
    *   `addition()` is `0.0`; `multiplication()` is `1.0`; `subtraction()` is `0.0` (TypeScript `subtract()` with no arguments throws). `division` is binary with `is_floor=False` returning `[quotient, remainder]` of the decimal-stripped integers. Go `Division` is variadic. `gcd` / `lcm` scale decimals (any `0` → `lcm` is `0`). `factorial` is `int`-typed (`x <= 1` → `1`, otherwise `math.factorial`; do not pass floats). `n_cr` / `n_pr` return `nan` for invalid arguments (`inf` on overflow). TypeScript `nCr` / `nPr` use `NaN`; Rust / wasm return `0`; Go returns `-1`. `is_prime` is false for `bool`, non-integers, and `n < 2`. `factorize` is a flat prime-factor list (`factorize(12)` is `[2, 2, 3]`; `0` / `1` / `-1` → `[]`; other negatives use `abs`). `prime_factorization` returns `{number, count}` and is empty for `n ≤ 1` including negatives. Go `Factorize` returns all divisors; Go `PrimeFactorization` is the flat list.
*   **Linting (Ruff)**:
    *   `SIM108`: Use ternary operators for simple conditionals.
    *   `UP035`: Import from `collections.abc` instead of `typing` (e.g., `Callable`, `Iterable`).
    *   `PERF203`: Avoid `try-except` blocks inside loops.
*   **Testing & Benchmarks**:
    *   Unit tests must import from `src` (e.g., `from src.validate import ...`).
    *   Benchmarks reside in `tests/benchmark/` and use `timeit`. Note that `__file__` is not defined in `timeit` strings; resolve paths externally.
*   **Regex**: Cache fixed patterns with module-level `re.compile`. Current sites: `strip_ansi` / `strip_tags`, `unescape_html`, `escape_html`, `camel_case`, `kebab_case`, `slugify`, `normalize_whitespace`, `sanitize_string`, `delete_spaces`, `hexa_to_rgba`, `is_absolute_url`, `join_path`, `math_converter`, `parse_email`, calculator / `calculator_core` (except the currency-symbol pattern), UA extractors, `literal_expression`, `apply_formatter`, `get_value`, `escape_regexp`, `deburr`, `date_format`, `parse_date` format matchers, `flexible_number_conversion`, `js_string_to_number`, `get_ip_class`, `random_uuid`, the `uuid` validator, `decode_hex`, `decode_base64_url`, `parse_cidr`. Do not compile a fixed pattern on every call. Caller-built patterns (`format_string`, `regex_match`, optional `words` pattern, `template_literal`, calculator currency symbol) stay inline. `to_full_width` / `to_half_width` use `str.maketrans` / `translate`, not regex. `is_private_ip` hoists the three RFC 1918 `(network, mask)` pairs at module load. `decode_base32` still uses `str.find` and raises `ValueError` on invalid characters (TypeScript / Rust / Go use a 256-entry lookup table; TypeScript maps invalid to `0`). `to_base_n` uses format strings for radix 2 / 8 / 10 / 16. `from_base64` requires padding and raises `ValueError` on invalid Base64 or invalid UTF-8 (TypeScript `fromBase64` accepts missing padding and maps invalid UTF-8 to U+FFFD). `decode_hex` raises `ValueError` on odd length or non-hex (TypeScript `decodeHex` does not validate). `rad_to_deg` / `deg_to_rad` use `division` / `multiplication`, not native `*` `/`. `slugify` is ASCII-only (`"Japanese: こんにちは"` → `"japanese"`). `parse_email` rejects length `> 320` UTF-16 code units. `count_occurrences` is non-overlapping; empty search → `0` (not `str.count("")`). `levenshtein_distance` / `damerau_levenshtein_distance` compare Unicode code points (TypeScript compares UTF-16 code units). Damerau is restricted OSA (`"ca"` / `"abc"` is `3`; adjacent transposition is 1). `pipe` is fluent-only; TypeScript 5.3.0 data-first `pipe(value, fn, ...)` and `umt/Pipe` operators are not ported.

## Package: umt_rust (Rust)

Located in `package/umt_rust`.

### Tooling
*   **Manager**: Cargo.
*   **Commands**:
    *   `cargo test`: Run unit and integration tests.
    *   `cargo fmt`: Format code (required for CI).
    *   `cargo clippy`: Run lints.

### Coding Standards & Parity
*   **Core Logic**:
    *   **Stable Rust Only**: Do not use unstable features like `let_chains`.
    *   **Value Enum**: Use `umt_rust::object::Value` with `#[serde(untagged)]` for JSON interoperability. Use the `obj!` macro for construction.
    *   **Regex**: Patterns compile with `hc_re::Regex` (happy-cracking's regex engine, which searches byte slices), and `&str` haystacks go through the crate-private `re` module (`src/re.rs`: `find`, `find_iter`, `captures`, `captures_iter`, `split`, `replace_all`, `replace_all_with`); `is_match` takes `s.as_bytes()`. `umt_words` and `umt_regex_match` take `hc_re::Regex`. Cache compiled `hc_re::Regex` values in `std::sync::LazyLock` statics. Current sites: `umt_strip_ansi`, `umt_strip_tags`, `umt_words`, `umt_normalize_whitespace`, `umt_unescape_html`, `umt_is_absolute_url`, `umt_hexa_to_rgba`, `umt_format` (date escaped-text `[...]`), `umt_parse_date` format tokens / compiled matchers, `umt_math_converter`, `umt_literal_expression`, `apply_formatter`, `get_value`, `parse_email`, UA extractors, `umt_camel_case`, `umt_has_no_letters`, `umt_swap_case`, `umt_deburr`, calculator `core` (except the currency-symbol pattern). Do not compile a fixed pattern on every call. Patterns built from caller input (calculator currency symbol, `format_string` placeholder `{...}`, `umt_regex_match`) stay inline. Date `umt_format` is not string `format_string`. `umt_decode_base32` uses a `const [u8; 256]` lookup table (`0xFF` = invalid) and returns `Err` on invalid characters. `umt_to_base_n` returns the string `"Invalid radix"` when the base is outside `2`–`36`. `umt_from_base64` uses the `STANDARD` engine (padding required) and returns `Err("Invalid Base64 string")` or `Err("Invalid UTF-8 sequence")`. `umt_decode_hex` returns `Err` on odd length or non-hex. `umt_slugify` is ASCII-only. `umt_parse_email` rejects length `> 320` UTF-16 code units and uses the matching regex for every RFC level. `umt_rad_to_deg` / `umt_deg_to_rad` use native `f64` multiply, not the decimal-safe helpers. `umt_pipe` is fluent-only; TypeScript 5.3.0 data-first `pipe(value, fn, ...)` and `umt/Pipe` operators are not ported. Wasm skips `umt_pipe`.
    *   **Math**:
        *   Implement `apply_currency_exchange` for currency conversion.
        *   Operator precedence: Exp > Mul/Div > Add/Sub.
        *   Rounding: Explicitly round floating-point results (e.g., `(val * 1e10).round() / 1e10`) before string conversion to match TS precision.
        *   Empty `umt_addition` is `0.0`; empty `umt_multiplication` is `1.0`; empty `umt_subtract` is `0.0` (TypeScript `subtract()` throws). `umt_division` is binary; remainder is `umt_division_with_remainder` (wasm-skipped). Go `Division` is variadic. `umt_gcd` / `umt_lcm` are binary `i32` (`umt_gcd_multiple` / `umt_lcm_multiple` panic on fewer than 2 values). `umt_factorial` is `i32` (`13!` does not fit). `umt_ncr` / `umt_npr` return `0` for invalid arguments and `i32` overflow (TypeScript / Python use `NaN`; Go uses `-1`). `umt_factorize` is a flat prime-factor list (`i32`; `0` / `1` / `-1` → empty). `umt_prime_factorization` returns `PrimeFactor { number, count }` and is empty for `n ≤ 1` including negatives (wasm-skipped). Go `Factorize` is all divisors, not this list.
*   **Clippy & Lints**:
    *   `for_kv_map`: Iterate over `.keys()` or `.values()` if only one is needed.
    *   `manual_strip`: Use `str::strip_prefix` instead of `starts_with` and slicing.
    *   `module-inception`: File names should match `package/main` (e.g., `calculator.rs`) even if it triggers this lint (allow if necessary, but prefer structural fixes).
*   **Testing**:
    *   Tests must be in the `tests/` directory (integration style), not in `src/`.
    *   Benchmarks are integration tests in `tests/benchmark/` using `std::time::Instant`.
    *   Integration tests in subdirectories must be registered in a root test file (e.g., `tests/integration/mod.rs`).

## Package: umt_wasm (WebAssembly)

Located in `package/umt_wasm`. Auto-generated wasm-bindgen wrappers over `umt_rust`.

* **Generate bindings**: from `package/umt_wasm`, `bun run gen` (or `cargo run --manifest-path codegen/Cargo.toml` then `cargo fmt`).
* **Do not edit** `src/generated.rs` or `doc/generated.md` by hand. After changing `umt_rust` public `umt_*` functions, regenerate and commit both files.
* Codegen only considers `pub fn umt_*`. Modules that omit the prefix (currently `umt_rust::ip`) are invisible — they are neither generated nor listed as skipped.
* Functions whose signatures are not wasm-bindgen-friendly (`DateTime<Utc>`, custom enums, generics, closures) are listed as skipped in `doc/generated.md`. Hand-written adapters go in `src/manual.rs`. `umt_pipe` / `umt_create_pipeline` are skipped (generics). TypeScript `umt/Pipe` operators have no wasm equivalent.
* **CI**: `.github/workflows/wasm-plugin-ci.yml` includes a `codegen-sync` job that fails if generated files drift. Build and test run with cargo / bun; Nix is not used.

## Package: umt_go (Go)

Located in `package/umt_go`. Partial port. Module path `github.com/riya-amemiya/umt-go`; import `github.com/riya-amemiya/umt-go/src/<pkg>` (for example `src/math`, `src/ip`). Go 1.24.1. CI is `.github/workflows/go-package-ci.yml` (Makefile targets).

* `make test`: `go test -v -race ./...`
* `make fmt` / `make check` / `make build`
* Tests live under `src/tests/<pkg>/` and import the `src/` packages.
* IP signatures differ from TypeScript: `CidrToLong` takes `"network/prefix"` and returns `[start, end]`; `IsInRange(ip, "network/prefix")`; `GetNetworkAddress` returns a dotted string; `LongToIp` / `CidrToSubnetMask` panic on invalid input.
* `Division` is variadic (`Division(10, 2, 5)` is `1`) and has no remainder mode. TypeScript / Python / Rust `division` is binary. Empty `Addition` is `0`; empty `Multiplication` is `1`; empty `Subtraction` is `0`. `CountOccurrences` is non-overlapping; empty search → `0`. `GCD` / `LCM` are binary `int`. `Factorial` takes `int` (`<= 1` including negatives → `1`). `NCr` / `NPr` return `-1` for invalid inputs (TypeScript / Python use `NaN`; Rust / wasm use `0`). `LevenshteinDistance` is in `src/array` and compares runes. There is no Damerau helper. `Factorize` returns **all divisors** (`Factorize(12)` is `[1, 2, 3, 4, 6, 12]`), not TypeScript `factorize`. `PrimeFactorization` is the flat prime-factor list and uses the absolute value (`PrimeFactorization(-12)` is `[2, 2, 3]`; TypeScript / Python / Rust `primeFactorization(-12)` is `[]`).
* Date helpers include `StartOf` / `EndOf` / `AddDuration` / `IsBusinessDay` / `FormatDate`. There is no `IsBetween`, `AddBusinessDays`, `BusinessDaysBetween`, unix conversion, `IsSame`, or `ParseDate`. `FormatDate` has no `Z` / `ZZ` tokens. There is no `EncodeHex` / `DecodeHex`, `EncodeBase64Url` / `DecodeBase64Url`, `IsValidIp`, `ParseCidr`, or TypeScript `umt/Pipe` operators. `Pipe` is data-first `any` and returns the value even with no functions (`Pipe(1)` is `1`).
* Fixed regexes: cache with package-level `regexp.MustCompile` (`CamelCase`, `KebabCase`, `Slugify`, `UnescapeHtml`, `SanitizeString`, `HexaToRgba`, `StripAnsi` / `StripTags` / `Words`, `NormalizeWhitespace`, `IsAbsoluteUrl`, `JoinPath` slash regexes, UA extractors, calculator, `ParseEmail`, `applyFormatter` / `getValue`). Caller-built patterns (`FormatString` placeholder, `RegexMatch`, currency symbol) stay inline. `EscapeHtml` / `EscapeRegExp` / `DeleteSpaces` / `ToFullWidth` / `ToHalfWidth` scan runes; they do not compile a regex. `IsPrivateIp` hoists the three RFC 1918 `(network, mask)` pairs at package init, matching TypeScript / Python / Rust. `DecodeBase32` uses a 256-entry lookup table (Python still uses `str.find`). `ToBaseN` is `strconv.FormatInt` and panics if the base is outside `2`–`36`. `FromBase64` uses `base64.StdEncoding` (padding required) and returns `"Invalid Base64 string"`; invalid UTF-8 is returned as raw bytes, not an error. `RadToDeg` / `DegToRad` use native `*` `/`.

## Package: umt_i18n (TypeScript)

Located in `package/umt_i18n`. Nested-key translator (`UMT_i18n`), not a port of `package/main`. npm name `umt-i18n`. Depends on `umt` for types only.

* **Setup**: `bun install`
* **Testing**: `bun run test` (Jest, `src/tests`)
* **Linting**: `bun run lint`
* Placeholders are `{{name}}`. Plural suffixes `_zero` / `_one` / `_other` except locales `ja` / `zh` / `ko`. Lookup: current → fallback locales → default locale → `defaultValue` or the key.

## Algorithms & Specific Implementations
*   **String Distance**: Implement Levenshtein and similar algorithms using O(min(N, M)) space complexity (two-row strategy). TypeScript compares UTF-16 code units; Python / Rust / Go compare Unicode scalars. Damerau is restricted OSA (adjacent transposition is 1; `"ca"` / `"abc"` is 3). Go `LevenshteinDistance` is in `src/array`; there is no Go Damerau helper.
*   **Business days**: `isBusinessDay` is a weekday that is not a listed holiday (`isSameDay` / calendar day). `addBusinessDays` does not count the start date and preserves the time of day. `businessDaysBetween` is start excluded / end included, ignores time of day, and is the inverse when `end` is a business day. Weekend holidays and duplicate calendar days do not extra-count. Python / Rust match. Go has `IsBusinessDay` only. Wasm skips `DateTime<Utc>` helpers.
*   **Sorting**: When sorting lists with `NaN`, use a single-pass partition (valid vs. NaN) followed by sorting the valid partition.
*   **Unwrap**: `umt_unwrap` should panic with a message on `None`/`null`.
*   **Equality**: Custom equality checks should strictly distinguish `1` (int) from `True` (bool).
*   **Prime factors**: TypeScript / Python / Rust `factorize` is a flat prime-factor list; `primeFactorization` is `{ number, count }` and empty for `n ≤ 1` including negatives. Go `Factorize` is all divisors; Go `PrimeFactorization` is the flat list. Wasm generates `factorize` / `isPrime` and skips `primeFactorization`. Do not document 6k±1 trial division as an API change.
