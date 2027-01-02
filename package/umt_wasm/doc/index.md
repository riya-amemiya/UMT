# UMT Wasm Package

個人的に作った便利関数集
個人用途なので破壊的変更がある可能性があります。
Wasm Packageに依存関係はありません。
JavaScriptからの呼び出しに対応しています。

`umt-plugin-wasm` wraps [`umt_rust`](../umt_rust) with wasm-bindgen. Crate version is **0.5.0** (depends on `umt_rust` 0.8.0). TypeScript `package/main` remains the behavioral source of truth; this package only exposes what the Rust crate can map across the wasm ABI.

## Install

```bash
yarn add umt-plugin-wasm
```

## Layout

| Path | Role |
| --- | --- |
| `codegen/` | Walks `../umt_rust/src`, finds every `pub fn umt_*`, emits wrappers |
| `src/generated.rs` | Auto-generated `#[wasm_bindgen]` functions. **Do not edit.** |
| `doc/generated.md` | Coverage report (generated + skipped). **Do not edit.** |
| `src/manual.rs` | Hand-written adapters for signatures codegen cannot emit |
| `src/lib.rs` | Re-exports `generated` then `manual` |

## Regenerating bindings

After adding or changing public `umt_*` functions in `umt_rust`:

```bash
cd package/umt_wasm
bun run gen
# equivalent:
# cargo run --manifest-path codegen/Cargo.toml
# cargo fmt
```

Commit `src/generated.rs` and `doc/generated.md` together. CI job `codegen-sync` in `.github/workflows/wasm-plugin-ci.yml` regenerates and fails on `git diff`.

The crate uses Rust edition 2024 and the nightly toolchain (same as `umt_rust`). `bun run gen` formats with `cargo +nightly fmt`.

## What gets skipped

Codegen only considers `pub fn umt_*`. Functions without that prefix are **invisible** — they are not generated and do not appear in the skipped table. The entire `umt_rust::ip` module (`cidr_to_long`, `ip_to_long`, `is_private_ip`, …) is in that category; IPv4 helpers are available from TypeScript and Python, not from this wasm package.

Of the `umt_*` functions it does see, codegen only wraps signatures that map onto the wasm-bindgen ABI (scalars, `String`, `Vec` of those, `Result` of those). Typical skip reasons, listed in `doc/generated.md`:

- `&DateTime<Utc>` / `DateTime<Utc>` — most Date helpers including `umt_is_between`, `umt_is_business_day`, `umt_add_business_days`, `umt_business_days_between`, `umt_from_unix`, `umt_week_of_year`
- Custom enums such as `UnixTimeUnit`, `DateInclusivity`, `DurationUnit`
- Generics, closures, async, and reference returns (`&'static str`)

To expose a skipped or unprefixed function, add an adapter in `src/manual.rs` (usually converting through strings, `f64` epoch millis, or serde) and `pub use` it from `src/lib.rs`. Do not try to force it through codegen. Rename a Rust function to `umt_*` only if you intend the wasm wrapper to pick it up automatically.

A few Date helpers that already use wasm-friendly types (`umt_is_leap_year`, `umt_day_of_week`, timezone offset strings) are generated automatically.

`slugify` and `mathConverter` are generated. They follow the Rust crate, so wasm `slugify` drops CJK (`"japanese"`), matching TypeScript / Python / Rust. `calculator` (HashMap exchange rates), `parseEmail` (`Option<ParseEmailOptions>`), and the UA extractors (`Browser` / `Device` / `Os` / `UserAgentInfo`) are skipped.

`toBaseN` / `toBinary` / `toHex` are generated from Rust (`i64`). Invalid radix returns the string `"Invalid radix"`. TypeScript `toBaseN` defaults to radix 2 and throws `RangeError`; Go panics. `encodeBase32` (generic `AsRef<[u8]>`) and `decodeBase32` / `decodeBase32ToString` (`Result<_, Base32Error>`) are skipped. TypeScript `decodeBase32` maps invalid characters to `0`; the Rust decode that wasm would wrap errors instead.

`addition` / `subtract` / `multiplication` are generated (`Vec<f64>`). Empty subtract is `0`, unlike TypeScript `subtract()` which throws. `division` is generated as binary `f64` (no remainder pair). `umt_division_with_remainder` is skipped (`Option<DivisionResult>`). `countOccurrences` is generated and is non-overlapping; empty search → `0`.

`factorial` / `gcd` / `lcm` / `ncr` / `npr` are generated from Rust `i32`. `factorial(13)` does not fit (`13!` is larger than `i32::MAX`). Invalid `ncr` / `npr` return `0`, not TypeScript / Python `NaN`. `gcd` / `lcm` are binary integers; TypeScript / Python scale decimals. `isPrime` (`f64`) and `factorize` (`i32`, flat prime-factor list) are generated. `primeFactorization` is skipped (`Vec<PrimeFactor>`). Go `Factorize` is all divisors, not this `factorize`. `levenshteinDistance` / `damerauLevenshteinDistance` are generated and compare Unicode scalars (TypeScript compares UTF-16 code units). Damerau is restricted OSA (`"ca"` / `"abc"` is `3`; `"😀x"` / `"x😀"` is `1` here and `2` in TypeScript).

`toBase64` / `fromBase64` are generated. They follow Rust: padding is required, invalid Base64 and invalid UTF-8 become JS exceptions. TypeScript `fromBase64` uses `atob` + `TextDecoder` (missing padding accepted; invalid UTF-8 → U+FFFD). `encodeBase64Url` / `decodeBase64Url` are generated the same way (URL-safe alphabet, decode is a `Result`). `encodeHex` (generic) and `decodeHex` (`Result<_, HexError>`) are skipped. `degToRad` / `radToDeg` are generated from Rust native float multiply, not TypeScript's `multiplication` / `division` helpers.

`sanitizeString`, `deleteSpaces`, `countOccurrences`, `joinPath`, `escapeRegexp`, `escapeHtml`, `toFullWidth`, `toHalfWidth`, and `splitByLength` are generated. `sanitizeString` is ASCII-only (CJK / emoji dropped) and is not `stripAnsi` (ESC gone, CSI leftovers remain). `countOccurrences` is non-overlapping; empty search → `0`. `joinPath` takes an array of strings, not rest arguments, and does not resolve `.` / `..`. Wasm `splitByLength` follows Rust: Unicode scalars, and length `0` returns `[]` (TypeScript treats a length below `1` as `1`). Wasm skips `mask` (`&MaskOptions`). Wasm's JS name is `escapeRegexp` (lowercase `p`); TypeScript is `escapeRegExp`. Wasm `escapeHtml` follows Rust (no backtick or `/`). Wasm `toHalfWidth` is full-width alnum only, not Python's broader punctuation / space table.

`umt_pipe` and `umt_create_pipeline` are skipped (generic type parameters). TypeScript 5.3.0 data-first `pipe(value, fn, ...)` and `umt/Pipe` operators (`filter`, `transform`, `fold`, …) have no wasm equivalent.

## Build and test

```bash
bun install
bun run test          # wasm-pack --target nodejs then Jest
cargo test --all
cargo clippy -- -D warnings
cargo fmt --check
```

`wasm-pack` release metadata disables `wasm-opt` so the build does not download a binaryen binary.
