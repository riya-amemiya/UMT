# UMT Main Package

UMT Main Package is written in TypeScript and is a collection of useful functions for various tasks.

## Install

```bash
npm install umt

# or

yarn add umt

# or

pnpm add umt

# or

bun add umt
```

`umt` 6.0.0 is ESM-only, same as v5. Use `import`; `require("umt")` is not supported. Runtime matrix, 6.0.0 upgrade notes, and port differences: [COMPATIBILITY.md](./COMPATIBILITY.md).

```ts
import { isBetween, addBusinessDays, fromUnix } from "umt";
// or a subpath:
import { weekOfYear } from "umt/Date";
```

## Date helpers

Local-time calendar helpers. Week boundaries are Sunday-start (JavaScript `Date#getDay()` 0). There are no UTC variants.

| Function                                                       | Behavior                                                                                                                                                                                                                                                                            |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isBetween(date, start, end, unit?, inclusivity?)`             | Default `inclusivity` is `"()"` (exclusive both ends, matching dayjs). Ranges are **not** swapped: if `start` is after `end`, the result is `false`. Omit `unit` for millisecond timestamps; with a unit, all three dates are truncated via `startOf` first.                        |
| `isSame(left, right, unit?)`                                   | Same truncation rules as `isBetween`. Omit `unit` for exact `getTime()` equality.                                                                                                                                                                                                   |
| `isBusinessDay(date, holidays?)`                               | Weekday (Mon–Fri) and not in `holidays`. Holidays compared with `isSameDay` (local calendar day; time of day ignored). Saturday and Sunday are never business days.                                                                                                                 |
| `addBusinessDays(date, amount, holidays?)` / `subBusinessDays` | Adds `amount` business days (`isBusinessDay`). The start date is not counted: Friday + 1 is Monday, Saturday + 1 is Monday. `0` returns a clone and does not snap to a business day. Preserves the time of day. Does not mutate the input. Listed holidays skip weekdays only: weekend holidays, the start date, dates outside the open-closed range, and duplicate calendar days do not extra-count. `subBusinessDays(date, n)` is `addBusinessDays(date, -n)`. |
| `getQuarter(date)`                                             | Local month → `1`–`4` (Jan–Mar = 1), matching `startOf(..., "quarter")`.                                                                                                                                                                                                            |
| `weekOfYear(date)`                                             | Sunday-start week index. Week 1 contains January 1 of that local year. Uses day-count rounding so DST does not shift the week number. Not ISO-8601 (Monday-start) week numbering.                                                                                                   |
| `fromUnix(value, unit?)` / `toUnix(date, unit?)`               | Default unit is `"s"`.`fromUnix` rounds to the nearest millisecond (`fromUnix(1.001)` is 1001 ms). `toUnix(..., "s")` is `Math.floor(date.getTime() / 1000)`.                                                                                                                                                                                                    |
| `format(date, formatString?)`                                  | Token formatter on **local** `Date` fields. Default pattern is `"YYYY-MM-DDTHH:mm:ssZ"`.`[text]` is copied as-is. Runs of a letter are split like in `parseDate`: `dd` is `d` twice, and a `Y` that is not part of `YYYY` or `YY` is copied. `YYYY` pads the digits after a minus sign (`"-0005"`), and `YY` is always the last two digits (`"05"` for the years 5 and -5). `parseDate` reads `YYYY` only without a sign. `Z` / `ZZ` use `date`'s timezone offset. Throws `TypeError("Invalid Date in format")` if `date` is not a `Date`.                                                  |
| `parseDate(string, formatString)`                              | Inverse of `format` with the same tokens and `[text]` escapes. `YY` is 2000–2099. Missing fields default to 1970-01-01 00:00:00. `Z` / `ZZ` are that offset; otherwise local. Returns an **Invalid Date** on mismatch, out-of-range fields, or a `d` that disagrees with the calendar date. Python / Rust return `None`. |
| `isAfter` / `isBefore`                                         | Strict comparison. Omit `unit` for exact timestamps; with a unit, both dates are truncated with `startOf` first. Same calendar day at `"day"` is not after or before. An hour that occurs twice when a clock is turned back counts as two hours, here and in `isSame` / `isBetween`.                                                                                                              |
| `daysInMonth(date)`                                            | Local-time days in that month (28–31). Leap-year February is 29. Invalid Date → `NaN`.                                                                                                                                                                                              |
| `businessDaysBetween(start, end, holidays?)`                   | Start excluded, end included. Compared by local calendar day; time of day is ignored. Inverse of `addBusinessDays` when `end` is a business day. Negative when `end` is before `start`. Same calendar day → `0` (not `-0`). A day that the local time zone skipped does not count. Weekend holidays and duplicate calendar days are ignored; a holiday on `start` is excluded, a holiday on `end` is subtracted. |

`DateInclusivity` is `"()"` \| `"[]"` \| `"[)"` \| `"(]"`. `UnixTimeUnit` is `"s"` \| `"ms"`. `DateBoundaryUnit` is `second` \| `minute` \| `hour` \| `day` \| `week` \| `month` \| `quarter` \| `year`.

```ts
import {
  addBusinessDays,
  businessDaysBetween,
  daysInMonth,
  format,
  fromUnix,
  getQuarter,
  isAfter,
  isBetween,
  isBusinessDay,
  isSame,
  parseDate,
  toUnix,
  weekOfYear,
} from "umt/Date";

const start = new Date(2025, 3, 10);
const mid = new Date(2025, 3, 15);
const end = new Date(2025, 3, 20);

isBetween(mid, start, end); // true
isBetween(start, start, end); // false (exclusive default)
isBetween(start, start, end, undefined, "[]"); // true

addBusinessDays(new Date(2025, 3, 18, 9, 30), 1); // 2025-04-21 09:30 (Monday)
addBusinessDays(new Date(2025, 3, 21), 1, [new Date(2025, 3, 22)]); // 2025-04-23
isBusinessDay(new Date(2025, 3, 21)); // true
isBusinessDay(new Date(2025, 3, 19)); // false (Saturday)
getQuarter(new Date(2025, 3, 15)); // 2
weekOfYear(new Date(2025, 0, 1)); // 1
weekOfYear(new Date(2025, 0, 5)); // 2 (Sunday)

fromUnix(0).getTime(); // 0
toUnix(new Date(1_700_000_000_999)); // 1700000000

format(new Date(2023, 5, 10, 15, 30, 45), "YYYY-MM-DD"); // "2023-06-10"
format(new Date(2023, 5, 10, 15, 30, 45), "[Year:] YYYY"); // "Year: 2023"

parseDate("2025-04-04", "YYYY-MM-DD").getTime(); // local 2025-04-04
Number.isNaN(parseDate("2025-13-01", "YYYY-MM-DD").getTime()); // true
isAfter(new Date(2025, 3, 16), new Date(2025, 3, 15)); // true
isAfter(new Date(2025, 3, 15, 23), new Date(2025, 3, 15, 1), "day"); // false
isSame(new Date(2025, 3, 15, 1), new Date(2025, 3, 15, 23), "day"); // true
daysInMonth(new Date(2024, 1, 1)); // 29
businessDaysBetween(new Date(2025, 3, 18), new Date(2025, 3, 21)); // 1 (Fri → Mon)
businessDaysBetween(new Date(2025, 3, 21), new Date(2025, 3, 25), [
  new Date(2025, 3, 23),
]); // 3
businessDaysBetween(new Date(2025, 3, 18), new Date(2025, 3, 21), [
  new Date(2025, 3, 19),
]); // 1 (Saturday holiday ignored)
businessDaysBetween(new Date(2025, 3, 21, 9), new Date(2025, 3, 21, 18)); // 0
```

Python and Rust ports of these helpers live in `package/umt_python` and `package/umt_rust`. Holiday comparison is by calendar day in all three, and the start-excluded / end-included range matches. Python and Rust work on calendar fields without a time zone, so they also count a day that a zone skipped. Rust treats `DateTime<Utc>` calendar fields as wall-clock values except `fromUnix` / `toUnix`, which use real epoch timestamps. Rust `umt_from_unix` cuts fractional milliseconds, and Python `from_unix` keeps microseconds. `isSame` is in TypeScript, Python, and Rust. Python `date_format` is the port of `format` (same default pattern, `[text]` escapes, and `Z` / `ZZ`). A naive `datetime` uses the process local offset. Python does not split leftover token runs the way TypeScript does: `date_format(dt, "YYY")` stays `"YYY"` and `"dd"` stays `"dd"` (TypeScript / Rust / Go write `"25Y"` and `"55"` for 2025-04-04). Python `YY` for year 5 is `"5"` (TypeScript pads to `"05"`). `datetime` has no year 0 or negative years. Rust `umt_format` takes an explicit `timezone_offset_minutes` (no default pattern; use `umt_format_iso` for the ISO-like default). Rust and Go count the sign as one of the four characters of `YYYY` (`"-005"`) and keep it in `YY` (`"-5"`); Rust does not pad `YY` (`"5"` for the year 5). Go has `IsBusinessDay` / `IsWeekend` / `IsSameDay` / `FormatDate` (no `Z` / `ZZ`) but not `IsBetween`, `AddBusinessDays`, `BusinessDaysBetween`, unix conversion, `IsSame`, or `ParseDate`. Wasm skips Date helpers that take `DateTime<Utc>` (`umt_format`, `umt_parse_date`, `umt_is_same`, `umt_is_after`, `umt_add_business_days`, `umt_business_days_between`, …).

## IP helpers

IPv4 dotted-decimal only (no IPv6). Numeric results are unsigned 32-bit values. `getNetworkAddress` returns a number, not a dotted string — pass it through `longToIp`.

Input validation is the caller's responsibility. These functions do not throw on malformed strings, except `parseCidr` without a prefix (see [COMPATIBILITY.md](./COMPATIBILITY.md)). Python and Rust ports **do** validate.

| Function                                      | Behavior                                                                                                                                                                                                                                                                     |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ipToLong(ip)` / `longToIp(long)`             | Pack or unpack four octets. Leading zeros in an octet are accepted (`"192.168.01.1"` equals `"192.168.1.1"`).                                                                                                                                                                |
| `cidrToLong(cidr)` / `cidrToSubnetMask(cidr)` | Prefix length `0`–`32` to a mask number / dotted mask. CIDR `0` is `0` (`"0.0.0.0"`).                                                                                                                                                                                        |
| `subnetMaskToCidr(mask)`                      | Counts set bits. Does **not** require a contiguous mask: `"255.0.255.0"` returns `16`.                                                                                                                                                                                       |
| `isInRange(ip, network, cidr)`                | `(ip & mask) === (network & mask)`. CIDR `0` matches every IPv4 address.                                                                                                                                                                                                     |
| `isPrivateIp(ip)`                             | RFC 1918 only: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`. Loopback (`127.0.0.1`) and link-local (`169.254.0.0/16`) are **not** private. TypeScript, Python, Rust, and Go compute the three `(network, mask)` pairs once at module load. |
| `getIpClass(ip)`                              | Classful first-octet lookup (`A`–`E`).`0.0.0.0` and malformed input return `""`.                                                                                                                                                                                             |
| `getNetworkAddress(ip, mask)`                 | `ipToLong(ip) & cidrToLong(subnetMaskToCidr(mask))` as an unsigned 32-bit number.                                                                                                                                                                                            |
| `ipToBinaryString(ip)`                        | 32-character `0`/`1` string, eight bits per octet.                                                                                                                                                                                                                           |
| `isValidIp(ip)`                               | Four decimal octets `0`–`255`, **no leading zeros**, no whitespace. `"192.168.01.1"` is `false` even though TypeScript `ipToLong` accepts that string. Python / Rust `is_valid_ip` matches `ip_to_long` (both reject leading zeros).                                             |
| `parseCidr(cidr)`                             | `"network/prefix"` → `{ networkAddress, prefixLength }` with host bits cleared (`"192.168.1.130/25"` → `"192.168.1.128"`). A string without `/` throws a `TypeError`. TypeScript does **not** validate the rest. Python / Rust error on a bad address or prefix.                                                                   |

```ts
import {
  cidrToSubnetMask,
  getNetworkAddress,
  ipToLong,
  isInRange,
  isPrivateIp,
  isValidIp,
  longToIp,
  parseCidr,
} from "umt/IP";

