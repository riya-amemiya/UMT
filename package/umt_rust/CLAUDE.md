# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Common Development Commands

**Build and Test:**

- `cargo build` - Build the library
- `cargo build --release` - Build optimized release version
- `cargo test` - Run all tests (integration tests in `tests/`; `rust-package-ci.yml` does not run this)
- `cargo test test_name` - Run specific test
- `cargo fmt` - Format code according to rustfmt.toml
- `cargo clippy` - Run linter (`cargo clippy -- -D warnings` in CI)
- `cargo doc --open` - Generate and view documentation

Nightly toolchain, edition 2024. After adding a public `umt_*` function, regenerate wasm bindings in `package/umt_wasm` (`bun run gen`).

## Code Architecture

Port of TypeScript `package/main`. Modules are declared in `src/lib.rs`: `advance`, `array`, `async_util`, `color`, `consts`, `crypto`, `data_structure`, `date`, `error`, `function`, `ip`, `iterator`, `map`, `math`, `number`, `object`, `predicate`, `random`, `simple`, `string`, `time`, `tool`, `ua`, `unit`, `url`, `validate`.

Each module typically has:

- Individual function files (e.g. `average.rs`, `gcd.rs`)
- `mod.rs` that re-exports with `pub use`
- Matching tests under `tests/<module>/`

### Code Conventions

- Public functions are prefixed with `umt_` **except** `umt_rust::ip` (`cidr_to_long`, `ip_to_long`, …). Wasm codegen only wraps `pub fn umt_*`.
- Performance-critical functions may use `#[inline]`
- Patterns compile with `matchador::Regex`, which searches byte slices. Search a `&str` through the crate-private `re` module (`src/re.rs`: `find`, `find_iter`, `captures`, `captures_iter`, `split`, `replace_all`, `replace_all_with`), and pass `s.as_bytes()` to `is_match`. `umt_words` and `umt_regex_match` take `matchador::Regex`.
- Cache fixed `matchador::Regex` values in `std::sync::LazyLock` statics. Do not use `OnceLock` for these; the crate already uses `LazyLock` (`umt_strip_ansi`, `umt_strip_tags`, `umt_words`, `umt_normalize_whitespace`, `umt_unescape_html`, `umt_is_absolute_url`, `umt_hexa_to_rgba`, `umt_format` escaped-text, `umt_parse_date` format tokens / compiled matchers, `umt_math_converter`, `umt_literal_expression`, `apply_formatter`, `get_value`, `parse_email`, UA extractors). Caller-built patterns (`format_string` placeholder `{...}`, calculator, `umt_regex_match`) stay inline. `umt_pipe` is fluent-only; TypeScript 5.3.0 data-first `pipe(value, fn, ...)` and `umt/Pipe` operators are not ported. Wasm skips `umt_pipe`.
- Tests must be in `tests/`, not in `src/`
- Stable Rust only (no `let_chains`)
- IP helpers return `Result` (except `long_to_ip` → `String` and `get_ip_class` → `""` on invalid input)
- Date `DateTime<Utc>` calendar fields are wall-clock values except `umt_from_unix` / `umt_to_unix`. `umt_is_business_day` is a weekday that is not a listed holiday (`umt_is_same_day`). `umt_add_business_days` does not count the start date and preserves the time of day. `umt_business_days_between` is start excluded / end included and ignores time of day. Weekend holidays and duplicate calendar days do not extra-count. Wasm skips these (`DateTime<Utc>`). Go has `IsBusinessDay` only.
- UA extractors return `Browser` / `Device` / `Os` enums. Opera (`opr/`) is `Browser::Other`. Android without `mobile` is `Device::Tablet`. Wasm skips all four UA functions.
- `umt_sanitize_string` is ASCII-only (CJK / emoji dropped) and is not `umt_strip_ansi`. `umt_join_path` is a slash join (`trim_start_matches` / `trim_end_matches`), not a regex. `umt_escape_regexp` does not escape `-` or `/`; wasm JS name is `escapeRegexp`.
- `umt_escape_html` encodes `& < > " '` only (TypeScript also encodes backtick and `/`). `umt_to_full_width` is ASCII alnum only. `umt_to_half_width` is full-width alnum only (Python also converts `U+FF01`–`U+FF5E` and `U+3000`). `is_private_ip` hoists RFC 1918 masks in a `LazyLock` static.
- `umt_decode_base32` uses a `const [u8; 256]` lookup (`0xFF` = invalid) and returns `Err` on invalid / lowercase characters. TypeScript maps those to `0`. Wasm skips encode (generic) and decode (`Result`).
- `umt_from_base64` decodes the standard alphabet (padding required). Invalid Base64 → `Err("Invalid Base64 string")`. Invalid UTF-8 → `Err("Invalid UTF-8 sequence")`. TypeScript `fromBase64` accepts missing padding and maps invalid UTF-8 to U+FFFD. Wasm generates both. `umt_encode_base64_url` has no padding; `umt_decode_base64_url` accepts padding. `umt_decode_hex` returns `Err` on odd length or non-hex. `umt_slugify` is ASCII-only (`"japanese"`). `umt_parse_email` rejects length `> 320` UTF-16 code units and uses the matching regex for every RFC level.
- `umt_to_base_n` has no default radix. Invalid radix returns the string `"Invalid radix"`. Wasm generates `toBaseN` / `toBinary` / `toHex`.
- `umt_rad_to_deg` / `umt_deg_to_rad` use native `f64` multiply, not `umt_division` / `umt_multiplication`. Wasm generates both.
- Empty `umt_addition` is `0.0`; empty `umt_multiplication` is `1.0`; empty `umt_subtract` is `0.0` (TypeScript `subtract()` throws). `umt_division` is binary; remainder is `umt_division_with_remainder` (wasm-skipped). Go `Division` is variadic. `umt_gcd` / `umt_lcm` are binary `i32`. `umt_factorial` is `i32` (`13!` does not fit). `umt_ncr` / `umt_npr` return `0` for invalid arguments and `i32` overflow. `umt_factorize` is a flat prime-factor list (`i32`). `umt_prime_factorization` returns `PrimeFactor { number, count }` and is empty for `n ≤ 1` including negatives (wasm-skipped). Go `Factorize` is all divisors. `umt_count_occurrences` is non-overlapping; empty search → `0`. `umt_levenshtein_distance` / `umt_damerau_levenshtein_distance` compare Unicode scalars (TypeScript is UTF-16). Damerau is restricted OSA.

### Testing Patterns

- Each function has a dedicated test file (`test_function_name.rs`)
- Tests include edge cases and random data
- Benchmarks are integration tests in `tests/benchmark/` using `std::time::Instant`

## 言語設定 / Language Settings

This project supports both English and Japanese:

- コード内の説明やドキュメントは英語で記述されています
- 開発者は日本語でのコミュニケーションを希望しています
- When requested, respond in Japanese
