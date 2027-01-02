# Compatibility

## Supported Runtime Environments

This package supports the following runtime environments:

- Node.js 22.x, 24.x, 26.x
- Bun 1.2.x

CI uses `oven-sh/setup-bun` with `bun-version: latest` (not a pinned 1.2.x). The Node job (`.github/workflows/main-package-node.yml`) also runs 27.x with `allow-alpha: true`. Mergify waits for 22 / 24 / 26 only. Node 27 is a CI check, not a listed supported runtime.

## Toolchain (devDependencies)

`typescript` is pinned to **6.0.3** in `package/main`, `package/umt_i18n`, and `package/umt_wasm`. This is a **dev** pin, not a consumer runtime requirement.

Do not merge Dependabot bumps to TypeScript 7.x until these work:

- `typescript-eslint` 8.x currently refuses to load under TypeScript 7.0, so `bun run lint:ci` fails in `package/main`, `package/umt_i18n`, and `package/umt_wasm`.
- `package/umt_i18n` and `package/umt_wasm` still load `jest.config.ts` through Jest. `ts-node` 10.9.2 cannot parse that file under TypeScript 7.0.
- `package/main` tests are Vitest (`vitest.config.ts`, `npx vitest run` on Node 22 / 24 / 26 / 27). They no longer go through Jest. Coverage is collected from the Bun job; `src/tests/**` is excluded.

Hold `typescript` at 6.0.3 (revert the version in those three `package.json` files if Dependabot moves it). `biome` formatting-only follow-ups from the same bump are fine.

## Module format (v5 and later)

`umt` v5 and **6.0.0** are ESM-only (`"type": "module"`). The package `exports` map exposes `import` and `types` only — there is no `require` condition, and the CommonJS / Babel build was removed.

```ts
import { chunk, isBetween } from "umt";
import { isBetween as isBetweenDate } from "umt/Date";
import { filter } from "umt/Pipe";
```

```js
// No longer supported
const { chunk } = require("umt");
```

Subpath exports match source modules (`umt/Array`, `umt/Date`, `umt/Pipe`, `umt/Validate`, …). Tree-shaking follows those ESM entry points.

From **5.2.1**, the published `module/` tree rewrites relative imports with `.js` extensions (`tsc-alias --resolve-full-paths`). Node.js ESM requires that; without it, `import { chunk } from "umt"` can fail with `ERR_MODULE_NOT_FOUND` on bare relative specifiers.

`pipe` (`umt/Tool`) is overloaded in **5.3.0**: `pipe(value)` returns a fluent `Pipe<T>`; `pipe(value, fn, ...fns)` applies the functions left-to-right and returns the result. Data-first operators (`filter`, `transform`, `fold`, …) are `umt/Pipe` only. Python / Rust keep the fluent `Pipe` class and do not accept extra functions. Go `Pipe` is data-first with `any` and returns the value even with no functions. Wasm skips `umt_pipe` (generics).

Input validation is the caller's responsibility. Functions do not throw on invalid arguments unless throwing is the function's purpose (for example `unwrap`) or its JSDoc says so (`convertTime`).

`convertTime` (`umt/Time`) throws a `TypeError` for `NaN` and for a string that starts with no number (`"abc"`, `""`). A string is read up to the end of its leading number (`"2h"` is `2`). Python parses the whole string and raises `ValueError` for both kinds of text, but returns `nan` for a `nan` value. Rust / wasm `convertTimeFromStr` return `None` / `undefined` for them. Go takes a `float64` only.

IP helpers (`umt/IP`) are IPv4 only. TypeScript does not validate dotted-decimal strings; the Python and Rust ports raise / return `Err` on malformed addresses and reject non-contiguous subnet masks. `isPrivateIp` is RFC 1918 only (not loopback or link-local). TypeScript, Python, Rust, and Go hoist the three RFC 1918 `(network, mask)` pairs at module load. TypeScript `isValidIp` rejects leading-zero octets (`"192.168.01.1"`) even though `ipToLong` accepts them. Python / Rust `is_valid_ip` matches `ip_to_long` (both reject leading zeros). `parseCidr` clears host bits (`"192.168.1.130/25"` → `"192.168.1.128"`); a string without `/` is an error in all three, but only Python / Rust validate the address and the prefix length.