ipToLong("192.168.1.1"); // 3232235777
longToIp(3232235777); // "192.168.1.1"
cidrToSubnetMask(24); // "255.255.255.0"
isInRange("192.168.1.2", "192.168.1.0", 24); // true
isPrivateIp("10.0.0.1"); // true
isPrivateIp("127.0.0.1"); // false
isValidIp("192.168.1.1"); // true
isValidIp("192.168.01.1"); // false
parseCidr("192.168.1.130/25"); // { networkAddress: "192.168.1.128", prefixLength: 25 }
longToIp(getNetworkAddress("192.168.1.1", "255.255.255.0")); // "192.168.1.0"
```

Python and Rust ports live in `package/umt_python` and `package/umt_rust`. Those ports raise / return `Err` on malformed input and reject non-contiguous subnet masks. They are not exposed through `umt-plugin-wasm`: Rust IP functions are not named `umt_*`, so wasm codegen ignores them.

## Crypto helpers

RFC 4648 Base32 in `umt/Crypto` (alphabet `A-Z` + `2-7`, `=` padding). Python, Rust, and Go ports exist. This is encoding, not encryption.

| Function                          | Behavior                                                                                                                                                                                                                                                                                                                                 |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `encodeBase32(input)`             | `string` or `Uint8Array` → padded Base32. Empty input → `""`. `"Hello"` → `"JBSWY3DP"`. `"f"` → `"MY======"`. Python accepts `str` \| `bytes`; Go takes `[]byte` only.                                                                                                                                                                   |
| `decodeBase32(input)`             | Base32 → `Uint8Array`. Skips `=` **anywhere** (`"JB=SWY3DP"` equals `"JBSWY3DP"`). TypeScript does **not** throw: invalid / lowercase characters map to value `0` (same as `A`), so `"1A"` is `[0]`. Python / Rust / Go error on `1`, `0`, `@`, lowercase, and non-ASCII.                                                                  |
| `decodeBase32ToString(input)`     | UTF-8 decode of `decodeBase32`. `"JBSWY3DP"` → `"Hello"`. `"4OAZHY4CSPRYDK7DQGQ6HANP"` → `"こんにちは"`.                                                                                                                                                                                                                                  |
| `encodeHex(input)`                | `string` or `Uint8Array` → lowercase hex, two digits per byte. Empty → `""`. `"Hello"` → `"48656c6c6f"`. Python accepts `str` \| `bytes`; Rust is generic `AsRef<[u8]>`. Go has no hex helpers.                                                                                                                                             |
| `decodeHex(input)`                | Hex → `Uint8Array`. Accepts upper and lower case. TypeScript does **not** validate: odd length drops the last character (`"abc"` → `[171]`); non-hex pairs become `0` (`"zz"` → `[0]`). Python / Rust error (`ValueError` / `Err("Invalid hex string")`). Wasm skips encode (generic) and decode (`Result`). |

```ts
import {
  decodeBase32,
  decodeBase32ToString,
  decodeHex,
  encodeBase32,
  encodeHex,
} from "umt/Crypto";

encodeBase32("Hello"); // "JBSWY3DP"
encodeBase32("f"); // "MY======"
decodeBase32ToString("JBSWY3DP"); // "Hello"
decodeBase32ToString("MY======"); // "f"
Array.from(decodeBase32("1A")); // [0] (invalid `1` treated as 0)
encodeHex("Hello"); // "48656c6c6f"
encodeHex(new Uint8Array([0, 255])); // "00ff"
Array.from(decodeHex("48656c6c6f")); // [72, 101, 108, 108, 111]
Array.from(decodeHex("00FF")); // [0, 255]
```

Wasm skips Base32 (generic encode, `Result` decode) and hex (`umt_encode_hex` is generic; `umt_decode_hex` returns `Result<Vec<u8>, HexError>`).

## Validate and Standard Schema

Validator factories in `umt/Validate` (`string()`, `number()`, `object()`, `arrayOf()`, `union()`, …) implement [Standard Schema V1](https://standardschema.dev). Each factory return value has a `~standard` property:

| Field             | Value                                                                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `version`         | `1`                                                                                                                                                      |
| `vendor`          | `"umt"` (`STANDARD_SCHEMA_VENDOR`)                                                                                                                       |
| `validate(value)` | Synchronous. On success `{ value }` is the **original input** (validators do not transform). On failure `{ issues: [{ message }] }` with a single issue. |

`attachStandard()` is how factories advertise the spec. It does not set `~standard.types`. Consume validators through `~standard.validate`, `@hono/standard-validator`'s `sValidator`, or any other Standard Schema V1 host (Zod / Valibot schemas are interchangeable with UMT on that interface).

```ts
import { number, object, string } from "umt/Validate";

const user = object({ name: string(), age: number() });
user["~standard"].vendor; // "umt"

const ok = user["~standard"].validate({ name: "Ada", age: 1 });
// { value: { name: "Ada", age: 1 } }

const ng = user["~standard"].validate({ name: "Ada" });
// { issues: [{ message: ... }] }
```

UMT validators never return a `Promise` from `~standard.validate`.

### parseEmail

`parseEmail({ email, options: { level } })` returns `{ valid, parts? }` with `parts: { local, domain }` when the regex matches. `level` is required: `"basic"` \| `"rfc822"` \| `"rfc2822"` \| `"rfc5321"` \| `"rfc5322"`. Inputs longer than **320** UTF-16 code units are rejected before the regex (ReDoS). Python and Rust apply the same 320-unit cap. Go has no global cap; `rfc2822` / `rfc5322` reject length `> 998`, `rfc5321` rejects length `> 256`.

| Level     | Behavior                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------- |
| `basic`   | Common local/domain characters. Single-label domains are accepted (`user@localhost`).                                     |
| `rfc822`  | Comments, quoted locals, optional whitespace around `@`. Single-label domains allowed. Local part max 64.                 |
| `rfc2822` | Requires a TLD (`[A-Za-z]{2,}`). Rejects `..`. Max 998.                                                                   |
| `rfc5321` | SMTP path: max 256, local max 64, rejects `..` outside quotes. Allows `user@[192.168.1.1]` / `user@[IPv6:…]`. Single-label domains fail. |
| `rfc5322` | Comments and quoted strings. Max 998. Rejects `..`.                                                                       |

```ts
import { parseEmail } from "umt/Validate";

parseEmail({ email: "user@example.com", options: { level: "basic" } });
// { valid: true, parts: { local: "user", domain: "example.com" } }

parseEmail({ email: "user@localhost", options: { level: "basic" } }).valid; // true
parseEmail({ email: "user@localhost", options: { level: "rfc5321" } }).valid; // false
parseEmail({ email: "userexample.com", options: { level: "basic" } }).valid; // false
```

Python `parse_email(email, ParseEmailOptions(level=...))` keeps the five patterns and the 320-unit cap. Rust `umt_parse_email` uses the matching regex for every level (`Rfc822` / `Rfc5322` included); `None` options default to Basic. Go `ParseEmail(email)` returns `(EmailParts, error)` at basic only; `ParseEmailWithLevel(email, level)` returns `{Valid, Parts}` (unknown / empty level is invalid). Wasm skips `umt_parse_email` (custom options type).

## Decorator

Class-field validation in `umt/Decorator`. Rules live on the prototype chain (`validateInstance` includes inherited fields). `@Validatable` wraps the constructor and throws after `super(...)`, so it sees initialized class fields.

| Decorator                               | Behavior                                                                                                   |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `@IsString` / `@IsArray` / `@IsBoolean` | Type checks. `@IsNumber` rejects numeric strings (`"1"`).                                                  |
| `@Min(n)` / `@Max(n)`                   | Inclusive numeric bounds. Non-numbers fail.                                                                |
| `@LengthBetween(min, max)`              | Inclusive length on strings and arrays.                                                                    |
| `@Optional`                             | Skip other rules when the value is `undefined`.                                                            |
| `@Nullable`                             | Skip other rules when the value is `null`.                                                                 |
| `@Schema(schema)`                       | Any Standard Schema V1 validator (UMT, Zod, Valibot). **Async** `validate` results are treated as failure. |
| `@Validatable`                          | Throws `Error` joining all messages with `"; "` if any field fails.                                        |

`validateInstance(instance)` returns a `Result`: success carries the instance; error carries `{ path, message }[]`.

```ts
import {
  IsNumber,
  IsString,
  Optional,
  Schema,
  Validatable,
  validateInstance,
} from "umt/Decorator";
import { number } from "umt/Validate";

class Profile {
  @IsString name = "alice";
  @Optional
  @IsNumber
  age?: number;
}

validateInstance(new Profile()).type; // "success"

@Validatable
class Product {
  @Schema(number()) price = 100;
}
new Product(); // succeeds; throws `Error` if `price` is not a number
```

## String helpers

Unicode-aware string utilities in `umt/String`. Python, Rust, and Go ports exist (`strip_ansi` / `umt_strip_ansi` / `StripAnsi`, and the same mapping for tags and words).

| Function                      | Behavior                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stripAnsi(string)`           | Removes CSI sequences (colors, cursor movement, including C1 `U+009B`) and OSC sequences (BEL or ST terminated). Incomplete CSI with no final byte is left unchanged. Unlike `sanitizeString`, other non-printables stay.                                                                                                                                            |
| `stripTags(string)`           | Deletes HTML/XML tags (`<[^<>]*>`), repeating until stable so `"<sc<script>ript>"` becomes `""`. Self-closing tags are removed without inserting a separator (`"line1<br/>line2"` → `"line1line2"`).                                                                                                                                                                 |
| `words(string, pattern?)`     | Default: insert spaces on camelCase / acronym boundaries, then split on non-letter/number separators. CJK and other letters are kept, and combining marks stay with the letter before them (`"cafe\u0301"` is one word); the ports split at combining marks. If `pattern` is passed, returns `string.match(pattern)` or `[]`.                                        |
| `normalizeWhitespace(string)` | Collapses Unicode `\s+` to a single space and trims. Unlike `deleteSpaces`, words stay separated. All-whitespace input → `""`.                                                                                                                                                                                                                                       |
| `deleteSpaces(string)`        | Removes every Unicode `\s` character (spaces, tabs, newlines, em space `U+2003`, ideographic space `U+3000`, …). `"Hello World"` → `"HelloWorld"`. All-whitespace input → `""`.                                                                                                                                                                                      |
| `sanitizeString(string)`      | Keeps printable ASCII (`U+0020`–`U+007E`) plus TAB / LF / CR. Drops NULL, other C0, DEL, C1, ANSI ESC, and **all non-ASCII** (CJK, emoji, `"é"`). Unlike `stripAnsi`, it does not parse CSI: `"\u001B[31mred\u001B[0m"` → `"[31mred[0m"`.                                                                                                                            |
| `unescapeHtml(string)`        | Named entities (`&amp;` `&lt;` `&gt;` `&quot;` `&#39;` `&#x27;` `&#x2F;` `&#x60;` `&#x3D;`) plus decimal / hex numeric references (`&#65;`, `&#x41;`).`&#X41;` (uppercase `X`) is left unchanged. Dangerous code points are **not** decoded (NULL, C0 except TAB/LF/CR, DEL, C1, surrogates, `>0x10FFFF`). Python / Rust / Go do not apply those extra filters.      |
| `camelCase(string)`           | Drops runs of characters other than ASCII letters and digits and capitalizes the letter after them (`"a-ß"` → `"a"`), then lowercases **only the first character**. Does not split acronyms: `"HELLO"` → `"hELLO"`, `"XMLHttpRequest"` → `"xMLHttpRequest"`.                                                                                                         |
| `kebabCase(string)`           | Inserts dashes on `aB` / `ABc` boundaries, replaces runs of characters other than ASCII letters and digits with one dash, lowercases. Splits acronyms: `"XMLHttpRequest"` → `"xml-http-request"`.                                                                                                                                                                    |
| `slugify(string)`             | NFD, strip combining marks `U+0300`–`U+036F`, lowercase, then collapse non-ASCII-alnum runs and underscores to `-`. CJK is dropped: `"Japanese: こんにちは"` → `"japanese"`. TypeScript, Python, Rust, and wasm match. Go matches the ASCII drop but decomposes only a fixed Latin-1 table, not full Unicode NFD. |
| `escapeHtml(string)`          | Escapes `& < > " '` plus **backtick** (`&#x60;`) and **forward slash** (`&#x2F;`) so older-browser attribute delimiters and `</script>` injection are harder. Python / Rust / Go escape only `& < > " '`; `` ` `` and `/` stay.                                                                                                                                      |
| `toFullWidth(string)`         | ASCII digits and letters only (`[0-9A-Za-z]`), each code point `+ 0xFEE0`. Punctuation and space stay: `"a-b!"` → `"ａ-ｂ!"`. Ports match. Inverse of `toHalfWidth` for those characters.                                                                                                                                                                            |
| `toHalfWidth(string)`         | Full-width digits and letters only (`０-９Ａ-Ｚａ-ｚ`), each code point `- 0xFEE0`. CJK, punctuation, and ideographic space stay. Python **also** converts `U+FF01`–`U+FF5E` (full-width `!` through `~`) and `U+3000` → `" "`. Rust / Go match TypeScript.                                                                                                          |
| `countOccurrences(string, search)` | Non-overlapping substring count. `"aaaa"` / `"aa"` is `2`, not `3`. Empty `search` → `0` (unlike Python `str.count("")`, which is length+1). Empty input → `0`. Python `count_occurrences`, Rust `umt_count_occurrences`, Go `CountOccurrences`, and wasm `countOccurrences` match. |
| `levenshteinDistance(a, b)`        | Insert / delete / substitute, each cost 1. Identical → `0`. Empty vs `s` → `s.length`. Case-sensitive (`"Hello"` / `"hello"` is `1`). Adjacent transposition is **two** edits (`"ab"` / `"ba"` is `2`). TypeScript counts **UTF-16 code units**. Python / Rust / Go count Unicode scalars. Go is `array.LevenshteinDistance` (not `str`). Generated for wasm (Rust scalars). |
| `damerauLevenshteinDistance(a, b)` | Optimal string alignment (restricted Damerau–Levenshtein): an **adjacent** transposition is 1 (`"ab"` / `"ba"` is `1`; `"ca"` / `"ac"` is `1`). A substring is not edited twice (`"ca"` / `"abc"` is `3`). TypeScript is UTF-16 units (`"😀x"` / `"x😀"` is `2`). Python / Rust compare code points / scalars (`"😀x"` / `"x😀"` is `1`). Go has no Damerau helper. Generated for wasm (Rust scalars). |
| `toBase64(string)`            | UTF-8 → standard Base64 (`A-Za-z0-9+/`, `=` padding). Empty → `""`. `"Hello World"` → `"SGVsbG8gV29ybGQ="`. Not URL-safe (`-` `_`). Python / Rust / Go / wasm match the alphabet. Encoding, not encryption — distinct from `umt/Crypto` Base32.                                                                                                                        |
| `fromBase64(string)`          | Standard Base64 → UTF-8 string. Empty → `""`. Uses `atob` then `TextDecoder`. **Missing padding is accepted** (`"SGVsbG8gV29ybGQ"` → `"Hello World"`). ASCII whitespace is ignored. Other invalid characters throw `InvalidCharacterError`. Invalid UTF-8 becomes U+FFFD (`"gA=="` → `"�"`). Python / Rust / Go **require** padding and error on invalid Base64. Rust also errors on invalid UTF-8; Go returns the raw bytes; Python raises `ValueError`. Wasm follows Rust. |
| `encodeBase64Url(string)`     | UTF-8 → RFC 4648 section 5 (`-` `_`), **no `=` padding**. Empty → `""`. `"Hello World"` → `"SGVsbG8gV29ybGQ"`. `"???>"` → `"Pz8_Pg"`. Python / Rust / wasm match. Go has no URL-safe helpers.                                                                                                                                                  |
| `decodeBase64Url(string)`     | URL-safe Base64 → UTF-8. Padding optional. TypeScript drops ASCII whitespace (`"Zg\n"` → `"f"`), rewrites `-`/`_` then calls `fromBase64` (invalid UTF-8 → U+FFFD). Python / Rust require the URL-safe alphabet and error on whitespace and other invalid Base64; Rust also errors on invalid UTF-8. Wasm generates both from Rust.              |
| `mask(string, options?)`      | Keeps `start` leading and `end` trailing **code points** (defaults `1` / `1`) and fills the middle with `char` (default `"*"`). `mask("secret")` is `"s****t"`. `start + end >= length` returns the input. Fractional counts are truncated (`start: 1.5` is `1`). `start: 0` hides the first character (`"*****t"`). Combining marks count separately (`"cafe\u0301"` with defaults is `"c***\u0301"`). Emoji is one unit. `char` is repeated as a string (`"ab"` → `"sababababt"`). Python / Rust match the defaults and code-point counting. Go `Mask` treats `Start` / `End` `0` as the default `1`, so the first or last character cannot be hidden that way. Wasm skips `umt_mask` (`MaskOptions`). |
| `splitByLength(string, length)` | Chunks of `length` **code points**. The remainder stays in the last chunk. Empty input → `[]`. A fractional length is floored; a length below `1` is treated as `1` (`splitByLength("abc", 0)` is `["a", "b", "c"]`). Combining marks count separately. Python `split_by_length` raises `ValueError` on `0` and returns `[]` on a negative length. Rust `umt_split_by_length(s, 0)` is empty. Go `SplitByLength` panics on a negative length and does not return on `0`. Wasm generates `splitByLength` from Rust (`usize`; `0` is empty). |

```ts
import {
  countOccurrences,
  damerauLevenshteinDistance,
  decodeBase64Url,
  deleteSpaces,
  encodeBase64Url,
  escapeHtml,
  fromBase64,
  levenshteinDistance,
  mask,
  sanitizeString,
  slugify,
  splitByLength,
  stripAnsi,
  stripTags,
  toBase64,
  toFullWidth,
  toHalfWidth,
  words,
} from "umt/String";

