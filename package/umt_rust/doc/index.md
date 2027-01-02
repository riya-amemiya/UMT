# UMT Rust

A collection of useful functions that I personally created.

It is for personal use, so there may be destructive changes.

TypeScript `package/main` is the source of truth. Public functions are prefixed with `umt_`, except `umt_rust::ip` (unprefixed; wasm codegen ignores them). Tests live in `tests/` (integration style), not in `src/`. Nightly toolchain, edition 2024. Crate version is in `Cargo.toml` (currently 0.8.0).

```bash
cargo test
cargo fmt
cargo clippy
cargo doc --open
```

`.github/workflows/rust-package-ci.yml` runs `cargo fmt --check`, `cargo clippy -- -D warnings`, and `cargo build`. It does **not** run `cargo test`; run `cargo test` in this directory locally. Wasm CI (`package/umt_wasm`) runs `cargo test --all` for the wasm crate, not this crate's `tests/`.

## Modules

`src/lib.rs` exports:

| Module | Notes |
| --- | --- |
| `advance`, `array`, `async_util`, `color`, `consts` | Same grouping as TypeScript |
| `crypto` | RFC 4648 Base32 / Base58 / hex. See below |
| `data_structure` | `LRUCache`, `TTLCache`, `PriorityQueue`, `Deque` |
| `date` | Calendar helpers; wasm skips most (`DateTime<Utc>`) |
| `error`, `function` | Result helpers; debounce / memoize / throttle |
| `ip` | **Not** `umt_`-prefixed. See below |
| `iterator`, `map`, `math`, `number`, `object` | |
| `predicate`, `random`, `simple`, `string`, `time`, `tool`, `ua`, `unit`, `url`, `validate` | `umt_pipe` is fluent-only (see below). |

Runtime dependencies include `chrono`, `hc-re`, `serde`, `rand`, and others listed in `Cargo.toml` (the crate is not dependency-free).

Regexes are `hc_re::Regex` values from happy-cracking's regex engine. `umt_words` and `umt_regex_match` take an `hc_re::Regex`, and its methods take byte slices, so a caller passes `s.as_bytes()`. Fixed regexes are compiled once in `std::sync::LazyLock` statics (`umt_strip_ansi`, `umt_strip_tags`, `umt_words`, `umt_normalize_whitespace`, `umt_unescape_html`, `umt_is_absolute_url`, `umt_hexa_to_rgba`, `umt_format` escaped-text `[...]`, `umt_parse_date` format tokens, `umt_math_converter`, `umt_literal_expression`, `apply_formatter`, `get_value`, `parse_email`, UA extractors). Patterns built from caller input stay inline (`format_string` placeholder `{...}`, calculator, `umt_regex_match`). Date `umt_format` is not string `format_string`. Prefer `LazyLock` over compiling the same pattern on every call.

## Date helpers

Local-time calendar helpers in `src/date/`. Week boundaries are Sunday-start. There are no UTC variants.

`DateTime<Utc>` **calendar fields** are treated as wall-clock values to match TypeScript local `Date`, except `umt_from_unix` / `umt_to_unix`, which use real epoch timestamps.