`decodeBase32` (`umt/Crypto`) is RFC 4648 (`A-Z` + `2-7`). It skips `=` anywhere and, in TypeScript, maps invalid / lowercase characters to value `0` instead of throwing (`"1A"` → `[0]`). Python / Rust / Go error on those inputs. Wasm skips encode (generic) and decode (`Result`).

`toBase64` / `fromBase64` (`umt/String`) are standard Base64 (`A-Za-z0-9+/`, `=` padding), not URL-safe. Empty input is `""`. TypeScript `fromBase64` uses `atob` then `TextDecoder`: missing padding is accepted (`"SGVsbG8gV29ybGQ"` → `"Hello World"`); ASCII whitespace is ignored; other invalid characters throw `InvalidCharacterError`; invalid UTF-8 becomes U+FFFD (`"gA=="` → `"�"`). Python / Rust / Go require padding and error on invalid Base64. Rust also returns `Err` on invalid UTF-8; Go returns the decoded bytes even when they are not valid UTF-8. Wasm generates both from Rust (`fromBase64` is a `Result`).

`encodeBase64Url` / `decodeBase64Url` (`umt/String`) are RFC 4648 section 5 (`-` `_`). Encode never emits `=` padding (`"Hello World"` → `"SGVsbG8gV29ybGQ"`). Decode accepts padding. TypeScript drops ASCII whitespace (`"Zg\n"` → `"f"`), rewrites to standard Base64 then `fromBase64`. Python / Rust require the URL-safe alphabet and error on invalid input, whitespace included; Rust also errors on invalid UTF-8. Wasm generates both from Rust. Go has neither.

`encodeHex` / `decodeHex` (`umt/Crypto`) are lowercase hex, two digits per byte. Empty encode is `""`. `"Hello"` → `"48656c6c6f"`. TypeScript `decodeHex` does not validate: odd length drops the last character (`"abc"` → `[171]`); non-hex pairs become `0` (`"zz"` → `[0]`). Python / Rust error. Wasm skips both (generic encode, `Result` decode). Go has neither.

`toBaseN` (`umt/Math`) defaults to radix **2** (`toBaseN(10)` → `"1010"`). A radix outside `2`–`36` throws `RangeError` in TypeScript. Python `to_base_n` also defaults to 2. Rust `umt_to_base_n` returns the string `"Invalid radix"`. Go `ToBaseN` panics. Wasm `toBaseN` follows Rust.

`degToRad` / `radToDeg` (`umt/Math`) in TypeScript and Python go through `multiplication` / `division`, not native `*` `/`. They do not wrap angles to 0–360. `radToDeg(Math.PI)` is `180`; `NaN` / `Infinity` propagate. Rust, Go, and wasm use native float multiply (`x * 180 / PI`).

`addition` / `subtract` / `multiplication` (`umt/Math`) keep decimal sums exact (`addition(0.1, 0.2)` is `0.3`). Empty `addition` is `0`; empty `multiplication` is `1`. TypeScript `subtract()` with no arguments throws a `TypeError`; Python `subtraction()`, Rust `umt_subtract(&[])`, and Go `Subtraction()` return `0`. `division(x, y, isFloor?)` is binary in TypeScript / Python / Rust / wasm. `isFloor: false` returns `[quotient, remainder]` of the decimal-stripped integers (`division(10, 3, false)` → `[3, 1]`; `division(1.5, 0.7, false)` → `[2, 1]`). Divisor `0` → `NaN`. Go `Division` is variadic (`Division(10, 2, 5)` is `1`) and has no remainder mode.

`countOccurrences` (`umt/String`) is non-overlapping (`"aaaa"` / `"aa"` → `2`). Empty search → `0`. Python `count_occurrences`, Rust `umt_count_occurrences`, Go `CountOccurrences`, and wasm match. Native Python `str.count("")` is length+1; the port special-cases empty to `0`.

`gcd` / `lcm` (`umt/Math`) are variadic and scale decimals (`gcd(2.5, 1.5)` is `0.5`; `lcm(0.5, 1.5)` is `1.5`). Any `0` argument makes `lcm` return `0`. TypeScript `gcd(0, 6, 4)` is `2`: a `0` does not hide later arguments. Python returns a float and, when either of the first two arguments is `0`, ignores the rest (`gcd(0, 6, 4)` and `gcd(6, 0, 4)` are `6.0`; `gcd(6, 4, 0)` is `2.0`). Rust `umt_gcd` / `umt_lcm` and Go `GCD` / `LCM` are binary integers. Rust `umt_gcd_multiple(&[0, 6, 4])` is `2`. Rust `umt_gcd_multiple` / `umt_lcm_multiple` panic on fewer than 2 values.