stripAnsi("\u001B[31mred\u001B[0m"); // "red"
sanitizeString("\u001B[31mred\u001B[0m"); // "[31mred[0m"
sanitizeString("héllo"); // "hllo"
sanitizeString("日本語"); // ""
countOccurrences("ababab", "ab"); // 3
countOccurrences("aaaa", "aa"); // 2 (non-overlapping)
countOccurrences("hello", ""); // 0
levenshteinDistance("kitten", "sitting"); // 3
levenshteinDistance("ab", "ba"); // 2
damerauLevenshteinDistance("ca", "ac"); // 1
damerauLevenshteinDistance("ab", "ba"); // 1
damerauLevenshteinDistance("ca", "abc"); // 3 (restricted OSA)
deleteSpaces("  tab\t space "); // "tabspace"
stripTags("<p>Hello <b>World</b></p>"); // "Hello World"
stripTags("<sc<script>ript>"); // ""
words("XMLHttpRequest"); // ["XML", "Http", "Request"]
words("foo-bar_baz"); // ["foo", "bar", "baz"]
words("cafe\u0301Bar"); // ["cafe\u0301", "Bar"]
words("a1 b2 c3", /[a-z]\d/g); // ["a1", "b2", "c3"]
normalizeWhitespace("  hello   world \t\n foo "); // "hello world foo"
unescapeHtml("Tom &amp; Jerry"); // "Tom & Jerry"
unescapeHtml("&#0;"); // "&#0;" (NULL left unchanged)
camelCase("hello-world"); // "helloWorld"
camelCase("HELLO"); // "hELLO"
camelCase("a-ß"); // "a" (ASCII letters and digits only)
kebabCase("XMLHttpRequest"); // "xml-http-request"
slugify("Hello World!"); // "hello-world"
slugify("café"); // "cafe"
slugify("Japanese: こんにちは"); // "japanese"
escapeHtml("<script></script>"); // "&lt;script&gt;&lt;&#x2F;script&gt;"
escapeHtml("Use `template`"); // "Use &#x60;template&#x60;"
toFullWidth("Abc123"); // "Ａｂｃ１２３"
toFullWidth("a-b!"); // "ａ-ｂ!"
toHalfWidth("ＡＢＣ１２３"); // "ABC123"
toHalfWidth("！　"); // "！　" (full-width bang and ideographic space stay)
toBase64("Hello World"); // "SGVsbG8gV29ybGQ="
toBase64(""); // ""
fromBase64("SGVsbG8gV29ybGQ="); // "Hello World"
fromBase64("SGVsbG8gV29ybGQ"); // "Hello World" (padding optional in TypeScript)
fromBase64("YQ=="); // "a"
encodeBase64Url("Hello World"); // "SGVsbG8gV29ybGQ"
encodeBase64Url("???>"); // "Pz8_Pg"
decodeBase64Url("SGVsbG8gV29ybGQ"); // "Hello World"
decodeBase64Url("Zg=="); // "f"
decodeBase64Url("Zg\n"); // "f" (whitespace ignored in TypeScript)
mask("secret"); // "s****t"
mask("1234567890", { start: 2, end: 4 }); // "12****7890"
mask("secret", { start: 0 }); // "*****t"
splitByLength("abcdefg", 3); // ["abc", "def", "g"]
splitByLength("😀😁😂😃", 2); // ["😀😁", "😂😃"]
splitByLength("abc", 0); // ["a", "b", "c"]
```

Go splits the custom-pattern case into `Words` vs `WordsWithPattern`.

## Color and URL helpers

`hexaToRgba` (`umt/Color`) and `isAbsoluteUrl` / `joinPath` / `parseQueryString` (`umt/URL`). Python, Rust, and Go ports exist.

| Function                | Behavior                                                                                                                                                                                                                                                                                                         |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hexaToRgba(hex)`       | `#` plus 3, 6, or 8 hex digits → `{ r, g, b, a }`.`r`/`g`/`b` are `0`–`255`; `a` is `0`–`1` rounded to 2 decimals (`#FF000080` → `0.5`). TypeScript does **not** validate; malformed input can yield `NaN`. Python / Rust / Go require the `#` + hex pattern and error otherwise.                                |
| `getLuminance({ r, g, b, a? })` | WCAG 2.1 relative luminance `0`–`1`. Alpha is ignored. TypeScript does not range-check. Python raises `ValueError("Invalid rgba value")` outside `r`/`g`/`b` `0`–`255` or `a` `0`–`1`. Wasm skips both luminance helpers (`RgbaInput`).                                                              |
| `getContrastRatio(a, b)` | WCAG 2.1 contrast `1`–`21`. Argument order does not matter. Black / white is `21`. Identical colors are `1`.                                                                                                                                                                                                  |
| `isAbsoluteUrl(url)`    | RFC 3986 scheme check: letter, then letters / digits / `+` / `.` / `-`, then `:`.`mailto:` and `tel:` are absolute. Protocol-relative (`"//example.com"`), relative paths, and schemes starting with a digit are not.                                                                                            |
| `joinPath(...segments)` | String join, not `path.join` and not a URL parser. Keeps the first segment's leading `/` and the last segment's trailing `/`. Strips leading `/` from later segments and trailing `/` from earlier ones, then drops empty pieces. No `.` / `..` resolution. No segments → `""`. A single `"///"` stays `"///"`.  |
| `parseQueryString(query)` | Parses a raw query (`"foo=bar"`, `"?page=1"`) or a URL. Hierarchical URLs (`https://…`) and opaque URLs whose `?` comes before any `=` / `&` (`mailto:a@b.c?subject=Hi`) use `URL.search`. A raw pair whose `=` comes first stays a query (`"time:start=why?"` → `{ "time:start": "why?" }`). `http:` / `https:` / `ws:` / `wss:` / `ftp:` without a host stay a raw query so `URL` does not throw. Duplicate keys keep the last value. Does **not** strip `__proto__` / `constructor` / `prototype`. Python / Rust / Go treat a string as a URL only when it contains `://`, so `parseQueryString("mailto:a@b.c?subject=Hi")` is `{ subject: "Hi" }` here and `{ "mailto:a@b.c?subject": "Hi" }` in those ports. |
| `stringifyQuery(params)` | Inverse of `parseQueryString`. `application/x-www-form-urlencoded`, no leading `?`. Empty → `""`. `"hello world"` → `"hello+world"`. Wasm skips it (`HashMap`).                                                                                                                                               |

```ts
import { getContrastRatio, getLuminance, hexaToRgba } from "umt/Color";
import { isAbsoluteUrl, joinPath, parseQueryString, stringifyQuery } from "umt/URL";

hexaToRgba("#FF0000"); // { r: 255, g: 0, b: 0, a: 1 }
hexaToRgba("#F00"); // { r: 255, g: 0, b: 0, a: 1 }
hexaToRgba("#FF000080"); // { r: 255, g: 0, b: 0, a: 0.5 }
getLuminance({ r: 255, g: 0, b: 0 }); // 0.2126
getContrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }); // 21

isAbsoluteUrl("https://example.com"); // true
isAbsoluteUrl("mailto:user@host"); // true
isAbsoluteUrl("/path/to/page"); // false
isAbsoluteUrl("//example.com"); // false

joinPath("https://example.com/", "/api/", "/users"); // "https://example.com/api/users"
joinPath("/a/", "/b/", "/c"); // "/a/b/c"
joinPath("a", "", "b"); // "a/b"
joinPath(); // ""
stringifyQuery({ q: "hello world", tag: "a&b" }); // "q=hello+world&tag=a%26b"
parseQueryString("https://example.com?a=1&b=2"); // { a: "1", b: "2" }
parseQueryString("mailto:a@b.c?subject=Hi"); // { subject: "Hi" }
parseQueryString("time:start=why?"); // { "time:start": "why?" }
```

Wasm codegen skips `umt_hexa_to_rgba` (custom `Result`) and generates `isAbsoluteUrl` / `joinPath` / `normalizeWhitespace` / `unescapeHtml` / `escapeHtml` / `camelCase` / `slugify` / `sanitizeString` / `deleteSpaces` / `countOccurrences` / `toFullWidth` / `toHalfWidth` / `escapeRegexp` / `encodeBase64Url` / `decodeBase64Url`. Wasm `slugify` follows Rust and drops CJK (`"japanese"`), matching TypeScript. Wasm `escapeHtml` / `toHalfWidth` follow Rust (no backtick or `/` escaping; half-width conversion is alnum-only). Wasm's JS name is `escapeRegexp` (lowercase `p`); TypeScript is `escapeRegExp`.

## Tool helpers

`escapeRegExp` (`umt/Tool`) prefixes regex metacharacters with `\`. Python `escape_regexp`, Rust `umt_escape_regexp`, Go `EscapeRegExp`, and wasm `escapeRegexp` (lowercase `p`) match the same set: `$ ( ) * + . ? [ \ ] ^ { | }`. Hyphen and `/` are **not** escaped (`"foo-bar"` and `"a/b"` stay unchanged). Empty input → `""`.

```ts
import { escapeRegExp } from "umt/Tool";

escapeRegExp("a.b"); // "a\\.b"
escapeRegExp(".*+?^${}()|[]\\"); // "\\.\\*\\+\\?\\^\\$\\{\\}\\(\\)\\|\\[\\]\\\\"
escapeRegExp("foo-bar"); // "foo-bar"
escapeRegExp("path/to/file.txt"); // "path/to/file\\.txt"
```

`pipe` / `createPipeline` (`umt/Tool`) and the data-first operators (`umt/Pipe`) are documented under [Pipe helpers](#pipe-helpers).

## Pipe helpers

`pipe` (`umt/Tool`) has two call shapes in TypeScript **5.3.0+**. Data-first operators live in `umt/Pipe` and are **not** ported. `createPipeline` is a separate callable `Pipeline` API.

| Call | Result |
| ---- | ------ |
| `pipe(value)` | Fluent `Pipe<T>`. Chain `.map` / `.when` / `.tap` / `.filterStrict` / `.filterWithDefault` / `.filterResult`, then `.end()`. |
| `pipe(value, fn, ...fns)` | Applies functions **left-to-right** and returns the value (not a `Pipe`). Typed overloads cover up to **20** functions; extra functions still run at runtime. |

Python `pipe` / Rust `umt_pipe` are fluent-only (`pipe(value)` → `Pipe`). Go `Pipe(value, fns...)` is data-first with `any` and returns the value even with no functions (`Pipe(1)` is `1`, not a builder). Wasm skips `umt_pipe` (generics).

| Operator | Behavior |
| -------- | -------- |
| `defaultTo(fallback)` | `??` — only `null` / `undefined` are replaced. `0`, `""`, and `false` stay. |
| `filter(predicate)` | Native `Array#filter`. Does not mutate. Predicate gets `(value, index)`. |
| `find(predicate)` | First match, or `undefined`. Predicate gets `(value, index)`. |
| `flatMap(fn)` | Native `Array#flatMap` (one level). Non-array returns stay as elements. |
| `fold(reducer, initial)` | Reduce with a required initial value. Empty array → `initial`. Reducer gets `(accumulator, value, index)`. |
| `join(separator?)` | Native `Array#join`. Omit the separator → `","`. |
| `replace(pattern, replacement)` | Native `String#replace`. A string pattern replaces the **first** match only; use a `/g` regex for all. |
| `slice(start?, end?)` | Native `Array#slice`. Negative indexes count from the end. No indexes → a shallow copy. |
| `split(separator, limit?)` | Native `String#split`. `split(",")` on `""` is `[""]`, not `[]`. |
| `toLowerCase()` / `toUpperCase()` / `trim()` | Zero-arg factories. Call them (`trim()`), do not pass the function itself. |
| `transform(fn)` | Arrays: `map` each element (the function receives the element **only**, so `Number.parseInt` is safe). Non-arrays: apply to the value. |

