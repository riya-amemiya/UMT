# UMT Python Package

UMT Python Package is a Python port of the TypeScript [`umt`](https://github.com/riya-amemiya/UMT/tree/main/package/main) utility library. `package/main` is the source of truth; this package mirrors those modules (`array`, `date`, `math`, `string`, `validate`, …) with `snake_case` names.

## Install

```bash
pip install umt-python

# or using uv
uv add umt-python

# or using poetry
poetry add umt-python
```

## Quick Start

```python
from umt_python import (
    add_business_days,
    format_string,
    is_between,
    random_string,
    to_base64,
)

random_string(10)  # e.g. "aBcD3fGh1j"
format_string("Hello, {0}! Today is {1}.", "World", "Monday")
to_base64("Hello World")  # "SGVsbG8gV29ybGQ="

from datetime import datetime

is_between(datetime(2025, 4, 15), datetime(2025, 4, 10), datetime(2025, 4, 20))
add_business_days(datetime(2025, 4, 18, 9, 30), 1)  # 2025-04-21 09:30
```

Import the published package as `umt_python`. Unit tests in this repo import from `src` (for example `from src.date import is_between`).

## Modules

Public names are re-exported from `src/__init__.py`. Grouped the same way as TypeScript:

| Module | Examples |
| --- | --- |
| `advance` | `range_advance` |
| `array` | `chunk`, `unique`, `count_by`, `partition`, `sliding`, `unzip`, `sort_by`, `min_by`, `max_by`, `take_while`, `drop_while` |
| `async_util` | `sleep`, `parallel`, `timeout`, `debounce_async`, `memoize_async`, `map_series` |
| `color` | `hexa_to_rgba`, `rgba_to_hsla`, `get_luminance`, `get_contrast_ratio` (see below) |
| `consts` | `ONE_DAY_MS`, `HttpStatus` |
| `crypto` | `encode_base32`, `decode_base32`, `decode_base58`, `encode_hex`, `decode_hex` (see below) |
| `data_structure` | `LRUCache`, `TTLCache`, `PriorityQueue`, `Deque` |
| `date` | `is_between`, `is_same`, `add_business_days`, `date_format`, `parse_date`, `from_unix` (see below) |
| `error` | `safe_execute`, `safe_execute_async`, `match_result`, `unwrap_or`, `map_error` |
| `function` | `debounce`, `memoize`, `throttle` |
| `ip` | `ip_to_long`, `cidr_to_long`, `is_in_range`, `is_private_ip`, `is_valid_ip`, `parse_cidr` (see below) |
| `iterator` | `lazy_map`, `lazy_filter`, `lazy_take`, `lazy_chunk`, `lazy_zip` |
| `map` | `group_by_to_map`, `zip_to_map` |
| `math` | `addition`, `subtraction`, `multiplication`, `division`, `gcd`, `lcm`, `factorial`, `n_cr`, `n_pr`, `sum_precise`, `calculator`, `math_converter`, `to_base_n`, `deg_to_rad`, `rad_to_deg`, `variance`, `standard_deviation`, `quantile`, `lerp`, `inverse_lerp`, `map_range`, `is_prime`, `factorize`, `prime_factorization` (see below) |
| `number` | `format_bytes`, `format_number`, `to_ordinal`, `to_percentage` |
| `object` | `object_get`, `object_update`, `object_unset`, `object_omit_deep`, `deep_clone`, `flatten_object` |
| `predicate` | `every`, `some`, `is_nullish` |
| `random` | `random_choice`, `seeded_random` |
| `simple` | `birthday_simple`, `now_simple` |
| `string` | `format_string`, `slugify`, `strip_ansi`, `strip_tags`, `words`, `normalize_whitespace`, `unescape_html`, `escape_html`, `camel_case`, `kebab_case`, `sanitize_string`, `delete_spaces`, `count_occurrences`, `levenshtein_distance`, `damerau_levenshtein_distance`, `mask`, `split_by_length`, `to_full_width`, `to_half_width`, `to_base64`, `from_base64`, `encode_base64_url`, `decode_base64_url` (see below) |
| `time` | `convert_time`, `format_duration` |
| `tool` | `pipe` (fluent `Pipe` only; see below), `unwrap`, `parse_json`, `escape_regexp` (see below) |
| `ua` | `parse_user_agent`, `extract_browser_from_user_agent`, `extract_device_from_user_agent`, `extract_os_from_user_agent` (see below) |
| `unit` | `to_celsius`, `to_kelvin` |
| `url` | `build_url`, `parse_query_string`, `stringify_query`, `is_absolute_url`, `join_path` (see below) |
| `validate` | `is_number`, `array_of`, `parse_email` (see below) |

Not every TypeScript helper is ported yet. `date_format` is the port of TypeScript `format` / Rust `umt_format` / Go `FormatDate` (see Date helpers). `is_same`, `count_by`, `partition`, `sliding`, `map_series`, and `safe_execute_async` are ported. TypeScript `umt/Pipe` operators and data-first `pipe(value, fn, ...)` are not.

## Date helpers

Local-time calendar helpers aligned with TypeScript `package/main/src/Date`. Week boundaries are Sunday-start (JavaScript `Date#getDay()` 0, not Python `weekday()` Monday=0). There are no UTC variants.

| Function | Type | Description | Example |
| --- | --- | --- | --- |
| `is_between` | `(date, start, end, unit=None, inclusivity="()") -> bool` | Range check. Default inclusivity is exclusive on both ends. Ranges are **not** swapped. Omit `unit` for exact timestamps; with a unit, all three dates are truncated with `start_of` first. | `is_between(datetime(2025, 4, 15), datetime(2025, 4, 10), datetime(2025, 4, 20))  # True` / `is_between(datetime(2025, 4, 10), datetime(2025, 4, 10), datetime(2025, 4, 20))  # False` / `is_between(datetime(2025, 4, 10), datetime(2025, 4, 10), datetime(2025, 4, 20), None, "[]")  # True` |
| `add_business_days` | `(date, amount, holidays=None) -> datetime` | Adds `amount` business days (`is_business_day`). Start date is not counted: Friday + 1 is Monday, Saturday + 1 is Monday. `0` returns a clone and does not snap to a business day. Preserves the time of day. Listed holidays skip weekdays only: weekend holidays, the start date, dates outside the open-closed range, and duplicate calendar days do not extra-count. | `add_business_days(datetime(2025, 4, 18, 9, 30), 1)  # datetime(2025, 4, 21, 9, 30)` / `add_business_days(datetime(2025, 4, 21), 1, [datetime(2025, 4, 22)])  # datetime(2025, 4, 23)` |
| `sub_business_days` | `(date, amount, holidays=None) -> datetime` | `add_business_days(date, -amount, holidays)` | `sub_business_days(datetime(2025, 4, 21, 9, 30), 1)  # datetime(2025, 4, 18, 9, 30)` |
| `is_business_day` | `(date, holidays=None) -> bool` | Weekday (Mon–Fri) and not in `holidays`. Holidays compared with `is_same_day` (calendar day; time of day ignored). Saturday and Sunday are never business days. | `is_business_day(datetime(2025, 4, 21))  # True` / `is_business_day(datetime(2025, 4, 19))  # False` |
| `business_days_between` | `(start, end, holidays=None) -> int` | Business days from `start` (excluded) to `end` (included), compared by calendar day; time of day is ignored. Negative when `end` is before `start`. Inverse of `add_business_days` when `end` is a business day. Weekend holidays and duplicate calendar days are ignored; a holiday on `start` is excluded, a holiday on `end` is subtracted. Same calendar day → `0`. | `business_days_between(datetime(2025, 4, 18), datetime(2025, 4, 21))  # 1` / `business_days_between(datetime(2025, 4, 21), datetime(2025, 4, 25), [datetime(2025, 4, 23)])  # 3` / `business_days_between(datetime(2025, 4, 21, 9), datetime(2025, 4, 21, 18))  # 0` |
| `is_same` | `(left, right, unit=None) -> bool` | Same truncation rules as `is_after`. Omit `unit` for exact timestamps. | `is_same(datetime(2025, 4, 15, 1), datetime(2025, 4, 15, 23), "day")  # True` |
| `is_after` / `is_before` | `(date, compare, unit=None) -> bool` | Strict comparison. Omit `unit` for exact timestamps; with a unit, both dates are truncated with `start_of` first. | `is_after(datetime(2025, 4, 16), datetime(2025, 4, 15))  # True` / `is_before(datetime(2025, 4, 15, 1), datetime(2025, 4, 15, 23), "day")  # False` |
| `days_in_month` | `(date) -> int` | Days in the month of `date` (28–31) | `days_in_month(datetime(2024, 2, 1))  # 29` |
| `date_format` | `(date, format_string="YYYY-MM-DDTHH:mm:ssZ") -> str` | Token formatter matching TypeScript `format` for the documented tokens and `[text]` escapes. Requires a `datetime` (`TypeError` otherwise). `YYYY` pads with `zfill(4)` (`"0005"` for year 5). `YY` is the last two characters of `str(year)` and is **not** padded (`"5"` for year 5; TypeScript is `"05"`). `d` is Sunday-start. A naive datetime's `Z` / `ZZ` use the process local offset (`astimezone()`). Leftover runs are **not** split like TypeScript: `"YYY"` stays `"YYY"` and `"dd"` stays `"dd"` (TypeScript / Rust / Go write `"25Y"` / `"55"`). `datetime` has no year 0 or negative years. | `date_format(datetime(2025, 4, 4), "YYYY-MM-DD")  # "2025-04-04"` / `date_format(datetime(2025, 4, 4), "YYY")  # "YYY"` |
| `parse_date` | `(string, format_string) -> datetime \| None` | Inverse of `date_format` with the same tokens and `[text]` escapes. `YY` is 2000–2099. Missing fields default to 1970-01-01 00:00:00. `Z` / `ZZ` give an aware datetime in that offset; otherwise naive local. Returns `None` on mismatch, out-of-range fields, a disagreeing `d`, or year 0. | `parse_date("2025-04-04", "YYYY-MM-DD")  # datetime(2025, 4, 4, 0, 0)` / `parse_date("2025-13-01", "YYYY-MM-DD")  # None` |
| `get_quarter` | `(date) -> int` | Local month → 1–4 (Jan–Mar = 1) | `get_quarter(datetime(2025, 4, 15))  # 2` |
| `week_of_year` | `(date) -> int` | Sunday-start week index. Week 1 contains January 1 of that year. Not ISO-8601. | `week_of_year(datetime(2025, 1, 1))  # 1` / `week_of_year(datetime(2025, 1, 5))  # 2` |
| `from_unix` | `(value, unit="s") -> datetime` | Epoch to naive local datetime whose timestamp matches JavaScript `Date.getTime()` | `from_unix(0).timestamp()  # 0.0` |
| `to_unix` | `(date, unit="s") -> float` | Default seconds, floored | `to_unix(datetime(1970, 1, 1, tzinfo=timezone.utc))  # 0.0` |
| `start_of` / `end_of` | `(date, unit) -> datetime` | Boundary truncation. `unit` is `second` \| `minute` \| `hour` \| `day` \| `week` \| `month` \| `quarter` \| `year` | `start_of(datetime(2025, 4, 15, 10, 30), "day")  # datetime(2025, 4, 15, 0, 0)` |

`DateInclusivity` is `"()"` \| `"[]"` \| `"[)"` \| `"(]"`. `UnixTimeUnit` is `"s"` \| `"ms"`.

## String helpers

Unicode-aware helpers aligned with TypeScript `package/main/src/String`.

| Function | Type | Description | Example |
| --- | --- | --- | --- |
| `strip_ansi` | `(string_: str) -> str` | Removes CSI (colors, cursor, including C1 `U+009B`) and OSC sequences. Incomplete CSI is left unchanged. Unlike `sanitize_string`, other non-printables stay. | `strip_ansi("\x1b[31mred\x1b[0m")  # "red"` |
| `strip_tags` | `(string_: str) -> str` | Deletes HTML/XML tags, repeating until stable so `"<sc<script>ript>"` becomes `""`. Self-closing tags leave no separator. | `strip_tags("<p>Hello <b>World</b></p>")  # "Hello World"` |
| `words` | `(string_: str, pattern: re.Pattern[str] \| None = None) -> list[str]` | Default: camelCase / acronym split, then non-letter/number separators. Pass a compiled pattern to return `findall` matches (`[]` if none). | `words("XMLHttpRequest")  # ["XML", "Http", "Request"]` |
| `normalize_whitespace` | `(string_: str) -> str` | Collapses Unicode `\s+` to a single space and trims. Unlike `delete_spaces`, words stay separated. | `normalize_whitespace("hello   world")  # "hello world"` |
| `delete_spaces` | `(string_: str) -> str` | Removes every Unicode `\s` character (spaces, tabs, newlines, em space, ideographic space). | `delete_spaces("Hello World")  # "HelloWorld"` / `delete_spaces("  tab\t space ")  # "tabspace"` |
| `sanitize_string` | `(string_: str) -> str` | Keeps printable ASCII (space to tilde) plus TAB / LF / CR. Drops NULL, other C0, DEL, ANSI ESC, and **all non-ASCII** (CJK, emoji, `"é"`). Unlike `strip_ansi`, CSI leftovers remain. | `sanitize_string("\x1b[31mred\x1b[0m")  # "[31mred[0m"` / `sanitize_string("héllo")  # "hllo"` / `sanitize_string("日本語")  # ""` |
| `count_occurrences` | `(string_: str, search: str) -> int` | Non-overlapping substring count. `"aaaa"` / `"aa"` is `2`, not `3`. Empty `search` → `0` (native `str.count("")` is length+1). | `count_occurrences("ababab", "ab")  # 3` / `count_occurrences("aaaa", "aa")  # 2` / `count_occurrences("hello", "")  # 0` |
| `levenshtein_distance` | `(string1: str, string2: str) -> int` | Insert / delete / substitute, each cost 1. Identical → `0`. Empty vs `s` → `len(s)`. Case-sensitive. Adjacent transposition is **two** edits (`"ab"` / `"ba"` is `2`). Compares **Unicode code points** (TypeScript `levenshteinDistance` compares UTF-16 code units). | `levenshtein_distance("kitten", "sitting")  # 3` / `levenshtein_distance("ab", "ba")  # 2` |
| `damerau_levenshtein_distance` | `(string1: str, string2: str) -> int` | Restricted optimal string alignment: an **adjacent** transposition is 1 (`"ca"` / `"ac"` is `1`). A substring is not edited twice (`"ca"` / `"abc"` is `3`). Code points, so `"😀x"` / `"x😀"` is `1` (TypeScript UTF-16 distance is `2`). Go has no Damerau helper. | `damerau_levenshtein_distance("ca", "ac")  # 1` / `damerau_levenshtein_distance("ab", "ba")  # 1` |
| `unescape_html` | `(string_: str) -> str` | Named entities plus decimal / hex numeric references. `&#X41;` (uppercase `X`) is left unchanged. Decodes via `chr()` — it does **not** apply TypeScript's extra rejection of NULL / C0 / DEL / C1 / surrogates. | `unescape_html("Tom &amp; Jerry")  # "Tom & Jerry"` / `unescape_html("&#65;")  # "A"` |
| `escape_html` | `(string_: str) -> str` | Encodes `& < > " '`. Does **not** encode backtick or `/`. TypeScript `escapeHtml` also maps backtick → `&#x60;` and `/` → `&#x2F;`. Cached `re.compile(r"[&<>\"']")`. | `escape_html("<script></script>")  # "&lt;script&gt;&lt;/script&gt;"` / `escape_html("Tom & Jerry")  # "Tom &amp; Jerry"` |
| `to_full_width` | `(string_: str) -> str` | ASCII digits and letters only (`0-9A-Za-z`), each code point `+ 0xFEE0`. Punctuation and space stay. `str.maketrans` / `translate`, not regex. | `to_full_width("Abc123")  # "Ａｂｃ１２３"` / `to_full_width("a-b!")  # "ａ-ｂ!"` |
| `to_half_width` | `(string_: str) -> str` | **Broader than TypeScript / Rust / Go**: `U+FF01`–`U+FF5E` (full-width `!` through `~`, including digits and letters) plus ideographic space `U+3000` → `" "`. Those ports convert only `０-９Ａ-Ｚａ-ｚ`. `str.maketrans` / `translate`, not regex. | `to_half_width("ＡＢＣ１２３")  # "ABC123"` / `to_half_width("！　")  # "! "` |
| `camel_case` | `(string_: str) -> str` | Replaces non-alphanumeric runs, then lowercases only the first character. Does not split acronyms. | `camel_case("hello-world")  # "helloWorld"` / `camel_case("HELLO")  # "hELLO"` |
| `kebab_case` | `(string_: str) -> str` | Inserts dashes on case boundaries and replaces separators. Splits acronyms. | `kebab_case("XMLHttpRequest")  # "xml-http-request"` |
| `slugify` | `(string_: str) -> str` | NFD, strip combining marks, lowercase, hyphenate. ASCII letters and digits only, so CJK is dropped: `"Japanese: こんにちは"` → `"japanese"`. TypeScript / Rust / wasm match. Go also drops CJK but decomposes only a fixed Latin-1 table. | `slugify("Hello World!")  # "hello-world"` / `slugify("Café")  # "cafe"` |
| `to_base64` | `(char: str) -> str` | UTF-8 → standard Base64 (`A-Za-z0-9+/`, `=` padding). Empty → `""`. Not URL-safe. | `to_base64("Hello World")  # "SGVsbG8gV29ybGQ="` / `to_base64("")  # ""` |
| `from_base64` | `(base64_string: str) -> str` | Standard Base64 → UTF-8. Empty → `""`. **Requires padding.** Invalid Base64, missing padding, and invalid UTF-8 raise `ValueError("Invalid Base64 string")`. TypeScript `fromBase64` accepts missing padding (`"SGVsbG8gV29ybGQ"`) and maps invalid UTF-8 to U+FFFD. | `from_base64("SGVsbG8gV29ybGQ=")  # "Hello World"` |
| `encode_base64_url` | `(char: str) -> str` | UTF-8 → URL-safe Base64 (RFC 4648 section 5, `-` and `_`). No `=` padding. Empty → `""`. | `encode_base64_url("Hello World")  # "SGVsbG8gV29ybGQ"` / `encode_base64_url("???>")  # "Pz8_Pg"` |
| `decode_base64_url` | `(base64_url_string: str) -> str` | URL-safe Base64 → UTF-8. Padding optional (missing `=` is added up to a multiple of 4 first). `+`, `/`, whitespace, a length of `4n + 1`, and invalid UTF-8 raise `ValueError("Invalid Base64 string")`. TypeScript `decodeBase64Url` does not validate and maps invalid UTF-8 to U+FFFD. | `decode_base64_url("SGVsbG8gV29ybGQ")  # "Hello World"` / `decode_base64_url("Zg==")  # "f"` |
| `mask` | `(string_, start=1, end=1, char="*") -> str` | Keeps `start` leading and `end` trailing **code points** and fills the middle with `char`. `start + end >= length` returns the input. `start=0` hides the first character (`"*****t"`). Combining marks count separately. `char` is repeated as a string. Go `Mask` treats `Start` / `End` `0` as the default `1`. | `mask("secret")  # "s****t"` / `mask("1234567890", start=2, end=4)  # "12****7890"` |
| `split_by_length` | `(string_, length) -> list[str]` | Chunks of `length` **code points**. Remainder stays in the last chunk. Empty → `[]`. Length `0` raises `ValueError` (`range()` step). A negative length returns `[]`. TypeScript `splitByLength` treats a length below `1` as `1`. Rust / wasm return `[]` on `0`. Go panics on a negative length and does not return on `0`. | `split_by_length("abcdefg", 3)  # ["abc", "def", "g"]` / `split_by_length("😀😁😂😃", 2)  # ["😀😁", "😂😃"]` |

## IP helpers

IPv4 dotted-decimal only, aligned with TypeScript `package/main/src/IP`. Unlike TypeScript, these functions validate input and raise `ValueError` (or `TypeError` from `get_network_address`) on malformed values.

| Function | Type | Description | Example |
| --- | --- | --- | --- |
| `ip_to_long` / `long_to_ip` | `(ip: str) -> int` / `(long: int \| float) -> str` | Pack or unpack four octets. Rejects leading zeros (`"192.168.01.1"`). | `ip_to_long("192.168.1.1")  # 3232235777` / `long_to_ip(3232235777)  # "192.168.1.1"` |
| `cidr_to_long` / `cidr_to_subnet_mask` | `(cidr: int) -> int` / `(cidr: int) -> str` | Prefix `0`–`32`. Outside that range raises `ValueError`. | `cidr_to_long(24)  # 4294967040` / `cidr_to_subnet_mask(24)  # "255.255.255.0"` |
| `subnet_mask_to_cidr` | `(subnet_mask: str) -> int` | Requires contiguous `1` bits then `0` bits. `"255.0.255.0"` raises. TypeScript `subnetMaskToCidr` only counts bits. | `subnet_mask_to_cidr("255.255.255.0")  # 24` |
| `is_in_range` | `(remote_ip, network_ip, cidr) -> bool` | `(ip & mask) == (network & mask)`. CIDR `0` matches every IPv4 address. | `is_in_range("192.168.1.2", "192.168.1.0", 24)  # True` |
| `is_private_ip` | `(ip: str) -> bool` | RFC 1918 only: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`. Loopback and link-local are not private. The three `(network, mask)` pairs are computed once at module load (TypeScript / Rust / Go do the same). Invalid input raises `ValueError`. | `is_private_ip("10.0.0.1")  # True` / `is_private_ip("127.0.0.1")  # False` |
| `get_ip_class` | `(ip: str) -> str` | Classful first-octet lookup (`A`–`E`). `0.0.0.0` and malformed input return `""`. | `get_ip_class("10.0.0.1")  # "A"` |
| `get_network_address` | `(ip: str, subnet_mask: str) -> int` | Returns an unsigned 32-bit **int**, not a dotted string. | `get_network_address("192.168.1.1", "255.255.255.0")  # 3232235776` |
| `ip_to_binary_string` | `(ip: str) -> str` | 32-character `0`/`1` string, eight bits per octet. | `ip_to_binary_string("192.168.0.1")  # "11000000101010000000000000000001"` |
| `is_valid_ip` | `(ip: str) -> bool` | `True` exactly when `ip_to_long` accepts the input: four ASCII decimal octets `0`–`255`, no leading zeros, no whitespace. | `is_valid_ip("192.168.1.1")  # True` / `is_valid_ip("192.168.01.1")  # False` |
| `parse_cidr` | `(cidr: str) -> ParsedCidr` | TypedDict `{network_address, prefix_length}`. Host bits are cleared. Prefix is `0`–`32` without leading zeros. Invalid address or prefix raises `ValueError`. TypeScript `parseCidr` does not validate. | `parse_cidr("192.168.1.130/25")  # {'network_address': '192.168.1.128', 'prefix_length': 25}` |

## Color and URL helpers

| Function | Type | Description | Example |
| --- | --- | --- | --- |
| `hexa_to_rgba` | `(hex_code: str) -> dict[str, float]` | `#` plus 3, 6, or 8 hex digits → `{r, g, b, a}`. `a` is `0`–`1` rounded to 2 decimals. Invalid input raises `ValueError`. TypeScript `hexaToRgba` does not validate. | `hexa_to_rgba("#FF0000")  # {'r': 255, 'g': 0, 'b': 0, 'a': 1.0}` / `hexa_to_rgba("#fff")  # {'r': 255, 'g': 255, 'b': 255, 'a': 1.0}` |
| `get_luminance` | `(r, g, b, a=1.0) -> float` | WCAG 2.1 relative luminance (`0.03928` threshold), `0`–`1`. Alpha is range-checked but ignored. Out-of-range values raise `ValueError("Invalid rgba value")`. | `get_luminance(255, 0, 0)  # 0.2126` |
| `get_contrast_ratio` | `(color1: Mapping[str, int \| float], color2: Mapping[str, int \| float]) -> float` | WCAG 2.1 contrast ratio `1`–`21` between two `{r, g, b, a?}` mappings (for example `hexa_to_rgba` output). Argument order does not matter. | `get_contrast_ratio({"r": 0, "g": 0, "b": 0}, {"r": 255, "g": 255, "b": 255})  # 21.0` |
| `parse_query_string` | `(query: str) -> dict[str, str]` | Raw query or a URL. A string is treated as a URL only when it contains `://`. `mailto:a@b.c?subject=Hi` stays a raw query (`{"mailto:a@b.c?subject": "Hi"}`). TypeScript 6.0.0 reads that `mailto:` URL and returns `{"subject": "Hi"}`. A later `://` still switches this port into URL mode (`mailto:a@b.c?body=https://x.y` → `{"body": "https://x.y"}`). Duplicate keys keep the last value. | `parse_query_string("https://example.com?a=1")  # {"a": "1"}` / `parse_query_string("mailto:a@b.c?subject=Hi")  # {"mailto:a@b.c?subject": "Hi"}` |
| `stringify_query` | `(params: dict[str, str]) -> str` | Inverse of `parse_query_string`. Same `application/x-www-form-urlencoded` encoding as `build_url`. No leading `?`. Empty → `""`. | `stringify_query({"q": "hello world", "tag": "a&b"})  # "q=hello+world&tag=a%26b"` |
| `is_absolute_url` | `(url: str) -> bool` | RFC 3986 scheme check (letter, then letters / digits / `+` / `.` / `-`, then `:`). Protocol-relative URLs are not absolute. | `is_absolute_url("https://example.com")  # True` / `is_absolute_url("//example.com")  # False` |
| `join_path` | `(*segments: str) -> str` | Slash-normalizing string join, not `os.path.join`. Keeps the first segment's leading `/` and the last segment's trailing `/`. Empty pieces are dropped. No `.` / `..` resolution. No segments → `""`. A single `"///"` stays `"///"`. | `join_path("https://example.com/", "/api/", "/users")  # "https://example.com/api/users"` / `join_path("a", "", "b")  # "a/b"` |

`escape_regexp(string)` (in `tool`) prefixes `$ ( ) * + . ? [ \ ] ^ { | }` with a backslash. Hyphen and `/` are not escaped. `calculator` builds its currency-symbol regex with this helper at call time.

```python
from umt_python import escape_regexp, join_path

escape_regexp("a.b")  # "a\\.b"
escape_regexp("foo-bar")  # "foo-bar"
escape_regexp("path/to/file.txt")  # "path/to/file\\.txt"
join_path("https://example.com/", "/api/", "/users")  # "https://example.com/api/users"
```

## Crypto helpers

RFC 4648 Base32 (`A-Z` + `2-7`, `=` padding), aligned with TypeScript `package/main/src/Crypto`. Encoding, not encryption.

| Function | Type | Description | Example |
| --- | --- | --- | --- |
| `encode_base32` | `(input_data: str \| bytes) -> str` | UTF-8 encode a string first. Empty input → `""`. Pads to a multiple of 8 with `=`. | `encode_base32("Hello")  # "JBSWY3DP"` / `encode_base32("f")  # "MY======"` |
| `decode_base32` | `(input_data: str) -> bytes` | Skips `=` anywhere. **Raises `ValueError`** on invalid / lowercase characters (`"1A"`, `"jbswy3dp"`). TypeScript `decodeBase32` maps those to value `0` and does not throw. | `decode_base32("JBSWY3DP")  # b"Hello"` / `decode_base32("JB=SWY3DP")  # b"Hello"` |
| `decode_base32_to_string` | `(input_data: str) -> str` | UTF-8 decode of `decode_base32`. | `decode_base32_to_string("JBSWY3DP")  # "Hello"` |
| `encode_hex` | `(input_data: str \| bytes) -> str` | UTF-8 encode a string first. Lowercase, two digits per byte. Empty input → `""`. | `encode_hex("Hello")  # "48656c6c6f"` |
| `decode_hex` | `(input_data: str) -> bytes` | Accepts upper and lower case. **Raises `ValueError`** on odd length or non-hex characters. TypeScript `decodeHex` does not validate. | `decode_hex("48656c6c6f")  # b"Hello"` |

## parse_email

`parse_email(email, ParseEmailOptions(level=...))` returns `ParseEmailResult(valid, parts)`. `level` is required: `"basic"` \| `"rfc822"` \| `"rfc2822"` \| `"rfc5321"` \| `"rfc5322"`. Inputs longer than **320** UTF-16 code units are rejected before the regex, matching TypeScript / Rust (a non-BMP character counts as two).

```python
from umt_python import ParseEmailOptions, parse_email

parse_email("user@example.com", ParseEmailOptions(level="basic")).valid  # True
parse_email("user@localhost", ParseEmailOptions(level="basic")).valid  # True
parse_email("user@localhost", ParseEmailOptions(level="rfc5321")).valid  # False
```

`rfc822` allows single-label domains and comments. `rfc2822` requires a TLD and rejects `..`. `rfc5321` is the SMTP path (max 256 / local 64, domain literals allowed). `rfc5322` adds comments and quoted strings.

## Math helpers

| Function | Type | Description | Example |
| --- | --- | --- | --- |
| `addition` | `(*numbers: float) -> float` | Decimal-safe sum. Empty → `0.0`. `addition(0.1, 0.2)` is `0.3`. | `addition(0.1, 0.2)  # 0.3` / `addition()  # 0.0` |
| `subtraction` | `(*numbers: float) -> float` | First argument is the minuend. Empty → `0.0` (TypeScript `subtract()` with no arguments throws). | `subtraction(0.3, 0.1)  # 0.2` / `subtraction(1, 0.1, 0.2)  # 0.7` |
| `multiplication` | `(*numbers: float) -> float` | Decimal-safe product. Empty → `1.0`. | `multiplication(0.1, 0.2, 0.3)  # 0.006` / `multiplication()  # 1.0` |
| `division` | `(x: float, y: float, is_floor: bool = True) -> float \| list[float]` | **Binary**, not variadic. Default returns the quotient. `is_floor=False` returns `[quotient, remainder]` of the decimal-stripped integers (remainder values are floats). Divisor `0` → `nan`. Go `Division` is variadic. | `division(0.1, 0.2)  # 0.5` / `division(10, 3, False)  # [3, 1.0]` / `division(1.5, 0.7, False)  # [2, 1.0]` |
| `calculator` | `(expression: str, exchange=None) -> str` | Strips whitespace. `=` solves a single-variable equation (`"x=5"` → `"5"`). Otherwise evaluates `+ - * / ^` and parentheses. Incomplete input is returned as-is. `^` reduces the last pair first (`"2^2^2"` → `"16"`). | `calculator("1+2")  # "3"` / `calculator("$10*2", {"$": 100})  # "2000"` |
| `math_converter` | `(equation: str) -> str` | Rewrites `n*n` or `n^2` as a sum of simpler products. Uses `float` in the rewritten terms, so the string is `"1500.0*1000+…"` rather than TypeScript / Go `"1500*1000+…"`. An expansion that reproduces its own input is returned after the first repetition (`"5*5"` → `"5*5+0*0"`), matching TypeScript and Rust. | `math_converter("1250*1250")  # "1500.0*1000+400.0*100+200.0*100+50*50"` |
| `gcd` | `(x: float, y: float, *z: float) -> float` | GCD of two or more numbers. Decimals are scaled (`gcd(2.5, 1.5)` is `0.5`). `gcd(0, n)` is `abs(n)`; `gcd(0, 0)` is `0.0`. If either of the first two arguments is `0`, later arguments are ignored (`gcd(0, 6, 4)` and `gcd(6, 0, 4)` are `6.0`; `gcd(6, 4, 0)` is `2.0`). TypeScript `gcd(0, 6, 4)` is `2`. Negatives use absolute values. Rust / Go `gcd` are binary integers. | `gcd(12, 18)  # 6.0` / `gcd(2.5, 1.5)  # 0.5` / `gcd(0, 6, 4)  # 6.0` |
| `lcm` | `(x: float, y: float, *z: float) -> float` | LCM of two or more numbers. `0` if any argument is `0`. Decimals are scaled like `gcd` (`lcm(0.5, 1.5)` is `1.5`). Rust / Go `lcm` are binary integers. | `lcm(2, 3, 4)  # 12.0` / `lcm(0.5, 1.5)  # 1.5` |
| `factorial` | `(x: int) -> int` | `x <= 1` (including negatives) → `1`. Otherwise `math.factorial` (exact Python `int`; `factorial(20)` is `2432902008176640000`). Do not pass floats — TypeScript `factorial(2.5)` is `2` via `Math.max(1, x)`. Rust / wasm `umt_factorial` is `i32`. | `factorial(5)  # 120` / `factorial(0)  # 1` / `factorial(-1)  # 1` |
| `n_cr` | `(n: int, r: int) -> float` | Multiplicative formula with `k = min(r, n - r)`, so the result stays finite whenever it fits in a float (`n_cr(1000, 500)` ≈ `2.7e299`). `inf` above the float range, `nan` for invalid arguments (`n < r` or negatives). `n_cr(0, 0)` is `1`. TypeScript matches (`NaN` / `Infinity`). Rust / wasm return `0`; Go `NCr` returns `-1`. | `n_cr(5, 2)  # 10.0` / `n_cr(2, 5)  # nan` |
| `n_pr` | `(n: int \| float, r: int) -> float` | Permutations via `math.perm` when `n` is an int. Invalid → `nan`. Overflow → `inf`. `r == 0` → `1`. Rust / wasm return `0`; Go `NPr` returns `-1`. | `n_pr(5, 2)  # 20.0` / `n_pr(5, 0)  # 1.0` |
| `variance` | `(values, sample: bool = False) -> float` | Population variance by default; `sample=True` divides by `n - 1`. `0` for an empty list, `nan` for a sample of one value. | `variance([1, 2, 3], True)  # 1.0` |
| `standard_deviation` | `(values, sample: bool = False) -> float` | Population (`statistics.pstdev`) by default; `sample=True` is `sqrt(variance(values, True))`. | `standard_deviation([1, 2, 3], True)  # 1.0` |
| `quantile` | `(values, q: float) -> float` | `percentile(values, q * 100)` with `q` in `0`–`1`. Raises `ValueError` outside that range, like `percentile`. | `quantile([1, 2, 3, 4], 0.5)  # 2.5` |
| `lerp` / `inverse_lerp` / `map_range` | `(start, end, t)` / `(start, end, value)` / `(value, in_min, in_max, out_min, out_max)` | Linear interpolation without clamping. `inverse_lerp` returns `0` when `start == end`, so `map_range` returns `out_min` for an empty input range. | `map_range(5, 0, 10, 0, 100)  # 50.0` |
| `is_prime` | `(n: int \| float) -> bool` | `False` for `bool`, non-integers, `nan`, infinities and numbers below 2. `is_prime(7.0)` is `True`. `is_prime_number` is kept. | `is_prime(97)  # True` / `is_prime(91)  # False` |
| `factorize` | `(n: int) -> list[int]` | Flat prime-factor list with multiplicity. `0` / `1` / `-1` → `[]`. Other negatives use `abs` (`factorize(-12)` is `[2, 2, 3]`). Go `PrimeFactorization` is this list. Go `Factorize` returns **all divisors**. | `factorize(12)  # [2, 2, 3]` / `factorize(0)  # []` |
| `prime_factorization` | `(x: int) -> list[PrimeFactor]` | `{number, count}` objects. Empty for `n ≤ 1` including negatives (`prime_factorization(-12)` is `[]`). Wasm skips the Rust form. | `prime_factorization(12)  # [{'number': 2, 'count': 2}, {'number': 3, 'count': 1}]` |
| `to_base_n` | `(value: int, radix: int = 2) -> str` | Default radix is **2** (`to_base_n(10)` → `"1010"`). Hex digits are lowercase. Radix 2 / 8 / 10 / 16 use format strings (`f"{value:d}"` for 10). `bool` is accepted as `int` (`True` → `"1"`). Rust returns `"Invalid radix"` and Go panics on a base outside `2`–`36`; this function does not check that range. | `to_base_n(15, 16)  # "f"` / `to_base_n(255, 16)  # "ff"` / `to_base_n(-10, 10)  # "-10"` |
| `deg_to_rad` / `rad_to_deg` | `(x: float) -> float` | Uses `multiplication` / `division`, not native `*` `/`. Does **not** wrap to 0–360. `rad_to_deg(math.pi)` is `180.0`. Rust / Go / wasm use native float multiply. | `rad_to_deg(math.pi)  # 180.0` / `round(deg_to_rad(180), 10)  # 3.1415926536` |

## UA helpers

Coarse User-Agent labels aligned with TypeScript `package/main/src/UA`. Matching is case-insensitive. `parse_user_agent` lowercases the input, then calls the three extractors. Not a full UA parser (no versions).

| Function | Type | Description | Example |
| --- | --- | --- | --- |
| `extract_browser_from_user_agent` | `(ua: str) -> BrowserType` | Order: Edge → IE → Firefox → Opera (`opr/`, returned as **`"other"`**) → Chrome (`chrome` / `crios`) → Safari → `"other"`. | `extract_browser_from_user_agent("… Chrome/91 … OPR/77")  # "other"` |
| `extract_device_from_user_agent` | `(ua: str) -> DeviceType` | Bots first, then iPhone / iPod / webOS / BlackBerry / Opera Mini as `"mobile"`. Android with `mobile` → `"mobile"`; Android without `mobile` → `"tablet"`. iPad is `"tablet"`. | `extract_device_from_user_agent("Mozilla/5.0 (iPad; CPU OS 14_6 like Mac OS X)")  # "tablet"` |
| `extract_os_from_user_agent` | `(ua: str) -> OsType` | iPhone / iPad / iPod → `"ios"` even when the string contains `like Mac OS X`. Android wins over the `Linux` token. | `extract_os_from_user_agent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)")  # "macos"` |
| `parse_user_agent` | `(user_agent: str) -> UserAgentInfo` | TypedDict `{browser, device, os}`. | `parse_user_agent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/91.0")  # {'browser': 'chrome', 'device': 'desktop', 'os': 'macos'}` |

Fixed regexes in this package are compiled once at module level (`re.compile`): UA extractors, `hexa_to_rgba`, `is_absolute_url`, `join_path`, `math_converter`, `parse_email`, `parse_date` format matchers, `strip_ansi` / `strip_tags`, `unescape_html`, `escape_html`, `camel_case`, `kebab_case`, `slugify`, `normalize_whitespace`, `sanitize_string`, `delete_spaces`, `escape_regexp`, calculator / `calculator_core` (except the currency-symbol pattern), `literal_expression`, `apply_formatter`, `get_value`, `decode_hex`, `decode_base64_url`, `parse_cidr`. Caller-built patterns (`format_string`, `regex_match`, optional `words` pattern, `template_literal`, calculator currency symbol) stay inline. `to_full_width` / `to_half_width` use module-level `str.maketrans` tables, not regex. `parse_date` caches compiled format matchers the same way TypeScript `parseDate` and Rust `umt_parse_date` do.

## Function List

### String Manipulation Functions

| Function | Type | Description | Example |
|----------|------|-------------|---------|
| `delete_spaces` | `(string_: str) -> str` | Remove all whitespace characters from a string | `delete_spaces("Hello World")  # "HelloWorld"` |
| `format_string` | `(template: str, *values: object) -> str` | Replace placeholders {0}, {1}, etc. in a template string | `format_string("Sum of {0} and {1} is {2}", 1, 2, 3)  # "Sum of 1 and 2 is 3"` |
| `reverse_string` | `(char: str) -> str` | Reverse a string | `reverse_string("Hello")  # "olleH"` |
| `escape_html` | `(string_: str) -> str` | Encode `& < > " '` (not backtick or `/`) | `escape_html("<b>")  # "&lt;b&gt;"` |
| `to_full_width` | `(string_: str) -> str` | Convert ASCII digits and letters to full-width | `to_full_width("Abc123")  # "Ａｂｃ１２３"` |
| `to_half_width` | `(string_: str) -> str` | Convert `U+FF01`–`U+FF5E` and ideographic space to half-width | `to_half_width("Ｈｅｌｌｏ １２３")  # "Hello 123"` |

### Base64 Encoding Functions

| Function | Type | Description | Example |
|----------|------|-------------|---------|
| `to_base64` | `(char: str) -> str` | Encode a string to Base64 | `to_base64("Hello")  # "SGVsbG8="` |
| `from_base64` | `(base64_string: str) -> str` | Decode a Base64 string (padding required; invalid input raises `ValueError`) | `from_base64("SGVsbG8=")  # "Hello"` |

### String Padding Functions

| Function | Type | Description | Example |
|----------|------|-------------|---------|
| `pad_start` | `(string_: str, target_length: int, pad_string: str) -> str` | Pad string from the start to reach target length | `pad_start("123", 5, "0")  # "00123"` |
| `pad_end` | `(string_: str, target_length: int, pad_string: str) -> str` | Pad string from the end to reach target length | `pad_end("abc", 5, "0")  # "abc00"` |

### String Trimming Functions

| Function | Type | Description | Example |
|----------|------|-------------|---------|
| `trim_characters` | `(string_: str, chars: str) -> str` | Remove specified characters from both ends | `trim_characters("-.-hello-.-", "-.")  # "hello"` |
| `trim_start_characters` | `(string_: str, chars: str) -> str` | Remove specified characters from the start | `trim_start_characters("!!!hello", "!")  # "hello"` |
| `trim_end_characters` | `(string_: str, chars: str) -> str` | Remove specified characters from the end | `trim_end_characters("hello!!!", "!")  # "hello"` |

### Random String Generation

| Function | Type | Description | Example |
|----------|------|-------------|---------|
| `random_string` | `(size: int = 8, char_pool: str = DEFAULT_RANDOM_STRING_CHARS) -> str` | Generate a random string of specified length | `random_string(10)  # "aBcD3fGh1j"` |
| `random_string_initialization` | `(char_pool: str = DEFAULT_RANDOM_STRING_CHARS) -> Callable[[int], str]` | Create a custom random string generator with specific character pool | `custom_random = random_string_initialization("xyz")` → `custom_random(3)  # "xyx"` |

### String Validation Functions

| Function | Type | Description | Example |
|----------|------|-------------|---------|
| `has_no_letters` | `(text: str) -> bool` | Check if string contains no letters (only numbers, emojis, special chars) | `has_no_letters("123!@#")  # True` / `has_no_letters("abc123")  # False` |

### Number Functions

| Function | Type | Description | Example |
|----------|------|-------------|---------|
| `format_bytes` | `(bytes_: int \| float, decimals: int = 2) -> str` | Base-1024 size with units B, KB, MB, GB, TB, PB (values of a PB or more stay in PB). Rounded with JavaScript `Math.round` semantics, no trailing zeros. | `format_bytes(1536)  # "1.5 KB"` / `format_bytes(1234567, 0)  # "1 MB"` / `format_bytes(-2048)  # "-2 KB"` |
| `format_number` | `(value: float \| int, *, locale: str \| None = None, minimum_fraction_digits: int \| None = None, maximum_fraction_digits: int \| None = None, style: Literal["decimal", "currency", "percent"] = "decimal", currency: str \| None = None) -> str` | Format a number with locale-aware separators, fraction-digit controls, and decimal/percent/currency styles. Mirrors `Intl.NumberFormat` from the TypeScript source. | `format_number(1234567.89)  # "1,234,567.89"` / `format_number(1234567.89, locale="de-DE")  # "1.234.567,89"` / `format_number(0.75, style="percent")  # "75%"` / `format_number(1234.5, style="currency", currency="USD")  # "$1,234.50"` |
| `to_ordinal` | `(value: int \| float) -> str` | Convert a number to its English ordinal string (handles 11th/12th/13th specially) | `to_ordinal(1)  # "1st"` / `to_ordinal(11)  # "11th"` / `to_ordinal(21)  # "21st"` |
| `to_percentage` | `(value: float \| int, total: float \| int, decimals: int = 2) -> float` | Calculate the percentage of a value relative to a total (returns 0 when total is 0) | `to_percentage(1, 3)  # 33.33` / `to_percentage(25, 100)  # 25.0` |

## Constants

- `DEFAULT_RANDOM_STRING_CHARS`: Default character pool for random string generation (ASCII letters + digits)

## Constraints

- **Python 3.10+** (`requires-python = ">=3.10"`). CI currently runs 3.10–3.15.
- `bool` is a subclass of `int` in Python. Numeric validators must reject `True` / `False` explicitly so they do not treat them as `1` / `0`.
- Exact arithmetic in math helpers uses `decimal.Decimal` constructed from strings, to match JavaScript number-string behavior.
- Date week math uses Sunday-start weeks. Do not assume ISO weeks (`datetime.isocalendar()`). `add_business_days` / `business_days_between` use `is_business_day` (weekday, not a listed holiday compared with `is_same_day`). Start excluded, end included. Weekend holidays and duplicate calendar days do not extra-count. Time of day is preserved by `add_business_days` and ignored by `business_days_between`. Go has `IsBusinessDay` only; wasm skips `DateTime<Utc>` helpers.
- IP helpers are IPv4 only. They validate input (TypeScript does not). `subnet_mask_to_cidr` requires a contiguous mask; TypeScript `subnetMaskToCidr` only counts set bits. `is_private_ip` is RFC 1918 only (not loopback or link-local). The three RFC 1918 `(network, mask)` pairs are hoisted at module load, matching TypeScript / Rust / Go.
- `decode_base32` raises `ValueError` on invalid / lowercase characters. TypeScript `decodeBase32` maps those to `0`.
- `from_base64` requires padding and raises `ValueError` on invalid Base64 or invalid UTF-8. TypeScript `fromBase64` accepts missing padding and maps invalid UTF-8 to U+FFFD. Not URL-safe. `encode_base64_url` has no padding; `decode_base64_url` accepts padding and raises `ValueError` on invalid input.
- `decode_hex` raises `ValueError` on odd length or non-hex characters. TypeScript `decodeHex` does not validate.
- `is_valid_ip` matches `ip_to_long` (leading-zero octets are invalid). TypeScript `isValidIp` also rejects leading zeros, but TypeScript `ipToLong` accepts them.
- `rad_to_deg` / `deg_to_rad` use `division` / `multiplication`. They do not wrap angles to 0–360. Rust / Go use native `*` `/`.
- Empty `addition()` is `0.0`; empty `multiplication()` is `1.0`; empty `subtraction()` is `0.0` (TypeScript `subtract()` throws). `division` is binary. `is_floor=False` returns `[quotient, remainder]` of the decimal-stripped integers. Go `Division` is variadic.
- `gcd` / `lcm` scale decimals (`gcd(2.5, 1.5)` is `0.5`; `lcm(0.5, 1.5)` is `1.5`). Any `0` argument makes `lcm` return `0`. If either of the first two `gcd` arguments is `0`, later arguments are ignored (`gcd(0, 6, 4)` is `6.0`). TypeScript `gcd(0, 6, 4)` is `2`. Rust / Go are binary integers.
- `factorial` is `int`-typed. `x <= 1` → `1`; otherwise `math.factorial` (exact Python int). TypeScript accepts IEEE numbers (`factorial(2.5)` is `2`). Rust / wasm `i32` overflows at `13!`.
- `n_cr` / `n_pr` return `nan` for invalid arguments. Large `n_cr` stays finite in a float when it fits, else `inf`. TypeScript matches (`NaN` / `Infinity`). Rust / wasm return `0`; Go returns `-1`.
- `is_prime` is `False` for `bool`, non-integers, and `n < 2`. `factorize` is a flat prime-factor list (`0` / `1` / `-1` → `[]`; other negatives use `abs`). `prime_factorization` is empty for `n ≤ 1` including negatives. Go `Factorize` returns all divisors; Go `PrimeFactorization` is the flat list and uses the absolute value.
- `count_occurrences` is non-overlapping (`"aaaa"` / `"aa"` → `2`). Empty search → `0`, not native `str.count("")`.
- `levenshtein_distance` / `damerau_levenshtein_distance` compare Unicode code points. Adjacent transposition is 2 for Levenshtein and 1 for Damerau. Damerau is restricted OSA (`"ca"` / `"abc"` is `3`). TypeScript counts UTF-16 code units (`"😀x"` / `"x😀"` is `2` for Damerau; this port is `1`). Go `LevenshteinDistance` is in `src/array`; there is no Go Damerau helper.
- `to_base_n` defaults to radix 2. `True` / `False` are `1` / `0` because `bool` is an `int`.
- `hexa_to_rgba` requires `#` plus 3, 6, or 8 hex digits. TypeScript `hexaToRgba` does not validate.
- `unescape_html` decodes numeric entities with `chr()`. TypeScript `unescapeHtml` additionally rejects NULL, most C0 controls, DEL, C1, surrogates, and out-of-range values.
- `escape_html` encodes `& < > " '` only. TypeScript `escapeHtml` also encodes backtick (`&#x60;`) and `/` (`&#x2F;`).
- `to_full_width` converts ASCII alnum only. `to_half_width` also converts full-width punctuation (`U+FF01`–`U+FF5E`) and ideographic space; TypeScript / Rust / Go `toHalfWidth` convert digits and letters only.
- `slugify` is ASCII-only. CJK is dropped (`"Japanese: こんにちは"` → `"japanese"`), matching TypeScript / Rust / wasm. Go also drops CJK but uses a Latin-1 NFD table.
- `parse_email` requires `ParseEmailOptions`. It rejects length `> 320` UTF-16 code units, matching TypeScript / Rust.
- `math_converter` formats split terms with `float` (`"1500.0*1000+…"`). TypeScript / Rust / Go emit integers (`"1500*1000+…"`).
- UA helpers are coarse labels. Opera (`OPR/`) is `"other"`. Android without a `mobile` token is `"tablet"`. iPhone UAs that contain `like Mac OS X` are `"ios"`.
- `sanitize_string` is ASCII-only. CJK, emoji, and accented letters are dropped. It is not `strip_ansi`: `"\x1b[31mred\x1b[0m"` becomes `"[31mred[0m"`.
- `join_path` does not resolve `.` / `..` and does not use OS separators.
- `escape_regexp` does not escape `-` or `/`.
- `pipe(value)` returns a fluent `Pipe` (`map` / `when` / `tap` / `filter_strict` / `filter_with_default` / `filter_result` / `end`). Extra positional functions are **not** accepted. TypeScript 5.3.0 `pipe(value, fn, ...)` is data-first and `umt/Pipe` operators (`filter`, `transform`, `fold`, …) are TypeScript-only. `filter_strict` raises `ValueError`; TypeScript throws `Error`.
- `date_format` is ported. Leftover token runs stay unchanged (`"YYY"`, `"dd"`). `YY` for year 5 is `"5"`. A naive `datetime` uses the process local offset for `Z` / `ZZ`.
- `mask` / `split_by_length` count Unicode code points. `split_by_length(..., 0)` raises `ValueError`; a negative length returns `[]`.

## Development

This project uses `uv`. Prefer the Makefile targets (same commands as CI):

```bash
make install      # uv sync
make test         # uv run pytest
make lint         # ruff format --check && ruff check
make format       # uv run ruff format
make typecheck    # uv run pyright
make all          # format, lint, typecheck, test
```

Tests live under `tests/unit/` (mirroring `src/`) and import from `src`:

```python
from src.date import is_between
```

## License

MIT License