`factorial` (`umt/Math`) returns `1` for `x <= 1` (including negatives). TypeScript uses IEEE `number` and loops through `Math.max(1, x)`, so `factorial(2.5)` is `2`; `n ≥ 19` exceeds `Number.MAX_SAFE_INTEGER`. Python is `int`-typed (`x <= 1` → `1`, otherwise `math.factorial`); floats are not accepted. Rust / wasm `umt_factorial` is `i32` (`13!` does not fit). Go `Factorial` takes `int`.

`nCr` / `nPr` (`umt/Math`) return `NaN` for invalid arguments (`n < r`, negatives). `nCr(0, 0)` is `1`. Large `nCr` stays finite when it fits in a double (`nCr(1000, 500)` is `2.7028824094543666e299`) and becomes `Infinity` beyond `Number.MAX_VALUE`. Python matches (`nan` / `inf`). Rust / wasm return `0` for invalid arguments and for `i32` overflow. Go `NCr` / `NPr` return `-1` for invalid inputs.

`isPrime` (`umt/Math`) is false for non-integers, `NaN`, infinities, and `n < 2` (`isPrime(7.0)` is true; `isPrime(7.5)` is false). `isPrimeNumber` (`umt/Validate`) is the integer-focused twin. Python `is_prime` also rejects `bool`. Go `IsPrimeNumber` is `int`-only.

`factorize` (`umt/Math`) is a flat prime-factor list with multiplicity (`factorize(12)` is `[2, 2, 3]`). `0` / `1` / `-1` → `[]`. Other negatives use the absolute value (`factorize(-12)` is `[2, 2, 3]`). Python / Rust match. Wasm generates `factorize` from Rust `i32`. Go `PrimeFactorization` is this flat list and also uses the absolute value. Go `Factorize` is **not** that function: it returns all positive divisors (`Factorize(12)` is `[1, 2, 3, 4, 6, 12]`).

`primeFactorization` (`umt/Math`) returns `{ number, count }` (`primeFactorization(12)` is `[{ number: 2, count: 2 }, { number: 3, count: 1 }]`). Empty for `n ≤ 1` including negatives (`primeFactorization(-12)` is `[]`). Python / Rust match. Wasm skips it (`Vec<PrimeFactor>`). Go has no count-object form.

`levenshteinDistance` / `damerauLevenshteinDistance` (`umt/String`) are case-sensitive. Adjacent transposition is 2 edits for Levenshtein and 1 for Damerau (`"ab"` / `"ba"`). Damerau is restricted optimal string alignment (`"ca"` / `"abc"` is `3`). TypeScript counts UTF-16 code units (`"😀x"` / `"x😀"` is `2` for Damerau). Python / Rust / Go Levenshtein count Unicode scalars (`"😀x"` / `"x😀"` is `1` for Damerau in Python / Rust). Go `LevenshteinDistance` is in `src/array`; there is no Go Damerau helper. Wasm follows Rust scalars.

`hexaToRgba` (`umt/Color`) does not validate in TypeScript (malformed input can yield `NaN` components). Python, Rust, and Go require `#` plus 3, 6, or 8 hex digits.

`unescapeHtml` (`umt/String`) in TypeScript leaves dangerous numeric character references unchanged: NULL (`0`), C0 controls except TAB / LF / CR, DEL (`127`), C1 (`128`–`159`), surrogates (`0xD800`–`0xDFFF`), and values above `0x10FFFF`. Python / Rust / Go decode numeric entities through the language code-point APIs and do not apply those extra filters.

`escapeHtml` (`umt/String`) in TypeScript also encodes backtick (`&#x60;`) and `/` (`&#x2F;`). Python `escape_html`, Rust `umt_escape_html`, and Go `EscapeHtml` encode only `& < > " '`.

`toFullWidth` (`umt/String`) converts ASCII digits and letters only (`[0-9A-Za-z]`, `+ 0xFEE0`). Ports match. `toHalfWidth` in TypeScript / Rust / Go converts full-width digits and letters only (`０-９Ａ-Ｚａ-ｚ`). Python `to_half_width` also maps `U+FF01`–`U+FF5E` (full-width punctuation) and ideographic space `U+3000` → `" "`.