`filter` / `find` / `flatMap` / `slice` / `transform` do not mutate the input array. `filterStrict` throws `Error("Value did not match filter predicate")`. Python `filter_strict` raises `ValueError`; Rust `filter_strict` panics with the same message.

```ts
import {
  defaultTo,
  filter,
  fold,
  join,
  replace,
  split,
  toUpperCase,
  transform,
  trim,
} from "umt/Pipe";
import { pipe } from "umt/Tool";

pipe(1)
  .map((x) => x + 1)
  .end(); // 2

pipe(1, (x) => x + 1, (x) => x * 3, (x) => `${x}`); // "6"

pipe([1, 2, 3, 4], filter((x) => x % 2 === 0)); // [2, 4]
pipe(undefined, defaultTo("")); // ""
pipe(0, defaultTo(1)); // 0
pipe("a-b-c", replace("-", "+")); // "a+b-c" (first match)
pipe("a-b-c", replace(/-/g, "+")); // "a+b+c"
pipe(["10", "10", "10"], transform(Number.parseInt)); // [10, 10, 10]

pipe(
  " a , b , c ",
  split(","),
  transform(trim()),
  transform(toUpperCase()),
  join("-"),
); // "A-B-C"

pipe("1,2,3", split(","), transform(Number), fold((sum, x) => sum + x, 0)); // 6
```

## Array, Async, and Error helpers

Python and Rust port `countBy` / `partition` / `sliding` / `mapSeries`. Python also has `safe_execute_async`. Rust `umt_map_series` is synchronous (`Result`; the first `Err` stops). Go still has none of these. Wasm skips the generic array helpers and `umt_map_series`.

| Function                      | Behavior                                                                                                                                                                                                        |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `countBy(array, iteratee)`    | Counts elements by iteratee key (`string` \| `number`). Empty input → `{}`. Iteratee receives `(value, index, array)`.                                                                                          |
| `partition(array, predicate)` | `[pass, fail]` in original order. Does not mutate the input. Predicate receives `(value, index, array)`.                                                                                                        |
| `sliding(array, size, step?)` | Fixed-size windows. Default `step` is `1`. Incomplete trailing windows are omitted. `size` larger than length → `[]`. Does not mutate the input.                                                                |
| `mapSeries(items, fn)`        | Awaits each mapper before starting the next (never overlapping). Returns results in input order. Rejects if any task rejects; it does not swallow errors.                                                       |
| `safeExecuteAsync(callback)`  | `try/await/catch` into `Result`: `{ type: "success", value }` or `{ type: "error", error }`. Accepts a sync return or a `Promise`. Sync throws and rejected promises both become `type: "error"`. Never throws. |

```ts
import { countBy, partition, sliding } from "umt/Array";
import { mapSeries } from "umt/Async";
import { safeExecuteAsync } from "umt/Error";

countBy(["one", "two", "three"], (s) => s.length); // { 3: 2, 5: 1 }
partition([1, 2, 3, 4], (n) => n % 2 === 0); // [[2, 4], [1, 3]]
sliding([1, 2, 3, 4, 5], 3); // [[1, 2, 3], [2, 3, 4], [3, 4, 5]]
sliding([1, 2, 3, 4, 5], 3, 2); // [[1, 2, 3], [3, 4, 5]]

await mapSeries([1, 2, 3], async (n) => n * 2); // [2, 4, 6]
await safeExecuteAsync(async () => 42); // { type: "success", value: 42 }
```

## Math helpers

Expression utilities in `umt/Math`. Python, Rust, and Go ports exist (`calculator` / `umt_calculator` / `Calculator`, and the same mapping for `mathConverter`).

| Function                             | Behavior                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `addition(...numbers)`               | Decimal-safe sum. Empty → `0`. `addition(0.1, 0.2)` is `0.3`. Python / Rust / Go / wasm match.                                                                                                                                                                                                                                                                                                                                                  |
| `subtract(...numbers)`               | First argument is the minuend. `subtract(0.3, 0.1)` is `0.2`; `subtract(1, 0.1, 0.2)` is `0.7`. Empty `subtract()` **throws** a `TypeError` in TypeScript. Python `subtraction()`, Rust `umt_subtract(&[])`, and Go `Subtraction()` return `0`. Wasm follows Rust.                                                                                                                                                                                              |
| `multiplication(...numbers)`         | Decimal-safe product. Empty → `1`. `multiplication(0.1, 0.2)` is `0.02`; `multiplication(0.1, 0.2, 0.3)` is `0.006`. Python / Rust / Go / wasm match.                                                                                                                                                                                                                                                                                            |
| `division(x, y, isFloor?)`           | **Binary**, not variadic. Default `isFloor` true returns the quotient (`division(0.1, 0.2)` is `0.5`). `false` returns `[quotient, remainder]` of the **decimal-stripped integers** (`division(10, 3, false)` → `[3, 1]`; `division(1.5, 0.7, false)` → `[2, 1]`). Divisor `0` → `NaN` (or `[NaN, NaN]`). Python matches (remainder values are floats). Rust `umt_division` has no remainder flag; `umt_division_with_remainder` is separate and wasm-skipped. Go `Division` is **variadic** (`Division(10, 2, 5)` is `1`) with no remainder mode; empty → `0`. |
| `calculator(expression, exchange?)`  | Strips whitespace. If the string contains `=`, solves a single-variable equation (`"x=5"` → `"5"`, `"2x=6"` → `"3"`). Otherwise evaluates `+ - * / ^` and parentheses. Incomplete or unevaluable input is returned as-is (`"1+"` → `"1+"`, `"x="` → `"x="`, `"1+2+a"` → `"1+2+a"`). `^` reduces the last pair first (`"2^2^2"` → `"16"`). Optional `exchange` replaces `symbol` + digits (`"$10*2"` with `{ $: 100 }` → `"2000"`). Finite results are rounded to 10 decimal places before `toString()`.  |
| `calculatorInitialization(exchange)` | Returns `(expression) => calculator(expression, exchange)`.                                                                                                                                                                                                                                                                                                                                                                                      |
| `mathConverter(equation)`            | Rewrites `n*n` or `n^2` as a sum of simpler products (`"1250*1250"` → `"1500*1000+400*100+200*100+50*50"`). Unequal `*` operands, `+` and powers other than 2 (`"10^3"`) are left unchanged. Only the first product or power of two numbers is rewritten, and the text around it stays (`"1+12*12"` → `"1+14*10+2*2"`). A square that is subtracted or is an operand of `*`, `/` or `^` is left unchanged, because a sum there would change the value. Python / Rust / Go expand every power as a square and drop the text around it. Wasm follows Rust.                                                                                                                                                                                                                                                                                     |
| `toBaseN(value, radix?)`             | `Number#toString(radix)`. Default radix is **2** (`toBaseN(10)` → `"1010"`), not JavaScript's default 10. Hex digits are lowercase (`toBaseN(255, 16)` → `"ff"`). Radix outside `2`–`36` throws `RangeError`. Python `to_base_n` also defaults to 2 and takes `int` (`True` → `"1"`). Rust `umt_to_base_n` has no default radix; invalid radix returns the string `"Invalid radix"` (not `Err`). Go `ToBaseN` panics via `strconv.FormatInt` if the base is outside `2`–`36`. |
| `degToRad(degrees)` / `radToDeg(radians)` | Goes through `multiplication` / `division`, not native `*` `/`. Does **not** wrap to 0–360 (`radToDeg((5 * Math.PI) / 2)` is 450). `radToDeg(Math.PI)` is `180`; `degToRad(180)` is `Math.PI`. `NaN` / `Infinity` propagate. Python matches. Rust / Go / wasm use native float multiply (`x * 180 / PI`). |
| `gcd(x, y, ...z)`                    | Greatest common divisor. Decimals are scaled to integers then scaled back (`gcd(2.5, 1.5)` is `0.5`). `gcd(0, n)` is `abs(n)`; `gcd(0, 0)` is `0`. A leading `0` does not hide later arguments (`gcd(0, 6, 4)` is `2`). Negatives use absolute values (`gcd(-56, 48)` is `8`). Python returns a float and, when either of the first two arguments is `0`, ignores the rest (`gcd(0, 6, 4)` and `gcd(6, 0, 4)` are `6.0`). Rust `umt_gcd` / Go `GCD` are **binary integers** (Rust also has `umt_gcd_multiple` / `umt_gcd_many`; `_multiple` panics on fewer than 2 values; `umt_gcd_multiple(&[0, 6, 4])` is `2`). Wasm generates the Rust integer helpers. |
| `lcm(x, y, ...z)`                    | Least common multiple. Any `0` → `0`. Decimals are scaled like `gcd` (`lcm(0.5, 1.5)` is `1.5`). Negatives use absolute values (`lcm(-2, 3, -5)` is `30`). Python matches (`lcm(2, 3, 4)` is `12.0`). Rust `umt_lcm` / Go `LCM` are **binary integers**; Rust `umt_lcm_multiple` panics on fewer than 2 values. Wasm generates both. |
| `factorial(x)`                       | Loop from 2 through `Math.max(1, x)`: `0` / `1` / negatives → `1`; non-integers use that bound (`factorial(2.5)` is `2`, `factorial(1.5)` is `1`). IEEE `number`: `n ≥ 19` exceeds `Number.MAX_SAFE_INTEGER`. Python is `int`-typed (`x <= 1` → `1`, otherwise `math.factorial`); do not pass floats. Rust / wasm `umt_factorial` is `i32` (`13!` does not fit). Go `Factorial` takes `int` (`<= 1` including negatives → `1`). |
| `nCr(n, r)`                          | Combinations. Invalid (`n < r`, negatives) → `NaN`. `nCr(0, 0)` is `1`. Multiplicative formula with `k = min(r, n - r)` so large results stay finite when they fit in a double (`nCr(1000, 500)` is `2.7028824094543666e299`). Exceeds `Number.MAX_VALUE` → `Infinity` (`nCr(1030, 515)`). Python `n_cr` matches (`nan` / `inf`). Rust / wasm `umt_ncr` is `i32` and returns **`0`** for invalid arguments and for results that do not fit. Go `NCr` returns **`-1`** for invalid inputs. |
| `nPr(n, r)`                          | Permutations `n × (n - 1) × … × (n - r + 1)`. Invalid → `NaN`. `r === 0` → `1`. Python `n_pr` uses `math.perm` (float / `nan` / `inf` on overflow). Rust / wasm `umt_npr` is `i32` and returns `0` for invalid or overflow. Go `NPr` returns `-1` for invalid inputs. |
| `isPrime(n)`                         | `true` only for prime integers. Non-integers, `NaN`, infinities, and `n < 2` are `false` (`isPrime(7.0)` is true; `isPrime(7.5)` is false). Python `is_prime` also rejects `bool`. Go `IsPrimeNumber` is `int`-only. `isPrimeNumber` in `umt/Validate` is the integer-focused twin. |
| `factorize(n)`                       | Flat prime-factor list with multiplicity (`factorize(12)` is `[2, 2, 3]`). `0` / `1` / `-1` → `[]`. Other negatives use the absolute value (`factorize(-12)` is `[2, 2, 3]`). Python / Rust match. Wasm generates it from Rust `i32`. Go `PrimeFactorization` is this list. Go `Factorize` returns **all divisors** (`[1, 2, 3, 4, 6, 12]`). |
| `primeFactorization(n)`              | `{ number, count }` objects (`primeFactorization(12)` is `[{ number: 2, count: 2 }, { number: 3, count: 1 }]`). Empty for `n ≤ 1` including negatives (`primeFactorization(-12)` is `[]`). Python / Rust match. Wasm skips it (`Vec<PrimeFactor>`). Go has no count-object form. |

```ts
import {
  addition,
  calculator,
  calculatorInitialization,
  degToRad,
  division,
  factorial,
  factorize,
  gcd,
  isPrime,
  lcm,
  mathConverter,
  multiplication,
  nCr,
  nPr,
  primeFactorization,
  radToDeg,
  subtract,
  toBaseN,
} from "umt/Math";

addition(0.1, 0.2); // 0.3
addition(); // 0
subtract(0.3, 0.1); // 0.2
subtract(1, 0.1, 0.2); // 0.7
multiplication(0.1, 0.2, 0.3); // 0.006
multiplication(); // 1
division(0.1, 0.2); // 0.5
division(10, 3, false); // [3, 1]
calculator("1+2"); // "3"
calculator("(2+3)*4"); // "20"
calculator("2^2^2"); // "16"
calculator("1+"); // "1+"
calculator("1+2+a"); // "1+2+a"
calculator("$10*2", { $: 100 }); // "2000"
calculatorInitialization({ $: 100 })("$1"); // "100"
mathConverter("1250*1250"); // "1500*1000+400*100+200*100+50*50"
mathConverter("1+12^2"); // "1+14*10+2*2"
mathConverter("10^3"); // "10^3"
toBaseN(10); // "1010"
toBaseN(15, 16); // "f"
toBaseN(255, 16); // "ff"
radToDeg(Math.PI); // 180
degToRad(180); // 3.141592653589793
gcd(12, 18); // 6
gcd(2.5, 1.5); // 0.5
gcd(0, 6, 4); // 2
lcm(2, 3, 4); // 12
lcm(0.5, 1.5); // 1.5
factorial(5); // 120
factorial(-1); // 1
factorial(2.5); // 2
nCr(5, 2); // 10
nCr(2, 5); // NaN
nPr(5, 2); // 20
isPrime(97); // true
isPrime(91); // false
isPrime(7.5); // false
factorize(12); // [2, 2, 3]
factorize(-12); // [2, 2, 3]
factorize(0); // []
primeFactorization(12); // [{ number: 2, count: 2 }, { number: 3, count: 1 }]
primeFactorization(-12); // []
```