| Function | Notes |
| --- | --- |
| `umt_is_between(date, start, end, unit, inclusivity)` | `unit` is `Option<DateBoundaryUnit>`. Inclusivity is the `DateInclusivity` enum (`Exclusive` = `"()"`, default in TS/Python). There is no default argument — pass `DateInclusivity::Exclusive` explicitly. Ranges are not swapped. |
| `umt_is_business_day` | Weekday (Mon–Fri) and not in `holidays`. Holidays compared with `umt_is_same_day` (calendar day; time of day ignored). Saturday and Sunday are never business days. Wasm skips it (`DateTime<Utc>`). |
| `umt_add_business_days` / `umt_sub_business_days` | Adds `amount` business days (`umt_is_business_day`). Start date is not counted. Friday + 1 is Monday, Saturday + 1 is Monday. `amount == 0` returns a clone and does not snap to a business day. Preserves the time of day. Listed holidays skip weekdays only: weekend holidays, the start date, dates outside the open-closed range, and duplicate calendar days do not extra-count. Wasm skips both. |
| `umt_get_quarter` | Jan–Mar → 1, matching `umt_start_of(..., Quarter)`. |
| `umt_week_of_year` | Sunday-start week index. Week 1 contains January 1. Not ISO-8601. |
| `umt_from_unix` / `umt_to_unix` | `UnixTimeUnit::Second` or `Millisecond`. Seconds are floored. No default unit — pass `UnixTimeUnit::Second` to match TS/Python `"s"`. |
| `umt_format` / `umt_format_iso` | Token formatter. No default pattern — pass `"YYYY-MM-DDTHH:mm:ssZ"` or use `umt_format_iso`. Third argument is `timezone_offset_minutes` (TypeScript `format` reads the `Date`'s own offset). `[text]` is copied as-is. Wasm skips both (`DateTime<Utc>`). |
| `umt_parse_date` | Inverse of `umt_format`. Same tokens and `[text]` escapes. Returns `None` on mismatch or out-of-range fields (TypeScript returns an Invalid Date). Wasm skips it (`Option<DateTime<Utc>>`). |
| `umt_is_same` / `umt_is_after` / `umt_is_before` | Strict equality / comparison. `unit` is `Option<DateBoundaryUnit>`. Omit (`None`) for exact timestamps. Wasm skips all three. |
| `umt_days_in_month` / `umt_business_days_between` | Local-time month length; signed business-day count (start excluded, end included). `umt_business_days_between` compares calendar days and ignores time of day. Inverse of `umt_add_business_days` when `end` is a business day. Weekend holidays and duplicate calendar days are ignored; a holiday on `start` is excluded, a holiday on `end` is subtracted. Wasm skips both. |

```rust
use chrono::{Datelike, TimeZone, Utc};
use umt_rust::date::{
    umt_add_business_days, umt_business_days_between, umt_format, umt_from_unix,
    umt_is_between, umt_is_business_day, DateInclusivity, UnixTimeUnit,
};

let start = Utc.with_ymd_and_hms(2025, 4, 10, 10, 0, 0).unwrap();
let mid = Utc.with_ymd_and_hms(2025, 4, 15, 12, 0, 0).unwrap();
let end = Utc.with_ymd_and_hms(2025, 4, 20, 18, 0, 0).unwrap();
assert!(umt_is_between(&mid, &start, &end, None, DateInclusivity::Exclusive));

let friday = Utc.with_ymd_and_hms(2025, 4, 18, 9, 30, 0).unwrap();
let monday = Utc.with_ymd_and_hms(2025, 4, 21, 9, 30, 0).unwrap();
assert_eq!(umt_add_business_days(&friday, 1, &[]).day(), 21);
assert!(umt_is_business_day(&monday, &[]));
assert_eq!(umt_business_days_between(&friday, &monday, &[]), 1);

let epoch = umt_from_unix(0.0, UnixTimeUnit::Second);
assert_eq!(epoch.timestamp(), 0);

assert_eq!(umt_format(&friday, "YYYY-MM-DD", 0), "2025-04-18");
assert_eq!(umt_format(&friday, "[Year:] YYYY", 0), "Year: 2025");
```

`umt_is_same` matches TypeScript / Python `isSame`. Wasm bindings for most of these Date helpers are **not** auto-generated (`DateTime<Utc>` / custom enums). See `package/umt_wasm/doc/index.md`.

## Crypto helpers

RFC 4648 Base32 in `src/crypto/` (alphabet `A-Z` + `2-7`, `=` padding). Encoding, not encryption.

| Function | Notes |
| --- | --- |
| `umt_encode_base32` | Generic `AsRef<[u8]>` (string or bytes). Empty input → `""`. `"Hello"` → `"JBSWY3DP"`. `"f"` → `"MY======"`. Wasm skips it (generics). |
| `umt_decode_base32` | `Result<Vec<u8>, Base32Error>`. Skips `=` anywhere. **Errors** on invalid / lowercase characters (`"1A"`, `"jbswy3dp"`). TypeScript `decodeBase32` maps those to value `0` and does not throw. Uses a `const [u8; 256]` lookup (`0xFF` = invalid). Wasm skips it (`Result`). |
| `umt_decode_base32_to_string` | UTF-8 string of `umt_decode_base32`. Wasm skips it. |
| `umt_encode_hex` | Generic `AsRef<[u8]>`. Lowercase, two digits per byte. Empty → `""`. `"Hello"` → `"48656c6c6f"`. Wasm skips it (generics). |
| `umt_decode_hex` | `Result<Vec<u8>, HexError>`. Accepts upper and lower case. **Errors** on odd length or non-hex (`"abc"`, `"zz"`). TypeScript `decodeHex` does not validate. Wasm skips it (`Result`). |

```rust
use umt_rust::crypto::{
    umt_decode_base32, umt_decode_base32_to_string, umt_decode_hex, umt_encode_base32,
    umt_encode_hex,
};

assert_eq!(umt_encode_base32("Hello"), "JBSWY3DP");
assert_eq!(umt_decode_base32_to_string("JBSWY3DP").unwrap(), "Hello");
assert!(umt_decode_base32("1A").is_err());
assert_eq!(umt_encode_hex("Hello"), "48656c6c6f");
assert_eq!(umt_decode_hex("00FF").unwrap(), vec![0, 255]);
assert!(umt_decode_hex("abc").is_err());
```

## String helpers

Unicode-aware string utilities in `src/string/`. Most helpers match TypeScript `package/main/src/String`; `umt_escape_html`, `umt_unescape_html`, and `umt_from_base64` differ as noted below.

| Function | Notes |
| --- | --- |
| `umt_strip_ansi` | Removes CSI (colors, cursor) and OSC sequences. Incomplete CSI with no final byte is left unchanged (`"\u{001B}[31"` stays). Unlike a full sanitizer, other non-printables are kept. |
| `umt_strip_tags` | Deletes HTML/XML tags, repeating until stable so `"<sc<script>ript>"` becomes `""`. |
| `umt_words(s, pattern)` | Default: split on camelCase / acronym boundaries and non-letter/number separators. Pass `Some(&regex)` to return that pattern's matches instead (empty if nothing matches). |
| `umt_normalize_whitespace` | Collapses Unicode `\s+` to a single space and trims. |
| `umt_delete_spaces` | Removes every Unicode whitespace character (`char::is_whitespace`). `"Hello World"` → `"HelloWorld"`. |
| `umt_sanitize_string` | Keeps printable ASCII (space through tilde) plus TAB / LF / CR. Drops NULL, other C0, DEL, ANSI ESC, and **all non-ASCII** (CJK, emoji, `"é"`). Unlike `umt_strip_ansi`, CSI leftovers remain (`"\u{001B}[31mred\u{001B}[0m"` → `"[31mred[0m"`). Char filter, not a regex. |
| `umt_count_occurrences` | Non-overlapping substring count. `"aaaa"` / `"aa"` is `2`, not `3`. Empty search → `0`. Generated for wasm. |
| `umt_levenshtein_distance` | Insert / delete / substitute. Identical → `0`. Empty vs `s` → `s.chars().count()`. Adjacent transposition is **two** edits (`"ab"` / `"ba"` is `2`). Compares **Unicode scalar values** (`chars()`). TypeScript `levenshteinDistance` compares UTF-16 code units. Generated for wasm. |
| `umt_damerau_levenshtein_distance` | Restricted optimal string alignment: an **adjacent** transposition is 1 (`"ca"` / `"ac"` is `1`). A substring is not edited twice (`"ca"` / `"abc"` is `3`). Scalars, so `"😀x"` / `"x😀"` is `1` (TypeScript UTF-16 distance is `2`). Go has no Damerau helper. Generated for wasm. |
| `umt_unescape_html` | Named entities plus decimal / hex numeric references. Decodes via `char::from_u32` (rejects surrogates and out-of-range). Does **not** apply TypeScript's extra NULL / C0 / DEL / C1 filters. |
| `umt_escape_html` | Encodes `& < > " '`. Does **not** encode backtick or `/`. TypeScript `escapeHtml` also maps backtick → `&#x60;` and `/` → `&#x2F;`. Char scan, not a regex. Generated for wasm. |
| `umt_to_full_width` | ASCII digits and letters only (`0-9A-Za-z`), each code point `+ 0xFEE0`. Punctuation and space stay (`"a-b!"` → `"ａ-ｂ!"`). Generated for wasm. |
| `umt_to_half_width` | Full-width digits and letters only (`０-９Ａ-Ｚａ-ｚ`). CJK, punctuation, and ideographic space stay. Python also converts `U+FF01`–`U+FF5E` and `U+3000`. Generated for wasm. |
| `umt_camel_case` | Lowercases only the first alphanumeric character. Does not split acronyms (`"HELLO"` → `"hELLO"`). |
| `umt_kebab_case` | Inserts dashes on case boundaries. Splits acronyms (`"XMLHttpRequest"` → `"xml-http-request"`). |
| `umt_slugify` | NFD, drop combining marks, lowercase, hyphenate. ASCII letters and digits only, so CJK is dropped (`"Japanese: こんにちは"` → `"japanese"`). TypeScript / Python / wasm match. Generated for wasm. |
| `umt_to_base64` | UTF-8 → standard Base64 (`STANDARD` engine). Empty → `""`. `"Hello World"` → `"SGVsbG8gV29ybGQ="`. Generated for wasm. |
| `umt_from_base64` | `Result<String, String>`. Empty → `Ok("")`. **Requires padding.** Invalid Base64 → `Err("Invalid Base64 string")`. Invalid UTF-8 (`"gA=="`) → `Err("Invalid UTF-8 sequence")`. TypeScript `fromBase64` accepts missing padding and maps invalid UTF-8 to U+FFFD. Generated for wasm. |
| `umt_encode_base64_url` | RFC 4648 section 5, no padding. `"Hello World"` → `"SGVsbG8gV29ybGQ"`. Generated for wasm. |
| `umt_decode_base64_url` | Padding optional. Invalid Base64 → `Err("Invalid Base64 string")`. Invalid UTF-8 → `Err("Invalid UTF-8 sequence")`. Generated for wasm. |
| `umt_mask` | Keeps `start` leading and `end` trailing **Unicode scalars** (defaults `1` / `1`) and fills the middle with `char` (default `"*"`). `MaskOptions` fields are `Option`; `None` is the default. `start: Some(0)` hides the first character. Combining marks count separately. Wasm skips this (`&MaskOptions`). |
| `umt_split_by_length` | Chunks of `length` Unicode scalars. Remainder stays in the last chunk. Empty input → empty. Length `0` → empty (TypeScript treats a length below `1` as `1`). Generated for wasm (`usize`). |

```rust
use umt_rust::string::{
    umt_camel_case, umt_count_occurrences, umt_damerau_levenshtein_distance,
    umt_decode_base64_url, umt_delete_spaces, umt_levenshtein_distance,
    umt_encode_base64_url, umt_escape_html, umt_from_base64, umt_kebab_case,
    umt_mask, umt_normalize_whitespace, umt_sanitize_string, umt_slugify,
    umt_split_by_length, umt_strip_ansi, umt_strip_tags, umt_to_base64,
    umt_to_full_width, umt_to_half_width, umt_unescape_html, umt_words,
    MaskOptions,
};

assert_eq!(umt_strip_ansi("\u{001B}[31mred\u{001B}[0m"), "red");
assert_eq!(umt_sanitize_string("\u{001B}[31mred\u{001B}[0m"), "[31mred[0m");
assert_eq!(umt_sanitize_string("日本語"), "");
assert_eq!(umt_count_occurrences("ababab", "ab"), 3);
assert_eq!(umt_count_occurrences("aaaa", "aa"), 2);
assert_eq!(umt_count_occurrences("hello", ""), 0);
assert_eq!(umt_levenshtein_distance("kitten", "sitting"), 3);
assert_eq!(umt_levenshtein_distance("ab", "ba"), 2);
assert_eq!(umt_damerau_levenshtein_distance("ca", "ac"), 1);
assert_eq!(umt_damerau_levenshtein_distance("ab", "ba"), 1);
assert_eq!(umt_delete_spaces("  tab\t space "), "tabspace");
assert_eq!(umt_strip_tags("<p>Hello <b>World</b></p>"), "Hello World");
assert_eq!(umt_words("XMLHttpRequest", None), vec!["XML", "Http", "Request"]);
assert_eq!(umt_normalize_whitespace("  hello   world \t\n foo "), "hello world foo");
assert_eq!(umt_unescape_html("Tom &amp; Jerry"), "Tom & Jerry");
assert_eq!(umt_escape_html("<script></script>"), "&lt;script&gt;&lt;/script&gt;");
assert_eq!(umt_to_full_width("Abc123"), "Ａｂｃ１２３");
assert_eq!(umt_to_half_width("ＡＢＣ１２３"), "ABC123");
assert_eq!(umt_camel_case("hello-world"), "helloWorld");
assert_eq!(umt_kebab_case("XMLHttpRequest"), "xml-http-request");
assert_eq!(umt_slugify("Hello World!"), "hello-world");
assert_eq!(umt_slugify("Japanese: こんにちは"), "japanese");
assert_eq!(umt_to_base64("Hello World"), "SGVsbG8gV29ybGQ=");
assert_eq!(umt_from_base64("SGVsbG8gV29ybGQ=").unwrap(), "Hello World");
assert!(umt_from_base64("SGVsbG8gV29ybGQ").is_err());
assert_eq!(umt_encode_base64_url("Hello World"), "SGVsbG8gV29ybGQ");
assert_eq!(umt_decode_base64_url("SGVsbG8gV29ybGQ").unwrap(), "Hello World");
assert_eq!(umt_from_base64("gA==").unwrap_err(), "Invalid UTF-8 sequence");
assert_eq!(umt_mask("secret", &MaskOptions::default()), "s****t");
assert_eq!(umt_split_by_length("abcdefg", 3), vec!["abc", "def", "g"]);
assert!(umt_split_by_length("abc", 0).is_empty());
```

## Color and URL helpers

| Function | Notes |
| --- | --- |
| `umt_hexa_to_rgba` | `#` plus 3, 6, or 8 hex digits → `Rgba`. Invalid input is `Err`. Wasm skips this (`Result<Rgba, HexColorError>`). TypeScript `hexaToRgba` does not validate. |
| `umt_get_luminance` / `umt_get_contrast_ratio` | WCAG 2.1 relative luminance and contrast. Wasm skips both (`RgbaInput`). |
| `umt_parse_query_string` | Raw query or a URL. Treated as a URL only when the string contains `://`. `mailto:a@b.c?subject=Hi` stays a raw query (`"mailto:a@b.c?subject"` → `"Hi"`). TypeScript 6.0.0 reads that `mailto:` URL (`{ subject: "Hi" }`). A later `://` still switches this crate into URL mode. Wasm skips it (`HashMap`). |
| `umt_stringify_query` | Inverse of `umt_parse_query_string`. No leading `?`. Wasm skips it (`HashMap`). |
| `umt_is_absolute_url` | RFC 3986 scheme check. Protocol-relative URLs are not absolute. Generated for wasm. |
| `umt_join_path` | Slash-normalizing string join (`&[&str]`), not `std::path::Path`. Keeps the first segment's leading `/` and the last segment's trailing `/`. Empty pieces are dropped. No `.` / `..` resolution. Uses `trim_start_matches` / `trim_end_matches`, not a regex. Generated for wasm. |
| `umt_escape_regexp` | Escapes `$ ( ) * + . ? [ \ ] ^ { | }`. Hyphen and `/` are not escaped. Char scan, not a regex. Wasm JS name is `escapeRegexp` (lowercase `p`). |

```rust
use umt_rust::color::umt_hexa_to_rgba;
use umt_rust::tool::umt_escape_regexp;
use umt_rust::url::{umt_is_absolute_url, umt_join_path};

let red = umt_hexa_to_rgba("#FF0000").unwrap();
assert_eq!((red.r, red.g, red.b, red.a), (255.0, 0.0, 0.0, 1.0));
assert!(umt_hexa_to_rgba("FF0000").is_err());
assert!(umt_is_absolute_url("https://example.com"));
assert!(!umt_is_absolute_url("//example.com"));
assert_eq!(
    umt_join_path(&["https://example.com/", "/api/", "/users"]),
    "https://example.com/api/users"
);
assert_eq!(umt_join_path(&["a", "", "b"]), "a/b");
assert_eq!(umt_escape_regexp("a.b"), "a\\.b");
assert_eq!(umt_escape_regexp("foo-bar"), "foo-bar");
```

## Pipe

`umt_pipe(value)` returns a fluent `Pipe<T>` (`map` / `when` / `tap` / `filter_strict` / `filter_with_default` / `filter_result` / `end`). Extra function arguments are **not** accepted. TypeScript 5.3.0 `pipe(value, fn, ...)` is data-first and `umt/Pipe` operators (`filter`, `transform`, `fold`, …) are TypeScript-only. Go `Pipe` is data-first with `any` and returns the value even with no functions. Wasm skips `umt_pipe` (generic type parameters). `filter_strict` panics with `"Value did not match filter predicate"` (TypeScript throws `Error`; Python raises `ValueError`).

```rust
use umt_rust::tool::umt_pipe;

assert_eq!(umt_pipe(1).map(|x| x + 1).end(), 2);
```

## parseEmail and calculator

`umt_parse_email(email, options)` returns `{ valid, parts }`. `None` options default to `ParseEmailLevel::Basic`. Each level uses its own regex (`Rfc822` and `Rfc5322` included). Inputs longer than **320** UTF-16 code units are rejected, matching TypeScript / Python. Wasm skips this function (custom `ParseEmailOptions`).

```rust
use umt_rust::validate::{umt_parse_email, ParseEmailLevel, ParseEmailOptions};

let ok = umt_parse_email("user@example.com", None);
assert!(ok.valid);
assert_eq!(ok.parts.unwrap().local, "user");

let rfc5321 = ParseEmailOptions {
    level: ParseEmailLevel::Rfc5321,
};
assert!(!umt_parse_email("user@localhost", Some(rfc5321)).valid);
```

`umt_calculator(expression, exchange)` strips whitespace, solves `=` equations (`"x=5"` → `"5"`), or evaluates `+ - * / ^`. Incomplete input is returned as-is. `^` reduces the last pair first. Wasm skips it (`HashMap` rates). `umt_math_converter` is generated for wasm.

`umt_to_base_n(value, radix)` has **no default radix** (TypeScript / Python default to 2). Hex digits are lowercase. Invalid radix (`< 2` or `> 36`) returns the string `"Invalid radix"` (not `Err`). Helpers: `umt_to_binary` / `umt_to_hex`. Wasm generates all three.

`umt_rad_to_deg` / `umt_deg_to_rad` use native `f64` multiply (`x * (180.0 / PI)`), not the decimal-length `umt_division` / `umt_multiplication` helpers TypeScript / Python use. They do not wrap angles. Wasm generates both.

`umt_addition` / `umt_subtract` / `umt_multiplication` take `&[f64]`. Empty addition is `0.0`; empty multiplication is `1.0`; empty subtract is `0.0` (TypeScript `subtract()` throws). `umt_division(x, y)` is binary with no remainder flag. Remainder is `umt_division_with_remainder` → `Option<DivisionResult>` (wasm-skipped). Go `Division` is variadic. Wasm generates `addition` / `subtract` / `multiplication` / `division`.

`umt_gcd` / `umt_lcm` are **binary `i32`**. TypeScript / Python `gcd` / `lcm` are variadic and scale decimals. `umt_gcd_multiple` / `umt_lcm_multiple` fold a slice and **panic** on fewer than 2 values. `umt_gcd_many` returns `0` for an empty slice. `umt_gcd_multiple(&[0, 6, 4])` is `2`, matching TypeScript `gcd(0, 6, 4)`. Python `gcd(0, 6, 4)` is `6.0`. Any `0` makes `umt_lcm` return `0`. Wasm generates these integer helpers.

`umt_factorial` is `i32`. `0` and negatives → `1`. `13!` (`6_227_020_800`) does not fit in `i32` (TypeScript / Python / 64-bit Go do). Wasm follows this `i32`.

`umt_ncr` / `umt_npr` are `i32` and return **`0`** for invalid arguments (`n < r`, negatives) and for results that do not fit in `i32`. TypeScript / Python return `NaN` / `nan`; Go `NCr` / `NPr` return `-1`. `umt_ncr(0, 0)` is `1`. Wasm generates both.

`umt_is_prime(n: f64)` is false for non-integers, NaN, infinities, and `n < 2`. `umt_is_prime_number` is `i64`. Wasm generates both.

`umt_factorize(n: i32)` is a flat prime-factor list (`umt_factorize(12)` is `[2, 2, 3]`). `0` / `1` / `-1` → empty. Other negatives use the absolute value. Wasm generates it. Go `PrimeFactorization` is this list. Go `Factorize` returns **all divisors**.

`umt_prime_factorization(x: i64)` returns `PrimeFactor { number, count }` (`12` → `{2, 2}` then `{3, 1}`). Empty for `n ≤ 1` including negatives (`umt_prime_factorization(-12)` is empty). Wasm skips it (`Vec<PrimeFactor>`). Go has no count-object form.

```rust
use umt_rust::math::calculator::umt_calculator;
use umt_rust::math::{
    umt_addition, umt_deg_to_rad, umt_division, umt_factorial, umt_factorize, umt_gcd,
    umt_is_prime, umt_lcm, umt_math_converter, umt_multiplication, umt_ncr,
    umt_prime_factorization, umt_rad_to_deg, umt_subtract, umt_to_base_n,
};

assert!((umt_addition(&[0.1, 0.2]) - 0.3).abs() < 1e-10);
assert_eq!(umt_addition(&[]), 0.0);
assert!((umt_subtract(&[0.3, 0.1]) - 0.2).abs() < 1e-10);
assert_eq!(umt_subtract(&[]), 0.0);
assert!((umt_multiplication(&[0.1, 0.2, 0.3]) - 0.006).abs() < 1e-10);
assert!((umt_division(0.1, 0.2) - 0.5).abs() < 1e-10);
assert_eq!(umt_calculator("1+2", None), "3");
assert_eq!(umt_calculator("2^2^2", None), "16");
assert_eq!(
    umt_math_converter("1250*1250"),
    "1500*1000+400*100+200*100+50*50"
);
assert_eq!(umt_to_base_n(10, 2), "1010");
assert_eq!(umt_to_base_n(255, 16), "ff");
assert_eq!(umt_to_base_n(10, 1), "Invalid radix");
assert!((umt_rad_to_deg(std::f64::consts::PI) - 180.0).abs() < 1e-10);
assert_eq!(umt_deg_to_rad(180.0), std::f64::consts::PI);
assert_eq!(umt_gcd(12, 18), 6);
assert_eq!(umt_lcm(2, 3), 6);
assert_eq!(umt_factorial(5), 120);
assert_eq!(umt_ncr(5, 2), 10);
assert_eq!(umt_ncr(2, 5), 0);
assert!(umt_is_prime(97.0));
assert_eq!(umt_factorize(12), vec![2, 2, 3]);
assert_eq!(umt_factorize(-12), vec![2, 2, 3]);
assert!(umt_prime_factorization(-12).is_empty());
```

## UA helpers

Coarse User-Agent labels in `src/ua/`. Matching is case-insensitive (the extractors lowercase first). `umt_parse_user_agent` also lowercases, then calls the three extractors. Return types are enums (`Browser`, `Device`, `Os`); `as_str()` is the TypeScript lowercase label. Wasm skips all four (`Browser` / `Device` / `Os` / `UserAgentInfo`).

| Function | Notes |
| --- | --- |
| `umt_extract_browser_from_user_agent` | Order: Edge (`edg` / `edge`) → IE → Firefox → Opera (`opr/`, **`Browser::Other`**) → Chrome (`chrome` / `crios`) → Safari → `Other`. |
| `umt_extract_os_from_user_agent` | iPhone / iPad / iPod → `Os::Ios` (before `mac os x`). Android before `linux`. |
| `umt_extract_device_from_user_agent` | Bots first. Android with `mobile` → `Device::Mobile`; Android without `mobile` → `Device::Tablet`. iPad is `Tablet`. |
| `umt_parse_user_agent` | `UserAgentInfo { os, browser, device }`. Googlebot is `{ Other, Other, Bot }`. |

```rust
use umt_rust::ua::{
    umt_extract_browser_from_user_agent, umt_extract_device_from_user_agent,
    umt_parse_user_agent, Browser, Device, Os,
};

let info = umt_parse_user_agent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/89.0 Safari/537.36",
);
assert_eq!(info.os, Os::Windows);
assert_eq!(info.browser, Browser::Chrome);
assert_eq!(info.device, Device::Desktop);
assert_eq!(
    umt_extract_browser_from_user_agent("Mozilla/5.0 Chrome/89.0"),
    Browser::Chrome
);
assert_eq!(
    umt_extract_device_from_user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"),
    Device::Desktop
);
```

## IP helpers

IPv4 utilities in `src/ip/`. Names are **not** `umt_`-prefixed (`umt_rust::ip::cidr_to_long`, not `umt_cidr_to_long`). Most return `Result<_, String>`; `long_to_ip` returns `String`, and `get_ip_class` returns `""` for invalid input (matching TypeScript).

| Function | Notes |
| --- | --- |
| `ip_to_long` / `long_to_ip` | Pack or unpack four octets. Invalid dotted-decimal returns `Err`. Leading zeros (`"192.168.01.1"`) are rejected, same as Python. `long_to_ip` always returns `String`. |
| `cidr_to_long` / `cidr_to_subnet_mask` | Prefix `0`–`32`. `cidr > 32` is `Err`. CIDR `0` is `0`. |
| `subnet_mask_to_cidr` | Requires contiguous `1` bits then `0` bits (same as Python). TypeScript only counts set bits. |
| `is_in_range` | `(ip & mask) == (network & mask)`. |
| `is_private_ip` | RFC 1918 only: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`. Loopback and link-local are not private. The three `(network, mask)` pairs are a `LazyLock` static. Invalid input is `Err`. |
| `get_ip_class` | Classful first-octet lookup. `0.0.0.0` and malformed input return `""`. |
| `get_network_address` | Returns `u32`, not a dotted string. |
| `ip_to_binary_string` | 32-character `0`/`1` string. |
| `is_valid_ip` | `true` exactly when `ip_to_long` accepts the input (no leading zeros). TypeScript `isValidIp` also rejects leading zeros, but TypeScript `ipToLong` accepts them. |
| `parse_cidr` | `"network/prefix"` → `ParsedCidr` with host bits cleared. Invalid address or prefix is `Err`. TypeScript `parseCidr` does not validate. |

```rust
use umt_rust::ip::{
    cidr_to_subnet_mask, get_network_address, ip_to_long, is_in_range, is_private_ip,
    is_valid_ip, long_to_ip, parse_cidr,
};

assert_eq!(ip_to_long("192.168.1.1").unwrap(), 3232235777);
assert_eq!(long_to_ip(3232235777), "192.168.1.1");
assert_eq!(cidr_to_subnet_mask(24).unwrap(), "255.255.255.0");
assert!(is_in_range("192.168.1.2", "192.168.1.0", 24).unwrap());
assert!(is_private_ip("10.0.0.1").unwrap());
assert!(!is_private_ip("127.0.0.1").unwrap());
assert!(is_valid_ip("192.168.1.1"));
assert!(!is_valid_ip("192.168.01.1"));
assert_eq!(
    parse_cidr("192.168.1.130/25").unwrap().network_address,
    "192.168.1.128"
);
assert_eq!(
    get_network_address("192.168.1.1", "255.255.255.0").unwrap(),
    3232235776
);
```

Wasm codegen only wraps `pub fn umt_*`, so none of these IP helpers appear in `umt-plugin-wasm` (they are absent from both the generated and skipped lists in `package/umt_wasm/doc/generated.md`).