`words` (`umt/String`) and the case functions built on it (`snakeCase`, `constantCase`, `pascalCase`, `titleCase`, `sentenceCase`, `wordCount`) keep combining marks with the letter or number before them in TypeScript (`"cafe\u0301"` is one word). Python, Rust, and Go split at combining marks and drop them.

`camelCase` (`umt/String`) keeps ASCII letters and digits only, like `kebabCase`. TypeScript and Go drop a trailing `"-ß"` (`"a-ß"` → `"a"`). Python, Rust, and wasm uppercase it (`"aSS"`).

`formatString` (`umt/String`) passes quoted formatter arguments on unchanged in TypeScript (`{n:plural(" item"," items")}` keeps the spaces, `""` is the empty string). Python, Rust, wasm, and Go trim them and turn an empty one into a space. Unquoted arguments are trimmed everywhere.

`slugify` (`umt/String`) keeps ASCII letters and digits only, so CJK is dropped (`"Japanese: こんにちは"` → `"japanese"`). TypeScript, Python, Rust, and wasm match. Go `Slugify` also drops CJK but decomposes only a fixed Latin-1 table instead of full Unicode NFD.

`parseEmail` (`umt/Validate`) rejects strings longer than 320 UTF-16 code units before the RFC regex. Python and Rust apply the same 320-unit cap. Rust `umt_parse_email` uses the matching regex for every level (`Rfc822` and `Rfc5322` included). Go `ParseEmail` is basic-only and returns an error; `ParseEmailWithLevel` applies 998 / 256 limits on some RFC levels.

`mathConverter("1250*1250")` is `"1500*1000+400*100+200*100+50*50"` in TypeScript, Rust, and Go. Python `math_converter` emits float terms (`"1500.0*1000+400.0*100+200.0*100+50*50"`). TypeScript expands only the exponent 2 (`"10^3"` is unchanged), keeps the text around the square (`"1+12*12"` → `"1+14*10+2*2"`), and leaves a square unchanged where a sum would change the value (`"1-12*12"`). Python, Rust, Go, and wasm expand every power as a square and return only the expansion (`"10^3"` → `"10*10+0*0"`, `"1+12*12"` → `"14*10+2*2"`; float terms in Python).

`literalExpression` / `calculator` (`umt/Math`) in TypeScript return an equation with an empty side unchanged (`"x="`, `"=5"`, `"="`). The ports do not check for an empty side (`"x="` is `""`).

`solveEquation` (`umt/Math`) in TypeScript and Python does not change its arguments. Rust `umt_solve_equation` takes `&mut` arguments and overwrites them.

UA helpers (`umt/UA`) return coarse labels, not a full parser. Opera (`OPR/`) is `"other"`. Android without a `mobile` token is `"tablet"`. iPhone / iPad / iPod are `"ios"` even when the string contains `like Mac OS X`. Wasm skips the four UA functions (custom enums). Go wraps each field in a struct (`Browser.Name`, `OS.Name`, `Device.Type`).

`sanitizeString` (`umt/String`) keeps printable ASCII plus TAB / LF / CR. It drops CJK, emoji, and accented letters (`"héllo"` → `"hllo"`, `"日本語"` → `""`). It is not `stripAnsi`: ESC bytes are removed but CSI leftovers remain (`"\u001B[31mred\u001B[0m"` → `"[31mred[0m"`). Ports match this ASCII filter.

`joinPath` (`umt/URL`) is a slash-normalizing string join. It does not resolve `.` / `..` and does not use OS separators. Leading `/` is kept only on the first segment; trailing `/` only on the last. Empty segments are dropped. Wasm `joinPath` takes an array of strings, not rest arguments.

`format` (`umt/Date`) splits leftover token runs (`"YYY"` → `"25Y"`, `"dd"` → `"55"` for 2025-04-04). `YYYY` pads after the sign (`"-0005"`); `YY` is the last two digits (`"05"` for years 5 and -5). Python `date_format` is the port: a naive `datetime` uses the process local offset; `"YYY"` / `"dd"` stay unchanged; `YY` for year 5 is `"5"`; `datetime` has no year 0 or negative years. Rust `umt_format` takes an explicit offset and writes `YYYY` as `"-005"` and `YY` as `"5"` for year 5. Go `FormatDate` has no `Z` / `ZZ` and writes negative `YYYY` as `"-005"`.