Wasm generates `addition` / `subtract` / `multiplication` (arrays of `f64`; empty subtract is `0`, unlike TypeScript), binary `division` (no remainder pair — `umt_division_with_remainder` is skipped), `mathConverter`, `toBaseN` / `toBinary` / `toHex` (Rust: `i64`, `"Invalid radix"` on a bad base), and `degToRad` / `radToDeg` (native float multiply). It skips `calculator` (`HashMap` exchange rates). Wasm `factorial` / `gcd` / `lcm` / `ncr` / `npr` follow Rust `i32` (`factorial(13)` and large `nCr` do not fit; invalid `nCr` / `nPr` is `0`, not `NaN`). Wasm generates `isPrime` (`f64`) and `factorize` (`i32`) and skips `primeFactorization` (`Vec<PrimeFactor>`).

## UA helpers

Coarse User-Agent labels in `umt/UA`. Python, Rust, and Go ports exist. This is not a full UA parser: there are no versions, engines, or vendor strings — only the enums below. Matching is case-insensitive. `parseUserAgent` lowercases the input, then calls the three extractors.

| Function                          | Behavior                                                                                                                                                                                                                                                                                                        |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `extractBrowserFromUserAgent(ua)` | Order: Edge (`Edg/` / `EdgA/` / `EdgiOS/` / `Edge/`) → IE (`msie` / `trident`) → Firefox (`firefox` / `fxios`) → Opera (`opr/`, returned as **`"other"`**) → Chrome (`chrome` / `crios`) → Safari → `"other"`. Safari is last because Chrome / Firefox on iOS also contain `Safari`.                                                    |
| `extractDeviceFromUserAgent(ua)`  | Order: bot (`bot` except in the phone brand Cubot / `googlebot` / `crawler` / `spider` / `robot` / `crawling`) → mobile (`iphone` / `ipod` / `webos` / `blackberry` / `iemobile` / `opera mini`) → Android with `mobile` → `"mobile"`, Android without `mobile` → `"tablet"` → iPad → desktop (`windows` / `macintosh` / `linux`) → `"other"`.  |
| `extractOsFromUserAgent(ua)`      | Order: iOS (`iphone` / `ipad` / `ipod`) → Android → macOS (`mac os x`) → Windows (`windows` / `win32`) → Linux → `"other"`. iPhone UAs that contain `like Mac OS X` are still `"ios"`. Android UAs that contain `Linux` are still `"android"`.                                                                  |
| `parseUserAgent(userAgent)`       | `{ os, browser, device }`. Googlebot is `{ os: "other", browser: "other", device: "bot" }`.                                                                                                                                                                                                                     |

```ts
import {
  extractBrowserFromUserAgent,
  extractDeviceFromUserAgent,
  extractOsFromUserAgent,
  parseUserAgent,
} from "umt/UA";

parseUserAgent(
  "Mozilla/5.0 (iPhone; CPU iPhone OS 14_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0.3 Mobile/15E148 Safari/604.1",
); // { os: "ios", browser: "safari", device: "mobile" }

extractBrowserFromUserAgent(
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/89.0.4389.90 Safari/537.36 OPR/75.0.3969.149",
); // "other" (Opera)
extractDeviceFromUserAgent(
  "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/89.0.4389.105 Safari/537.36",
); // "tablet" (no Mobile token)
extractOsFromUserAgent(
  "Mozilla/5.0 (iPhone; CPU iPhone OS 14_4 like Mac OS X) AppleWebKit/605.1.15",
); // "ios"
```

Python and Go return the same lowercase strings. Rust uses `Browser` / `Device` / `Os` enums (`as_str()` is the TypeScript label). Go wraps each field in a struct (`Browser.Name`, `OS.Name`, `Device.Type`). Wasm skips all four functions (custom enums / `UserAgentInfo`).

## Function List

### Advance

- [rangeAdvance](https://github.com/riya-amemiya/UMT/wiki/Function.rangeAdvance)

### Array

- [arraysJoin](https://github.com/riya-amemiya/UMT/wiki/Function.arraysJoin)
- [binarySearch](https://github.com/riya-amemiya/UMT/wiki/Function.binarySearch)
- [checkFlagAlignment](https://github.com/riya-amemiya/UMT/wiki/Function.checkFlagAlignment)
- [chunk](https://github.com/riya-amemiya/UMT/wiki/Function.chunk)
- [compact](https://github.com/riya-amemiya/UMT/wiki/Function.compact)
- [countBy](https://github.com/riya-amemiya/UMT/wiki/Function.countBy)
- [drop](https://github.com/riya-amemiya/UMT/wiki/Function.drop)
- [dropWhile](https://github.com/riya-amemiya/UMT/wiki/Function.dropWhile)
- [dualPivotQuickSort](https://github.com/riya-amemiya/UMT/wiki/Function.dualPivotQuickSort)
- [first](https://github.com/riya-amemiya/UMT/wiki/Function.first)
- [generateNumberArray](https://github.com/riya-amemiya/UMT/wiki/Function.generateNumberArray)
- [getArraysCommon](https://github.com/riya-amemiya/UMT/wiki/Function.getArraysCommon)
- [getArraysDiff](https://github.com/riya-amemiya/UMT/wiki/Function.getArraysDiff)
- [groupBy](https://github.com/riya-amemiya/UMT/wiki/Function.groupBy)
- [insertionSort](https://github.com/riya-amemiya/UMT/wiki/Function.insertionSort)
- [maxBy](https://github.com/riya-amemiya/UMT/wiki/Function.maxBy)
- [mergeSort](https://github.com/riya-amemiya/UMT/wiki/Function.mergeSort)
- [minBy](https://github.com/riya-amemiya/UMT/wiki/Function.minBy)
- [partition](https://github.com/riya-amemiya/UMT/wiki/Function.partition)
- [pop](https://github.com/riya-amemiya/UMT/wiki/Function.pop)
- [quickSort](https://github.com/riya-amemiya/UMT/wiki/Function.quickSort)
- [randomSelect](https://github.com/riya-amemiya/UMT/wiki/Function.randomSelect)
- [range](https://github.com/riya-amemiya/UMT/wiki/Function.range)
- [shuffle](https://github.com/riya-amemiya/UMT/wiki/Function.shuffle)
- [shuffle2DArray](https://github.com/riya-amemiya/UMT/wiki/Function.shuffle2DArray)
- [sliding](https://github.com/riya-amemiya/UMT/wiki/Function.sliding)
- [sortBy](https://github.com/riya-amemiya/UMT/wiki/Function.sortBy)
- [sum](https://github.com/riya-amemiya/UMT/wiki/Function.sum)
- [takeWhile](https://github.com/riya-amemiya/UMT/wiki/Function.takeWhile)
- [timSort](https://github.com/riya-amemiya/UMT/wiki/Function.timSort)
- [ultraNumberSort](https://github.com/riya-amemiya/UMT/wiki/Function.ultraNumberSort)
- [uniqBy](https://github.com/riya-amemiya/UMT/wiki/Function.uniqBy)
- [unique](https://github.com/riya-amemiya/UMT/wiki/Function.unique)
- [unzip](https://github.com/riya-amemiya/UMT/wiki/Function.unzip)
- [zip](https://github.com/riya-amemiya/UMT/wiki/Function.zip)
- [zipLongest](https://github.com/riya-amemiya/UMT/wiki/Function.zipLongest)

### Async

- [debounceAsync](https://github.com/riya-amemiya/UMT/wiki/Function.debounceAsync)
- [DebouncedAsyncFunction](https://github.com/riya-amemiya/UMT/wiki/Interface.DebouncedAsyncFunction)
- [defer](https://github.com/riya-amemiya/UMT/wiki/Function.defer)
- [Deferred](https://github.com/riya-amemiya/UMT/wiki/Interface.Deferred)
- [mapSeries](https://github.com/riya-amemiya/UMT/wiki/Function.mapSeries)
- [memoizeAsync](https://github.com/riya-amemiya/UMT/wiki/Function.memoizeAsync)
- [parallel](https://github.com/riya-amemiya/UMT/wiki/Function.parallel)
- [pSettled](https://github.com/riya-amemiya/UMT/wiki/Function.pSettled)
- [retry](https://github.com/riya-amemiya/UMT/wiki/Function.retry)
- [RetryOptions](https://github.com/riya-amemiya/UMT/wiki/Interface.RetryOptions)
- [SettledResult](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.SettledResult)
- [sleep](https://github.com/riya-amemiya/UMT/wiki/Function.sleep)
- [throttleAsync](https://github.com/riya-amemiya/UMT/wiki/Function.throttleAsync)
- [ThrottledAsyncFunction](https://github.com/riya-amemiya/UMT/wiki/Interface.ThrottledAsyncFunction)
- [timeout](https://github.com/riya-amemiya/UMT/wiki/Function.timeout)
- [waitFor](https://github.com/riya-amemiya/UMT/wiki/Function.waitFor)
- [WaitForOptions](https://github.com/riya-amemiya/UMT/wiki/Interface.WaitForOptions)

### Color

- [cmykToRgba](https://github.com/riya-amemiya/UMT/wiki/Function.cmykToRgba)
- [getContrastRatio](https://github.com/riya-amemiya/UMT/wiki/Function.getContrastRatio)
- [getLuminance](https://github.com/riya-amemiya/UMT/wiki/Function.getLuminance)
- [hexaToRgba](https://github.com/riya-amemiya/UMT/wiki/Function.hexaToRgba)
- [hslaToRgba](https://github.com/riya-amemiya/UMT/wiki/Function.hslaToRgba)
- [rgbaToCmyk](https://github.com/riya-amemiya/UMT/wiki/Function.rgbaToCmyk)
- [rgbaToHexA](https://github.com/riya-amemiya/UMT/wiki/Function.rgbaToHexA)
- [rgbaToHsla](https://github.com/riya-amemiya/UMT/wiki/Function.rgbaToHsla)

### Consts

- [HttpClientErrorStatus](https://github.com/riya-amemiya/UMT/wiki/Variable.HttpClientErrorStatus)
- [HttpInformationalStatus](https://github.com/riya-amemiya/UMT/wiki/Variable.HttpInformationalStatus)
- [HttpRedirectionStatus](https://github.com/riya-amemiya/UMT/wiki/Variable.HttpRedirectionStatus)
- [HttpServerErrorStatus](https://github.com/riya-amemiya/UMT/wiki/Variable.HttpServerErrorStatus)
- [HttpStatus](https://github.com/riya-amemiya/UMT/wiki/Variable.HttpStatus)
- [HttpSuccessStatus](https://github.com/riya-amemiya/UMT/wiki/Variable.HttpSuccessStatus)
- [OneDayMs](https://github.com/riya-amemiya/UMT/wiki/Variable.OneDayMs)
- [OneHourMs](https://github.com/riya-amemiya/UMT/wiki/Variable.OneHourMs)
- [OneMinuteMs](https://github.com/riya-amemiya/UMT/wiki/Variable.OneMinuteMs)
- [OneMonthMs](https://github.com/riya-amemiya/UMT/wiki/Variable.OneMonthMs)
- [OneMonthMs28](https://github.com/riya-amemiya/UMT/wiki/Variable.OneMonthMs28)
- [OneMonthMs29](https://github.com/riya-amemiya/UMT/wiki/Variable.OneMonthMs29)
- [OneMonthMs31](https://github.com/riya-amemiya/UMT/wiki/Variable.OneMonthMs31)
- [OneSecondMs](https://github.com/riya-amemiya/UMT/wiki/Variable.OneSecondMs)
- [OneWeekMs](https://github.com/riya-amemiya/UMT/wiki/Variable.OneWeekMs)
- [OneYearMs](https://github.com/riya-amemiya/UMT/wiki/Variable.OneYearMs)
- [OneYearMs366](https://github.com/riya-amemiya/UMT/wiki/Variable.OneYearMs366)

### Crypto

- [decodeBase32](https://github.com/riya-amemiya/UMT/wiki/Function.decodeBase32)
- [decodeBase32ToString](https://github.com/riya-amemiya/UMT/wiki/Function.decodeBase32ToString)
- [decodeBase58](https://github.com/riya-amemiya/UMT/wiki/Function.decodeBase58)
- [decodeBase58ToString](https://github.com/riya-amemiya/UMT/wiki/Function.decodeBase58ToString)
- [decodeHex](https://github.com/riya-amemiya/UMT/wiki/Function.decodeHex)
- [encodeBase32](https://github.com/riya-amemiya/UMT/wiki/Function.encodeBase32)
- [encodeBase58](https://github.com/riya-amemiya/UMT/wiki/Function.encodeBase58)
- [encodeHex](https://github.com/riya-amemiya/UMT/wiki/Function.encodeHex)

### DataStructure

- [Deque](https://github.com/riya-amemiya/UMT/wiki/Class.Deque)
- [LRUCache](https://github.com/riya-amemiya/UMT/wiki/Class.LRUCache)
- [PriorityQueue](https://github.com/riya-amemiya/UMT/wiki/Class.PriorityQueue)
- [TTLCache](https://github.com/riya-amemiya/UMT/wiki/Class.TTLCache)
- [TTLCacheOptions](https://github.com/riya-amemiya/UMT/wiki/Interface.TTLCacheOptions)

### Date

- [addBusinessDays](https://github.com/riya-amemiya/UMT/wiki/Function.addBusinessDays)
- [addDuration](https://github.com/riya-amemiya/UMT/wiki/Function.addDuration)
- [birthday](https://github.com/riya-amemiya/UMT/wiki/Function.birthday)
- [businessDaysBetween](https://github.com/riya-amemiya/UMT/wiki/Function.businessDaysBetween)
- [DateBoundaryUnit](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.DateBoundaryUnit)
- [DateInclusivity](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.DateInclusivity)
- [dateRange](https://github.com/riya-amemiya/UMT/wiki/Function.dateRange)
- [DayList](https://github.com/riya-amemiya/UMT/wiki/Interface.DayList)
- [dayOfWeek](https://github.com/riya-amemiya/UMT/wiki/Function.dayOfWeek)
- [daysInMonth](https://github.com/riya-amemiya/UMT/wiki/Function.daysInMonth)
- [diff](https://github.com/riya-amemiya/UMT/wiki/Function.diff)
- [DurationUnit](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.DurationUnit)
- [endOf](https://github.com/riya-amemiya/UMT/wiki/Function.endOf)
- [format](https://github.com/riya-amemiya/UMT/wiki/Function.format)
- [formatRelative](https://github.com/riya-amemiya/UMT/wiki/Function.formatRelative)
- [fromUnix](https://github.com/riya-amemiya/UMT/wiki/Function.fromUnix)
- [getDay](https://github.com/riya-amemiya/UMT/wiki/Function.getDay)
- [getQuarter](https://github.com/riya-amemiya/UMT/wiki/Function.getQuarter)
- [getTimezoneOffsetString](https://github.com/riya-amemiya/UMT/wiki/Function.getTimezoneOffsetString)
- [isAfter](https://github.com/riya-amemiya/UMT/wiki/Function.isAfter)
- [isBefore](https://github.com/riya-amemiya/UMT/wiki/Function.isBefore)
- [isBetween](https://github.com/riya-amemiya/UMT/wiki/Function.isBetween)
- [isBusinessDay](https://github.com/riya-amemiya/UMT/wiki/Function.isBusinessDay)
- [isLeapYear](https://github.com/riya-amemiya/UMT/wiki/Function.isLeapYear)
- [isSame](https://github.com/riya-amemiya/UMT/wiki/Function.isSame)
- [isSameDay](https://github.com/riya-amemiya/UMT/wiki/Function.isSameDay)
- [isWeekend](https://github.com/riya-amemiya/UMT/wiki/Function.isWeekend)
- [newDateInt](https://github.com/riya-amemiya/UMT/wiki/Function.newDateInt)
- [newDateString](https://github.com/riya-amemiya/UMT/wiki/Function.newDateString)
- [now](https://github.com/riya-amemiya/UMT/wiki/Function.now)
- [parseDate](https://github.com/riya-amemiya/UMT/wiki/Function.parseDate)
- [startOf](https://github.com/riya-amemiya/UMT/wiki/Function.startOf)
- [subBusinessDays](https://github.com/riya-amemiya/UMT/wiki/Function.subBusinessDays)
- [subDuration](https://github.com/riya-amemiya/UMT/wiki/Function.subDuration)
- [toUnix](https://github.com/riya-amemiya/UMT/wiki/Function.toUnix)
- [UnixTimeUnit](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.UnixTimeUnit)
- [weekOfYear](https://github.com/riya-amemiya/UMT/wiki/Function.weekOfYear)

### Decorator

- [addFieldRule](https://github.com/riya-amemiya/UMT/wiki/Function.addFieldRule)
- [collectRules](https://github.com/riya-amemiya/UMT/wiki/Function.collectRules)
- [FieldMeta](https://github.com/riya-amemiya/UMT/wiki/Interface.FieldMeta)
- [FieldRule](https://github.com/riya-amemiya/UMT/wiki/Interface.FieldRule)
- [getFieldMeta](https://github.com/riya-amemiya/UMT/wiki/Function.getFieldMeta)
- [IsArray](https://github.com/riya-amemiya/UMT/wiki/Function.IsArray)
- [IsBoolean](https://github.com/riya-amemiya/UMT/wiki/Function.IsBoolean)
- [IsNumber](https://github.com/riya-amemiya/UMT/wiki/Function.IsNumber)
- [IsString](https://github.com/riya-amemiya/UMT/wiki/Function.IsString)
- [LengthBetween](https://github.com/riya-amemiya/UMT/wiki/Function.LengthBetween)
- [markNullable](https://github.com/riya-amemiya/UMT/wiki/Function.markNullable)
- [markOptional](https://github.com/riya-amemiya/UMT/wiki/Function.markOptional)
- [Max](https://github.com/riya-amemiya/UMT/wiki/Function.Max)
- [Min](https://github.com/riya-amemiya/UMT/wiki/Function.Min)
- [Nullable](https://github.com/riya-amemiya/UMT/wiki/Function.Nullable)
- [Optional](https://github.com/riya-amemiya/UMT/wiki/Function.Optional)
- [Schema](https://github.com/riya-amemiya/UMT/wiki/Function.Schema)
- [storage](https://github.com/riya-amemiya/UMT/wiki/Variable.storage)
- [Validatable](https://github.com/riya-amemiya/UMT/wiki/Function.Validatable)
- [validateField](https://github.com/riya-amemiya/UMT/wiki/Function.validateField)
- [validateInstance](https://github.com/riya-amemiya/UMT/wiki/Function.validateInstance)
- [ValidationIssue](https://github.com/riya-amemiya/UMT/wiki/Interface.ValidationIssue)

### Error

- [errorFunction](https://github.com/riya-amemiya/UMT/wiki/Function.errorFunction)
- [ErrorType](https://github.com/riya-amemiya/UMT/wiki/Interface.ErrorType)
- [flatMapResult](https://github.com/riya-amemiya/UMT/wiki/Function.flatMapResult)
- [mapError](https://github.com/riya-amemiya/UMT/wiki/Function.mapError)
- [mapResult](https://github.com/riya-amemiya/UMT/wiki/Function.mapResult)
- [matchResult](https://github.com/riya-amemiya/UMT/wiki/Function.matchResult)
- [Result](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.Result)
- [safeExecute](https://github.com/riya-amemiya/UMT/wiki/Function.safeExecute)
- [safeExecuteAsync](https://github.com/riya-amemiya/UMT/wiki/Function.safeExecuteAsync)
- [successFunction](https://github.com/riya-amemiya/UMT/wiki/Function.successFunction)
- [SuccessType](https://github.com/riya-amemiya/UMT/wiki/Interface.SuccessType)
- [unwrapOr](https://github.com/riya-amemiya/UMT/wiki/Function.unwrapOr)

### Function

- [curry](https://github.com/riya-amemiya/UMT/wiki/Function.curry)
- [debounce](https://github.com/riya-amemiya/UMT/wiki/Function.debounce)
- [DebouncedFunction](https://github.com/riya-amemiya/UMT/wiki/Interface.DebouncedFunction)
- [DebounceOptions](https://github.com/riya-amemiya/UMT/wiki/Interface.DebounceOptions)
- [memoize](https://github.com/riya-amemiya/UMT/wiki/Function.memoize)
- [MemoizedFunction](https://github.com/riya-amemiya/UMT/wiki/Interface.MemoizedFunction)
- [MemoizeOptions](https://github.com/riya-amemiya/UMT/wiki/Interface.MemoizeOptions)
- [once](https://github.com/riya-amemiya/UMT/wiki/Function.once)
- [throttle](https://github.com/riya-amemiya/UMT/wiki/Function.throttle)
- [ThrottledFunction](https://github.com/riya-amemiya/UMT/wiki/Interface.ThrottledFunction)

### IP

- [cidrToLong](https://github.com/riya-amemiya/UMT/wiki/Function.cidrToLong)
- [cidrToSubnetMask](https://github.com/riya-amemiya/UMT/wiki/Function.cidrToSubnetMask)
- [getIpClass](https://github.com/riya-amemiya/UMT/wiki/Function.getIpClass)
- [getNetworkAddress](https://github.com/riya-amemiya/UMT/wiki/Function.getNetworkAddress)
- [ipToBinaryString](https://github.com/riya-amemiya/UMT/wiki/Function.ipToBinaryString)
- [ipToLong](https://github.com/riya-amemiya/UMT/wiki/Function.ipToLong)
- [isInRange](https://github.com/riya-amemiya/UMT/wiki/Function.isInRange)
- [isPrivateIp](https://github.com/riya-amemiya/UMT/wiki/Function.isPrivateIp)
- [isValidIp](https://github.com/riya-amemiya/UMT/wiki/Function.isValidIp)
- [longToIp](https://github.com/riya-amemiya/UMT/wiki/Function.longToIp)
- [parseCidr](https://github.com/riya-amemiya/UMT/wiki/Function.parseCidr)
- [subnetMaskToCidr](https://github.com/riya-amemiya/UMT/wiki/Function.subnetMaskToCidr)

### Iterator

- [lazyChunk](https://github.com/riya-amemiya/UMT/wiki/Function.lazyChunk)
- [lazyFilter](https://github.com/riya-amemiya/UMT/wiki/Function.lazyFilter)
- [lazyMap](https://github.com/riya-amemiya/UMT/wiki/Function.lazyMap)
- [lazyTake](https://github.com/riya-amemiya/UMT/wiki/Function.lazyTake)
- [lazyZip](https://github.com/riya-amemiya/UMT/wiki/Function.lazyZip)

### Map

- [groupByToMap](https://github.com/riya-amemiya/UMT/wiki/Function.groupByToMap)
- [zipToMap](https://github.com/riya-amemiya/UMT/wiki/Function.zipToMap)

### Math

- [addition](https://github.com/riya-amemiya/UMT/wiki/Function.addition)
- [average](https://github.com/riya-amemiya/UMT/wiki/Function.average)
- [bitwise](https://github.com/riya-amemiya/UMT/wiki/Function.bitwise)
- [calculator](https://github.com/riya-amemiya/UMT/wiki/Function.calculator)
- [calculatorCore](https://github.com/riya-amemiya/UMT/wiki/Function.calculatorCore)
- [calculatorInitialization](https://github.com/riya-amemiya/UMT/wiki/Function.calculatorInitialization)
- [clamp](https://github.com/riya-amemiya/UMT/wiki/Function.clamp)
- [convertCurrency](https://github.com/riya-amemiya/UMT/wiki/Function.convertCurrency)
- [correlationCoefficient](https://github.com/riya-amemiya/UMT/wiki/Function.correlationCoefficient)
- [degToRad](https://github.com/riya-amemiya/UMT/wiki/Function.degToRad)
- [deviationValue](https://github.com/riya-amemiya/UMT/wiki/Function.deviationValue)
- [division](https://github.com/riya-amemiya/UMT/wiki/Function.division)
- [factorial](https://github.com/riya-amemiya/UMT/wiki/Function.factorial)
- [factorize](https://github.com/riya-amemiya/UMT/wiki/Function.factorize)
- [flexibleNumberConversion](https://github.com/riya-amemiya/UMT/wiki/Function.flexibleNumberConversion)
- [gcd](https://github.com/riya-amemiya/UMT/wiki/Function.gcd)
- [getDecimalLength](https://github.com/riya-amemiya/UMT/wiki/Function.getDecimalLength)
- [inRange](https://github.com/riya-amemiya/UMT/wiki/Function.inRange)
- [inverseLerp](https://github.com/riya-amemiya/UMT/wiki/Function.inverseLerp)
- [isPrime](https://github.com/riya-amemiya/UMT/wiki/Function.isPrime)
- [lcm](https://github.com/riya-amemiya/UMT/wiki/Function.lcm)
- [lerp](https://github.com/riya-amemiya/UMT/wiki/Function.lerp)
- [linearCongruentialGenerator](https://github.com/riya-amemiya/UMT/wiki/Function.linearCongruentialGenerator)
- [literalExpression](https://github.com/riya-amemiya/UMT/wiki/Function.literalExpression)
- [mapRange](https://github.com/riya-amemiya/UMT/wiki/Function.mapRange)
- [mathConverter](https://github.com/riya-amemiya/UMT/wiki/Function.mathConverter)
- [mathSeparator](https://github.com/riya-amemiya/UMT/wiki/Function.mathSeparator)
- [max](https://github.com/riya-amemiya/UMT/wiki/Function.max)
- [median](https://github.com/riya-amemiya/UMT/wiki/Function.median)
- [min](https://github.com/riya-amemiya/UMT/wiki/Function.min)
- [mode](https://github.com/riya-amemiya/UMT/wiki/Function.mode)
- [multiples](https://github.com/riya-amemiya/UMT/wiki/Function.multiples)
- [multiplication](https://github.com/riya-amemiya/UMT/wiki/Function.multiplication)
- [nCr](https://github.com/riya-amemiya/UMT/wiki/Function.nCr)
- [nHr](https://github.com/riya-amemiya/UMT/wiki/Function.nHr)
- [nPr](https://github.com/riya-amemiya/UMT/wiki/Function.nPr)
- [percentile](https://github.com/riya-amemiya/UMT/wiki/Function.percentile)
- [primeFactorization](https://github.com/riya-amemiya/UMT/wiki/Function.primeFactorization)
- [quantile](https://github.com/riya-amemiya/UMT/wiki/Function.quantile)
- [quotient](https://github.com/riya-amemiya/UMT/wiki/Function.quotient)
- [radToDeg](https://github.com/riya-amemiya/UMT/wiki/Function.radToDeg)
- [random](https://github.com/riya-amemiya/UMT/wiki/Function.random)
- [reduce](https://github.com/riya-amemiya/UMT/wiki/Function.reduce)
- [repeatedTrial](https://github.com/riya-amemiya/UMT/wiki/Function.repeatedTrial)
- [roundOf](https://github.com/riya-amemiya/UMT/wiki/Function.roundOf)
- [solveEquation](https://github.com/riya-amemiya/UMT/wiki/Function.solveEquation)
- [standardDeviation](https://github.com/riya-amemiya/UMT/wiki/Function.standardDeviation)
- [subtract](https://github.com/riya-amemiya/UMT/wiki/Function.subtract)
- [sumPrecise](https://github.com/riya-amemiya/UMT/wiki/Function.sumPrecise)
- [toBaseN](https://github.com/riya-amemiya/UMT/wiki/Function.toBaseN)
- [toCelsius](https://github.com/riya-amemiya/UMT/wiki/Function.toCelsius)
- [toKelvin](https://github.com/riya-amemiya/UMT/wiki/Function.toKelvin)
- [uuidv7](https://github.com/riya-amemiya/UMT/wiki/Function.uuidv7)
- [valueSwap](https://github.com/riya-amemiya/UMT/wiki/Function.valueSwap)
- [variance](https://github.com/riya-amemiya/UMT/wiki/Function.variance)
- [xoshiro256](https://github.com/riya-amemiya/UMT/wiki/Function.xoshiro256)

### Number

- [formatBytes](https://github.com/riya-amemiya/UMT/wiki/Function.formatBytes)
- [formatNumber](https://github.com/riya-amemiya/UMT/wiki/Function.formatNumber)
- [FormatNumberOptions](https://github.com/riya-amemiya/UMT/wiki/Interface.FormatNumberOptions)
- [toOrdinal](https://github.com/riya-amemiya/UMT/wiki/Function.toOrdinal)
- [toPercentage](https://github.com/riya-amemiya/UMT/wiki/Function.toPercentage)

### Object

- [deepClone](https://github.com/riya-amemiya/UMT/wiki/Function.deepClone)
- [flattenObject](https://github.com/riya-amemiya/UMT/wiki/Function.flattenObject)
- [get](https://github.com/riya-amemiya/UMT/wiki/Function.get)
- [getObjectsCommon](https://github.com/riya-amemiya/UMT/wiki/Function.getObjectsCommon)
- [getObjectsDiff](https://github.com/riya-amemiya/UMT/wiki/Function.getObjectsDiff)
- [has](https://github.com/riya-amemiya/UMT/wiki/Function.has)
- [invert](https://github.com/riya-amemiya/UMT/wiki/Function.invert)
- [isEmpty](https://github.com/riya-amemiya/UMT/wiki/Function.isEmpty)
- [isPlainObject](https://github.com/riya-amemiya/UMT/wiki/Function.isPlainObject)
- [Iteratee](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.Iteratee)
- [IterateeFunction](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.IterateeFunction)
- [keyBy](https://github.com/riya-amemiya/UMT/wiki/Function.keyBy)
- [mapKeys](https://github.com/riya-amemiya/UMT/wiki/Function.mapKeys)
- [mapValues](https://github.com/riya-amemiya/UMT/wiki/Function.mapValues)
- [merge](https://github.com/riya-amemiya/UMT/wiki/Function.merge)
- [mergeDeep](https://github.com/riya-amemiya/UMT/wiki/Function.mergeDeep)
- [omit](https://github.com/riya-amemiya/UMT/wiki/Function.omit)
- [omitBy](https://github.com/riya-amemiya/UMT/wiki/Function.omitBy)
- [omitDeep](https://github.com/riya-amemiya/UMT/wiki/Function.omitDeep)
- [pathSegments](https://github.com/riya-amemiya/UMT/wiki/Function.pathSegments)
- [pick](https://github.com/riya-amemiya/UMT/wiki/Function.pick)
- [pickBy](https://github.com/riya-amemiya/UMT/wiki/Function.pickBy)
- [pickDeep](https://github.com/riya-amemiya/UMT/wiki/Function.pickDeep)
- [PropertyName](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.PropertyName)
- [removePrototype](https://github.com/riya-amemiya/UMT/wiki/Function.removePrototype)
- [removePrototypeDeep](https://github.com/riya-amemiya/UMT/wiki/Function.removePrototypeDeep)
- [removePrototypeMap](https://github.com/riya-amemiya/UMT/wiki/Function.removePrototypeMap)
- [removePrototypeMapDeep](https://github.com/riya-amemiya/UMT/wiki/Function.removePrototypeMapDeep)
- [set](https://github.com/riya-amemiya/UMT/wiki/Function.set)
- [unflattenObject](https://github.com/riya-amemiya/UMT/wiki/Function.unflattenObject)
- [unset](https://github.com/riya-amemiya/UMT/wiki/Function.unset)
- [update](https://github.com/riya-amemiya/UMT/wiki/Function.update)

### Pipe

- [defaultTo](https://github.com/riya-amemiya/UMT/wiki/Function.defaultTo)
- [filter](https://github.com/riya-amemiya/UMT/wiki/Function.filter)
- [find](https://github.com/riya-amemiya/UMT/wiki/Function.find)
- [flatMap](https://github.com/riya-amemiya/UMT/wiki/Function.flatMap)
- [fold](https://github.com/riya-amemiya/UMT/wiki/Function.fold)
- [join](https://github.com/riya-amemiya/UMT/wiki/Function.join)
- [replace](https://github.com/riya-amemiya/UMT/wiki/Function.replace)
- [slice](https://github.com/riya-amemiya/UMT/wiki/Function.slice)
- [split](https://github.com/riya-amemiya/UMT/wiki/Function.split)
- [toLowerCase](https://github.com/riya-amemiya/UMT/wiki/Function.toLowerCase)
- [toUpperCase](https://github.com/riya-amemiya/UMT/wiki/Function.toUpperCase)
- [transform](https://github.com/riya-amemiya/UMT/wiki/Function.transform)
- [trim](https://github.com/riya-amemiya/UMT/wiki/Function.trim)

### Predicate

- [every](https://github.com/riya-amemiya/UMT/wiki/Function.every)
- [isNotNullish](https://github.com/riya-amemiya/UMT/wiki/Function.isNotNullish)
- [isNullish](https://github.com/riya-amemiya/UMT/wiki/Function.isNullish)
- [matches](https://github.com/riya-amemiya/UMT/wiki/Function.matches)
- [not](https://github.com/riya-amemiya/UMT/wiki/Function.not)
- [some](https://github.com/riya-amemiya/UMT/wiki/Function.some)

### Random

- [randomBoolean](https://github.com/riya-amemiya/UMT/wiki/Function.randomBoolean)
- [randomChoice](https://github.com/riya-amemiya/UMT/wiki/Function.randomChoice)
- [randomFloat](https://github.com/riya-amemiya/UMT/wiki/Function.randomFloat)
- [randomInt](https://github.com/riya-amemiya/UMT/wiki/Function.randomInt)
- [randomUUID](https://github.com/riya-amemiya/UMT/wiki/Function.randomUUID)
- [seededRandom](https://github.com/riya-amemiya/UMT/wiki/Function.seededRandom)
- [weightedChoice](https://github.com/riya-amemiya/UMT/wiki/Function.weightedChoice)
- [WeightedItem](https://github.com/riya-amemiya/UMT/wiki/Interface.WeightedItem)

### Simple

- [BIRTHDAYSIMPLE](https://github.com/riya-amemiya/UMT/wiki/Variable.BIRTHDAYSIMPLE)
- [birthdaySimple](https://github.com/riya-amemiya/UMT/wiki/Variable.birthdaySimple)
- [dayOfWeekSimple](https://github.com/riya-amemiya/UMT/wiki/Function.dayOfWeekSimple)
- [deviationValueSimple](https://github.com/riya-amemiya/UMT/wiki/Function.deviationValueSimple)
- [nowSimple](https://github.com/riya-amemiya/UMT/wiki/Function.nowSimple)
- [quickSortSimple](https://github.com/riya-amemiya/UMT/wiki/Function.quickSortSimple)

### String

- [camelCase](https://github.com/riya-amemiya/UMT/wiki/Function.camelCase)
- [capitalize](https://github.com/riya-amemiya/UMT/wiki/Function.capitalize)
- [capitalizeWord](https://github.com/riya-amemiya/UMT/wiki/Function.capitalizeWord)
- [constantCase](https://github.com/riya-amemiya/UMT/wiki/Function.constantCase)
- [countOccurrences](https://github.com/riya-amemiya/UMT/wiki/Function.countOccurrences)
- [damerauLevenshteinDistance](https://github.com/riya-amemiya/UMT/wiki/Function.damerauLevenshteinDistance)
- [deburr](https://github.com/riya-amemiya/UMT/wiki/Function.deburr)
- [decodeBase64Url](https://github.com/riya-amemiya/UMT/wiki/Function.decodeBase64Url)
- [dedent](https://github.com/riya-amemiya/UMT/wiki/Function.dedent)
- [deleteSpaces](https://github.com/riya-amemiya/UMT/wiki/Function.deleteSpaces)
- [encodeBase64Url](https://github.com/riya-amemiya/UMT/wiki/Function.encodeBase64Url)
- [ensurePrefix](https://github.com/riya-amemiya/UMT/wiki/Function.ensurePrefix)
- [ensureSuffix](https://github.com/riya-amemiya/UMT/wiki/Function.ensureSuffix)
- [escapeHtml](https://github.com/riya-amemiya/UMT/wiki/Function.escapeHtml)
- [formatString](https://github.com/riya-amemiya/UMT/wiki/Function.formatString)
- [fromBase64](https://github.com/riya-amemiya/UMT/wiki/Function.fromBase64)
- [fuzzySearch](https://github.com/riya-amemiya/UMT/wiki/Function.fuzzySearch)
- [hasNoLetters](https://github.com/riya-amemiya/UMT/wiki/Function.hasNoLetters)
- [indent](https://github.com/riya-amemiya/UMT/wiki/Function.indent)
- [kebabCase](https://github.com/riya-amemiya/UMT/wiki/Function.kebabCase)
- [levenshteinDistance](https://github.com/riya-amemiya/UMT/wiki/Function.levenshteinDistance)
- [mask](https://github.com/riya-amemiya/UMT/wiki/Function.mask)
- [MaskOptions](https://github.com/riya-amemiya/UMT/wiki/Interface.MaskOptions)
- [normalizeWhitespace](https://github.com/riya-amemiya/UMT/wiki/Function.normalizeWhitespace)
- [padEnd](https://github.com/riya-amemiya/UMT/wiki/Function.padEnd)
- [padStart](https://github.com/riya-amemiya/UMT/wiki/Function.padStart)
- [pascalCase](https://github.com/riya-amemiya/UMT/wiki/Function.pascalCase)
- [randomString](https://github.com/riya-amemiya/UMT/wiki/Function.randomString)
- [randomStringInitialization](https://github.com/riya-amemiya/UMT/wiki/Function.randomStringInitialization)
- [removePrefix](https://github.com/riya-amemiya/UMT/wiki/Function.removePrefix)
- [removeSuffix](https://github.com/riya-amemiya/UMT/wiki/Function.removeSuffix)
- [reverseString](https://github.com/riya-amemiya/UMT/wiki/Function.reverseString)
- [sanitizeString](https://github.com/riya-amemiya/UMT/wiki/Function.sanitizeString)
- [sentenceCase](https://github.com/riya-amemiya/UMT/wiki/Function.sentenceCase)
- [slugify](https://github.com/riya-amemiya/UMT/wiki/Function.slugify)
- [snakeCase](https://github.com/riya-amemiya/UMT/wiki/Function.snakeCase)
- [splitByLength](https://github.com/riya-amemiya/UMT/wiki/Function.splitByLength)
- [stringSimilarity](https://github.com/riya-amemiya/UMT/wiki/Function.stringSimilarity)
- [stripAnsi](https://github.com/riya-amemiya/UMT/wiki/Function.stripAnsi)
- [stripTags](https://github.com/riya-amemiya/UMT/wiki/Function.stripTags)
- [swapCase](https://github.com/riya-amemiya/UMT/wiki/Function.swapCase)
- [titleCase](https://github.com/riya-amemiya/UMT/wiki/Function.titleCase)
- [toBase64](https://github.com/riya-amemiya/UMT/wiki/Function.toBase64)
- [toFullWidth](https://github.com/riya-amemiya/UMT/wiki/Function.toFullWidth)
- [toHalfWidth](https://github.com/riya-amemiya/UMT/wiki/Function.toHalfWidth)
- [trimCharacters](https://github.com/riya-amemiya/UMT/wiki/Function.trimCharacters)
- [trimEndCharacters](https://github.com/riya-amemiya/UMT/wiki/Function.trimEndCharacters)
- [trimStartCharacters](https://github.com/riya-amemiya/UMT/wiki/Function.trimStartCharacters)
- [truncate](https://github.com/riya-amemiya/UMT/wiki/Function.truncate)
- [truncateMiddle](https://github.com/riya-amemiya/UMT/wiki/Function.truncateMiddle)
- [uncapitalize](https://github.com/riya-amemiya/UMT/wiki/Function.uncapitalize)
- [unescapeHtml](https://github.com/riya-amemiya/UMT/wiki/Function.unescapeHtml)
- [wordCount](https://github.com/riya-amemiya/UMT/wiki/Function.wordCount)
- [words](https://github.com/riya-amemiya/UMT/wiki/Function.words)
- [wrapText](https://github.com/riya-amemiya/UMT/wiki/Function.wrapText)

### Time

- [convertTime](https://github.com/riya-amemiya/UMT/wiki/Function.convertTime)
- [formatDuration](https://github.com/riya-amemiya/UMT/wiki/Function.formatDuration)
- [normalizeTimeUnit](https://github.com/riya-amemiya/UMT/wiki/Function.normalizeTimeUnit)

### Tool

- [createPipeline](https://github.com/riya-amemiya/UMT/wiki/Function.createPipeline)
- [escapeRegExp](https://github.com/riya-amemiya/UMT/wiki/Function.escapeRegExp)
- [parseJson](https://github.com/riya-amemiya/UMT/wiki/Function.parseJson)
- [Pipe](https://github.com/riya-amemiya/UMT/wiki/Function.Pipe)
- [pipe](https://github.com/riya-amemiya/UMT/wiki/Function.pipe)
- [Pipeline](https://github.com/riya-amemiya/UMT/wiki/Interface.Pipeline)
- [unwrap](https://github.com/riya-amemiya/UMT/wiki/Function.unwrap)

### UA

- [extractBrowserFromUserAgent](https://github.com/riya-amemiya/UMT/wiki/Function.extractBrowserFromUserAgent)
- [extractDeviceFromUserAgent](https://github.com/riya-amemiya/UMT/wiki/Function.extractDeviceFromUserAgent)
- [extractOsFromUserAgent](https://github.com/riya-amemiya/UMT/wiki/Function.extractOsFromUserAgent)
- [parseUserAgent](https://github.com/riya-amemiya/UMT/wiki/Function.parseUserAgent)

### Unit

- [unitConverterInitialization](https://github.com/riya-amemiya/UMT/wiki/Function.unitConverterInitialization)

### URL

- [buildUrl](https://github.com/riya-amemiya/UMT/wiki/Function.buildUrl)
- [isAbsoluteUrl](https://github.com/riya-amemiya/UMT/wiki/Function.isAbsoluteUrl)
- [joinPath](https://github.com/riya-amemiya/UMT/wiki/Function.joinPath)
- [parseQueryString](https://github.com/riya-amemiya/UMT/wiki/Function.parseQueryString)
- [stringifyQuery](https://github.com/riya-amemiya/UMT/wiki/Function.stringifyQuery)

### Validate

- [_Types](https://github.com/riya-amemiya/UMT/wiki/TypeAlias._Types)
- [_Types2](https://github.com/riya-amemiya/UMT/wiki/TypeAlias._Types2)
- [_Types3](https://github.com/riya-amemiya/UMT/wiki/TypeAlias._Types3)
- [_ValidateType](https://github.com/riya-amemiya/UMT/wiki/TypeAlias._ValidateType)
- [_ValidateType2](https://github.com/riya-amemiya/UMT/wiki/TypeAlias._ValidateType2)
- [_ValidateType3](https://github.com/riya-amemiya/UMT/wiki/TypeAlias._ValidateType3)
- [any](https://github.com/riya-amemiya/UMT/wiki/Function.any)
- [AnyReturnType](https://github.com/riya-amemiya/UMT/wiki/Interface.AnyReturnType)
- [arrayOf](https://github.com/riya-amemiya/UMT/wiki/Function.arrayOf)
- [ArrayOfExtractValidatedType](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.ArrayOfExtractValidatedType)
- [attachStandard](https://github.com/riya-amemiya/UMT/wiki/Function.attachStandard)
- [between](https://github.com/riya-amemiya/UMT/wiki/Function.between)
- [bigint](https://github.com/riya-amemiya/UMT/wiki/Function.bigint)
- [BigIntReturnType](https://github.com/riya-amemiya/UMT/wiki/Interface.BigIntReturnType)
- [boolean](https://github.com/riya-amemiya/UMT/wiki/Function.boolean)
- [BuildTemplateLiteral](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.BuildTemplateLiteral)
- [Constructor](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.Constructor)
- [date](https://github.com/riya-amemiya/UMT/wiki/Function.date)
- [double](https://github.com/riya-amemiya/UMT/wiki/Function.double)
- [even](https://github.com/riya-amemiya/UMT/wiki/Function.even)
- [exactLength](https://github.com/riya-amemiya/UMT/wiki/Function.exactLength)
- [ExtractInput](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.ExtractInput)
- [ExtractOutput](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.ExtractOutput)
- [ExtractValidatorTag](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.ExtractValidatorTag)
- [file](https://github.com/riya-amemiya/UMT/wiki/Function.file)
- [func](https://github.com/riya-amemiya/UMT/wiki/Function.func)
- [FunctionAnyValidator](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.FunctionAnyValidator)
- [FunctionExtractValidatedType](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.FunctionExtractValidatedType)
- [FunctionReturnType](https://github.com/riya-amemiya/UMT/wiki/Interface.FunctionReturnType)
- [FunctionSchema](https://github.com/riya-amemiya/UMT/wiki/Interface.FunctionSchema)
- [FunctionValidator](https://github.com/riya-amemiya/UMT/wiki/Interface.FunctionValidator)
- [InferFunction](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.InferFunction)
- [InferInputs](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.InferInputs)
- [InferObject](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.InferObject)
- [InferOutput](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.InferOutput)
- [instanceOf](https://github.com/riya-amemiya/UMT/wiki/Function.instanceOf)
- [integer](https://github.com/riya-amemiya/UMT/wiki/Function.integer)
- [intersection](https://github.com/riya-amemiya/UMT/wiki/Function.intersection)
- [IntersectionExtractValidatedType](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.IntersectionExtractValidatedType)
- [IntersectValidatedTypes](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.IntersectValidatedTypes)
- [isArray](https://github.com/riya-amemiya/UMT/wiki/Function.isArray)
- [isBrowser](https://github.com/riya-amemiya/UMT/wiki/Function.isBrowser)
- [isBun](https://github.com/riya-amemiya/UMT/wiki/Function.isBun)
- [isDeepEqual](https://github.com/riya-amemiya/UMT/wiki/Function.isDeepEqual)
- [IsDeepEqualOptions](https://github.com/riya-amemiya/UMT/wiki/Interface.IsDeepEqualOptions)
- [isDictionaryObject](https://github.com/riya-amemiya/UMT/wiki/Function.isDictionaryObject)
- [isDouble](https://github.com/riya-amemiya/UMT/wiki/Function.isDouble)
- [isEqual](https://github.com/riya-amemiya/UMT/wiki/Function.isEqual)
- [isNode](https://github.com/riya-amemiya/UMT/wiki/Function.isNode)
- [isNodeWebkit](https://github.com/riya-amemiya/UMT/wiki/Function.isNodeWebkit)
- [isNotEmpty](https://github.com/riya-amemiya/UMT/wiki/Function.isNotEmpty)
- [isNumber](https://github.com/riya-amemiya/UMT/wiki/Function.isNumber)
- [isPerfectSquare](https://github.com/riya-amemiya/UMT/wiki/Function.isPerfectSquare)
- [isPrimeNumber](https://github.com/riya-amemiya/UMT/wiki/Function.isPrimeNumber)
- [isString](https://github.com/riya-amemiya/UMT/wiki/Function.isString)
- [isValueNaN](https://github.com/riya-amemiya/UMT/wiki/Function.isValueNaN)
- [lengthBetween](https://github.com/riya-amemiya/UMT/wiki/Function.lengthBetween)
- [literal](https://github.com/riya-amemiya/UMT/wiki/Function.literal)
- [LiteralBrand](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.LiteralBrand)
- [map](https://github.com/riya-amemiya/UMT/wiki/Function.map)
- [MapExtractValidatedType](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.MapExtractValidatedType)
- [maxLength](https://github.com/riya-amemiya/UMT/wiki/Function.maxLength)
- [maxValue](https://github.com/riya-amemiya/UMT/wiki/Function.maxValue)
- [minLength](https://github.com/riya-amemiya/UMT/wiki/Function.minLength)
- [minValue](https://github.com/riya-amemiya/UMT/wiki/Function.minValue)
- [never](https://github.com/riya-amemiya/UMT/wiki/Function.never)
- [NeverReturnType](https://github.com/riya-amemiya/UMT/wiki/Interface.NeverReturnType)
- [nullable](https://github.com/riya-amemiya/UMT/wiki/Function.nullable)
- [NullReturn](https://github.com/riya-amemiya/UMT/wiki/Interface.NullReturn)
- [number](https://github.com/riya-amemiya/UMT/wiki/Function.number)
- [numberString](https://github.com/riya-amemiya/UMT/wiki/Function.numberString)
- [object](https://github.com/riya-amemiya/UMT/wiki/Function.object)
- [ObjectShape](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.ObjectShape)
- [ObjectShapeProperties](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.ObjectShapeProperties)
- [ObjectValidator](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.ObjectValidator)
- [odd](https://github.com/riya-amemiya/UMT/wiki/Function.odd)
- [omitKeys](https://github.com/riya-amemiya/UMT/wiki/Function.omitKeys)
- [oneOf](https://github.com/riya-amemiya/UMT/wiki/Function.oneOf)
- [OneOfReturnType](https://github.com/riya-amemiya/UMT/wiki/Interface.OneOfReturnType)
- [optional](https://github.com/riya-amemiya/UMT/wiki/Function.optional)
- [OptionalKeys](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.OptionalKeys)
- [OptionalValidator](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.OptionalValidator)
- [parseEmail](https://github.com/riya-amemiya/UMT/wiki/Function.parseEmail)
- [ParseEmailLevel](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.ParseEmailLevel)
- [ParseEmailOptions](https://github.com/riya-amemiya/UMT/wiki/Interface.ParseEmailOptions)
- [partial](https://github.com/riya-amemiya/UMT/wiki/Function.partial)
- [PartialShape](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.PartialShape)
- [PartToTemplate](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.PartToTemplate)
- [pickKeys](https://github.com/riya-amemiya/UMT/wiki/Function.pickKeys)
- [prime](https://github.com/riya-amemiya/UMT/wiki/Function.prime)
- [record](https://github.com/riya-amemiya/UMT/wiki/Function.record)
- [regexMatch](https://github.com/riya-amemiya/UMT/wiki/Function.regexMatch)
- [required](https://github.com/riya-amemiya/UMT/wiki/Function.required)
- [RequiredShape](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.RequiredShape)
- [SchemaToInterface](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.SchemaToInterface)
- [SetExtractValidatedType](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.SetExtractValidatedType)
- [setOf](https://github.com/riya-amemiya/UMT/wiki/Function.setOf)
- [STANDARD_SCHEMA_VENDOR](https://github.com/riya-amemiya/UMT/wiki/Variable.STANDARD_SCHEMA_VENDOR)
- [StandardSchemaV1](https://github.com/riya-amemiya/UMT/wiki/Interface.StandardSchemaV1)
- [StandardSchemaV1FailureResult](https://github.com/riya-amemiya/UMT/wiki/Interface.StandardSchemaV1FailureResult)
- [StandardSchemaV1InferInput](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.StandardSchemaV1InferInput)
- [StandardSchemaV1InferOutput](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.StandardSchemaV1InferOutput)
- [StandardSchemaV1Issue](https://github.com/riya-amemiya/UMT/wiki/Interface.StandardSchemaV1Issue)
- [StandardSchemaV1PathSegment](https://github.com/riya-amemiya/UMT/wiki/Interface.StandardSchemaV1PathSegment)
- [StandardSchemaV1Properties](https://github.com/riya-amemiya/UMT/wiki/Interface.StandardSchemaV1Properties)
- [StandardSchemaV1Result](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.StandardSchemaV1Result)
- [StandardSchemaV1SuccessResult](https://github.com/riya-amemiya/UMT/wiki/Interface.StandardSchemaV1SuccessResult)
- [StandardSchemaV1Types](https://github.com/riya-amemiya/UMT/wiki/Interface.StandardSchemaV1Types)
- [string](https://github.com/riya-amemiya/UMT/wiki/Function.string)
- [TagToTemplate](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.TagToTemplate)
- [templateLiteral](https://github.com/riya-amemiya/UMT/wiki/Function.templateLiteral)
- [TemplateLiteralAnyValidator](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.TemplateLiteralAnyValidator)
- [TemplateLiteralPart](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.TemplateLiteralPart)
- [TemplateLiteralReturnType](https://github.com/riya-amemiya/UMT/wiki/Interface.TemplateLiteralReturnType)
- [tuple](https://github.com/riya-amemiya/UMT/wiki/Function.tuple)
- [Types](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.Types)
- [UmtValidatorResult](https://github.com/riya-amemiya/UMT/wiki/Interface.UmtValidatorResult)
- [UndefinedReturn](https://github.com/riya-amemiya/UMT/wiki/Interface.UndefinedReturn)
- [union](https://github.com/riya-amemiya/UMT/wiki/Function.union)
- [UnionExtractValidatedType](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.UnionExtractValidatedType)
- [unknown](https://github.com/riya-amemiya/UMT/wiki/Function.unknown)
- [UnknownReturnType](https://github.com/riya-amemiya/UMT/wiki/Interface.UnknownReturnType)
- [UnwrapOptional](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.UnwrapOptional)
- [url](https://github.com/riya-amemiya/UMT/wiki/Function.url)
- [uuid](https://github.com/riya-amemiya/UMT/wiki/Function.uuid)
- [ValidateCoreReturnType](https://github.com/riya-amemiya/UMT/wiki/Interface.ValidateCoreReturnType)
- [validateEmail](https://github.com/riya-amemiya/UMT/wiki/Function.validateEmail)
- [ValidateFunctionType](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.ValidateFunctionType)
- [ValidateReturnType](https://github.com/riya-amemiya/UMT/wiki/Interface.ValidateReturnType)
- [ValidateType](https://github.com/riya-amemiya/UMT/wiki/TypeAlias.ValidateType)