`mask` / `splitByLength` (`umt/String`) count Unicode code points, not UTF-16 units and not grapheme clusters (a combining mark is its own unit). TypeScript `mask("secret", { start: 0 })` is `"*****t"`; Go `Mask` treats `Start` / `End` `0` as the default `1`. TypeScript `splitByLength("abc", 0)` is `["a", "b", "c"]`. Python `split_by_length` raises `ValueError` on `0` and returns `[]` on a negative length. Rust / wasm `splitByLength(..., 0)` is empty. Go `SplitByLength` panics on a negative length and does not return on `0`. Wasm skips `mask` (`MaskOptions`).

`parseQueryString` (`umt/URL`) accepts a raw query or a URL. TypeScript reads hierarchical URLs (`scheme://…`) and opaque URLs whose `?` comes before any `=` or `&` (`mailto:a@b.c?subject=Hi` → `{ subject: "Hi" }`). `"time:start=why?"` stays a raw query (`{ "time:start": "why?" }`) because `=` comes first. `http:` / `https:` / `ws:` / `wss:` / `ftp:` without a host stay a raw query. Python / Rust / Go treat the input as a URL only when it contains `://`, so `mailto:a@b.c?subject=Hi` becomes `{ "mailto:a@b.c?subject": "Hi" }`. A `://` later in the string still switches those ports into URL mode (`mailto:a@b.c?body=https://x.y` → `{ body: "https://x.y" }`).

`escapeRegExp` (`umt/Tool`) does not escape `-` or `/`. Wasm's generated name is `escapeRegexp` (lowercase `p`); TypeScript and Go use `escapeRegExp` / `EscapeRegExp`.

`addBusinessDays` / `businessDaysBetween` (`umt/Date`) use `isBusinessDay` (weekday, not a listed holiday). Holidays are compared by local calendar day (`isSameDay`). The start day is excluded and the end day is included. Weekend holidays and duplicate calendar days do not extra-count; a holiday on `start` is ignored, a holiday on `end` is subtracted. `addBusinessDays` preserves the time of day; `businessDaysBetween` ignores it. Neither counts a day that the local time zone skipped, such as 2011-12-30 in Samoa. Python / Rust match, except that they work without a time zone and count such a day. Go has `IsBusinessDay` / `IsWeekend` / `IsSameDay` but not `AddBusinessDays` / `BusinessDaysBetween`. Wasm skips the `DateTime<Utc>` helpers.

## umt 6.0.0

`umt` 6.0.0 publishes corrected results from 5.3.1. No export was added or removed. ESM import is unchanged. Upgrade when a call below is part of your code; some now throw or return a different value.

Calls that throw in TypeScript:

| Call | 6.0.0 |
| --- | --- |
| `parseCidr("192.168.1.1")` / `parseCidr("")` | `TypeError: Invalid CIDR notation` |
| `subtract()` | `TypeError: subtract requires at least one number` |
| `convertTime("abc", "h", "m")`, also `""` and `NaN` | `TypeError: Invalid value in convertTime` |
| `weightedChoice([{ value: "a", weight: 0 }])` | `TypeError: weightedChoice needs an item with a positive weight` |
| `getObjectsDiff(null)` / `getObjectsCommon(null)` | `TypeError` |

Calls that return a different value:

| Call | 6.0.0 |
| --- | --- |
| `gcd(0, 6, 4)` | `2` (Python still returns `6.0`) |
| `calculator("1+2+a")` | `"1+2+a"` |
| `parseQueryString("mailto:a@b.c?subject=Hi")` | `{ subject: "Hi" }` |
| `division(13.158716331236064, 44)` | `0.29906173480081966` |

Rust `umt_gcd_multiple(&[0, 6, 4])` is `2`, matching TypeScript. Python still returns `6.0`. `parseQueryString` in Python / Rust / Go still treats a string as a URL only when it contains `://`. Date, String, Object, and Validate notes that already landed in the README stay there (`format`, `fromUnix`, `camelCase`, `words`, …).

## Versioning

This package follows [Semantic Versioning (SemVer)](https://semver.org/):

- **MAJOR** version: Breaking changes that may require code updates
- **MINOR** version: New features that are backward compatible
- **PATCH** version: Bug fixes that are backward compatible

Backward compatibility is maintained within the same major version.
