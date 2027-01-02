# UMT Go

Partial Go port of TypeScript [`umt`](https://github.com/riya-amemiya/UMT/tree/main/package/main). `package/main` is the source of truth; this package mirrors many of those modules under `src/` with Go-style names. It is not a line-for-line API clone — several signatures differ (see IP helpers below).

Module path: `github.com/riya-amemiya/umt-go`. Import packages from `src/<name>` (there is no root `math` package).

```bash
go get github.com/riya-amemiya/umt-go
```

Requires Go 1.24.1 (`go.mod`). CI is `.github/workflows/go-package-ci.yml`: `make fmt` (then `git diff --exit-code`), `make check`, `make build`, and `make test`. Mergify does not currently wait for those jobs.

## Quick start

```go
package main

import (
	"fmt"

	"github.com/riya-amemiya/umt-go/src/ip"
	"github.com/riya-amemiya/umt-go/src/math"
)

func main() {
	n, err := math.Random(10) // inclusive 0..10
	if err != nil {
		panic(err)
	}
	fmt.Println(n)

	n = math.MustRandom(10, 5) // inclusive 5..10; panics on error

	long, err := ip.IpToLong("192.168.1.1")
	if err != nil {
		panic(err)
	}
	fmt.Println(long)          // 3232235777
	fmt.Println(ip.LongToIp(long)) // "192.168.1.1"
}
```

## Modules

Public code lives in `src/<package>`. Tests are `src/tests/<package>/*_test.go` and import `github.com/riya-amemiya/umt-go/src/<package>`.

| Package | Path | Examples |
| --- | --- | --- |
| `advance` | `src/advance` | `RangeAdvance` |
| `array` | `src/array` | `Chunk`, `Unique`, `UltraNumberSort`, `LevenshteinDistance` |
| `async` | `src/async` | `Sleep`, `Parallel`, `Timeout` |
| `color` | `src/color` | `HexaToRgba`, `RgbaToHsla` (see below) |
| `consts` | `src/consts` | `OneDayMs`, HTTP status maps |
| `cryptoutil` | `src/cryptoutil` | `EncodeBase32`, `DecodeBase32`, `DecodeBase58` (see below) |
| `datastructure` | `src/datastructure` | `LRUCache`, `TTLCache`, `PriorityQueue` |
| `date` | `src/date` | `StartOf`, `IsBusinessDay`, `AddDuration` |
| `errutil` | `src/errutil` | Result helpers |
| `function` | `src/function` | `Debounce`, `Memoize`, `Throttle` |
| `ip` | `src/ip` | `IpToLong`, `IsInRange`, `IsPrivateIp` |
| `iterator` | `src/iterator` | `LazyMap`, `LazyFilter`, `LazyTake` |
| `maputil` | `src/maputil` | `GroupByToMap`, `ZipToMap` |
| `math` | `src/math` | `Addition`, `Subtraction`, `Multiplication`, `Division`, `Random`, `MustRandom`, `GCD`, `LCM`, `Factorial`, `NCr`, `NPr`, `IsPrimeNumber`, `PrimeFactorization`, `Factorize`, `Calculator`, `MathConverter`, `ToBaseN`, `DegToRad`, `RadToDeg` (see below) |
| `number` | `src/number` | `FormatNumber`, `ToOrdinal` |
| `object` | `src/object` | `Get`, `DeepClone`, `FlattenObject` |
| `predicate` | `src/predicate` | `Every`, `Some`, `IsNullish` |
| `random` | `src/random` | `RandomChoice`, `SeededRandom` |
| `simple` | `src/simple` | `BirthdaySimple`, `NowSimple` |
| `str` | `src/str` | `FormatString`, `Slugify`, `StripAnsi`, `SanitizeString`, `CountOccurrences`, `Words`, `ToBase64`, `FromBase64` |
| `timeutil` | `src/timeutil` | `ConvertTime` |
| `tool` | `src/tool` | `Pipe` (data-first `any`; see below), `Unwrap`, `ParseJson`, `EscapeRegExp` |
| `ua` | `src/ua` | `ParseUserAgent`, `ExtractBrowserFromUserAgent` (see below) |
| `unit` | `src/unit` | `ToCelsius`, `ToKelvin` |
| `urlutil` | `src/urlutil` | `BuildUrl`, `ParseQueryString`, `IsAbsoluteUrl`, `JoinPath` (see below) |
| `validate` | `src/validate` | `IsNumber`, `ArrayOf`, `ParseEmail` (see below) |

Not every TypeScript helper is ported. There is no `IsBetween`, `AddBusinessDays`, `BusinessDaysBetween`, `FromUnix` / `ToUnix`, `WeekOfYear`, `GetQuarter`, `IsSame`, or `ParseDate`. There is also no `CountBy`, `Partition`, `Sliding`, `MapSeries`, `SafeExecuteAsync`, `EncodeHex` / `DecodeHex`, `EncodeBase64Url` / `DecodeBase64Url`, `IsValidIp`, `ParseCidr`, Damerau–Levenshtein, or TypeScript `umt/Pipe` operators (`filter`, `transform`, `fold`, …). `LevenshteinDistance` is in `src/array`, not `src/str`.

## Date helpers

Calendar helpers in `src/date`. Week boundaries are Sunday-start (`time.Weekday`, Sunday=0), matching TypeScript `Date#getDay()`, not ISO weeks.

| Function | Notes |
| --- | --- |
| `StartOf` / `EndOf` | `DateBoundaryUnit`: second, minute, hour, day, week, month, quarter, year. Unknown unit returns the date unchanged. `EndOf` uses millisecond `.999`. |
| `AddDuration` / `SubDuration` / `Diff` | Fixed units (`ms`, `s`, `m`, `h`, `d`, `w`) use millisecond arithmetic. `M` / `y` are calendar-aware and clamp end-of-month (Jan 31 + 1 month → Feb 28/29). |
| `IsWeekend` / `IsSameDay` / `IsBusinessDay` | Compared in each value's own location. `IsBusinessDay` is a weekday that is not a listed holiday (`IsSameDay`; time of day ignored). Saturday and Sunday are never business days. There is no `AddBusinessDays` or `BusinessDaysBetween` (TypeScript / Python / Rust have both). |
| `FormatDate` | Token formatter (`YYYY`, `MM`, `DD`, `HH`, `mm`, `ss`, `SSS`, `A` / `a`, `[text]` escapes, …). **No `Z` / `ZZ`** (TypeScript `format` and Rust `umt_format` have those). Leftover runs split like TypeScript (`"YYY"` → `"25Y"`, `"dd"` → `"55"`). Negative `YYYY` counts the sign as one of the four characters (`"-005"`); TypeScript pads after the sign (`"-0005"`). |

## String helpers

Unicode-aware helpers in `src/str`, aligned with TypeScript `package/main/src/String`.

| Function | Notes |
| --- | --- |
| `StripAnsi` | Removes CSI (colors, cursor, including C1 `U+009B`) and OSC sequences. Incomplete CSI is left unchanged. Unlike `SanitizeString`, other non-printables stay. |
| `StripTags` | Deletes HTML/XML tags, repeating until stable so `"<sc<script>ript>"` becomes `""`. |
| `Words` / `WordsWithPattern` | `Words` splits on camelCase / acronym boundaries and non-letter/number separators. Custom patterns are a separate function (`WordsWithPattern`), not an optional argument like TypeScript / Python / Rust. No matches → empty slice (not `nil`). |
| `NormalizeWhitespace` | Collapses Unicode `\s+` to a single space and trims. Unlike `DeleteSpaces`, words stay separated. |
| `DeleteSpaces` | Removes every Unicode space (`unicode.IsSpace`), including em space and ideographic space. `"Hello World"` → `"HelloWorld"`. |
| `SanitizeString` | Keeps printable ASCII (space to tilde) plus TAB / LF / CR. Drops NULL, other C0, DEL, ANSI ESC, and **all non-ASCII** (CJK, emoji, `"é"`). Unlike `StripAnsi`, CSI leftovers remain (`"\x1b[31mred\x1b[0m"` → `"[31mred[0m"`). |
| `CountOccurrences` | Non-overlapping substring count. `"aaaa"` / `"aa"` is `2`, not `3`. Empty search → `0`. |
| `UnescapeHtml` | Named entities plus decimal / hex numeric references. `&#X41;` (uppercase `X`) is left unchanged. Decodes via `rune` — it does **not** apply TypeScript's extra rejection of NULL / C0 / DEL / C1 / surrogates. |
| `EscapeHtml` | Encodes `& < > " '`. Does **not** encode backtick or `/`. TypeScript `escapeHtml` also maps backtick → `&#x60;` and `/` → `&#x2F;`. Rune scan, not a regex. |
| `ToFullWidth` | ASCII digits and letters only (`0-9A-Za-z`), each rune `+ 0xFEE0`. Punctuation and space stay (`"a-b!"` → `"ａ-ｂ!"`). |
| `ToHalfWidth` | Full-width digits and letters only (`０-９Ａ-Ｚａ-ｚ`). CJK, punctuation, and ideographic space stay. Python also converts `U+FF01`–`U+FF5E` and `U+3000`. |
| `CamelCase` | Replaces non-alphanumeric runs, then lowercases only the first rune. Does not split acronyms (`"HELLO"` → `"hELLO"`, `"XMLHttpRequest"` → `"xMLHttpRequest"`). |
| `KebabCase` | Inserts dashes on case boundaries and replaces separators. Splits acronyms (`"XMLHttpRequest"` → `"xml-http-request"`). |
| `Slugify` | Lowercase hyphenated slug. Go `\w` is ASCII, so CJK is dropped (`"Japanese: こんにちは"` → `"japanese"`), matching TypeScript / Python / Rust / wasm. Diacritics are decomposed through a **fixed Latin-1 table**, not full Unicode NFD. |
| `ToBase64` | UTF-8 → standard Base64 (`encoding/base64.StdEncoding`). Empty → `""`. `"Hello World"` → `"SGVsbG8gV29ybGQ="`. Not URL-safe. |
| `FromBase64` | `(string, error)`. Empty → `("", nil)`. **Requires padding.** Invalid Base64 → `"Invalid Base64 string"`. Invalid UTF-8 is returned as raw bytes (not an error): `"gA=="` → `"\x80"`. TypeScript `fromBase64` accepts missing padding and maps invalid UTF-8 to U+FFFD; Rust errors on invalid UTF-8. |
| `Mask` | Keeps `Start` leading and `End` trailing **runes** and fills the middle with `Char`. Zero `MaskOptions` uses `Start=1`, `End=1`, `Char="*"`. **`Start: 0` or `End: 0` also means the default `1`**, so `Mask("secret", MaskOptions{Start: 0})` is `"s****t"`, not `"*****t"`. Combining marks count separately. Invalid UTF-8 is replaced with `U+FFFD` when the string is rewritten. |
| `SplitByLength` | Chunks of `length` **runes**. Remainder stays in the last chunk. Empty → empty slice. Length `0` does **not** return (the fallback loop never advances). A negative length panics (`slice bounds out of range`). TypeScript `splitByLength` treats a length below `1` as `1`. Python raises on `0`. Rust / wasm return empty on `0`. |

```go
import "github.com/riya-amemiya/umt-go/src/str"

_ = str.StripAnsi("\x1b[31mred\x1b[0m") // "red"
_ = str.StripTags("<p>Hello <b>World</b></p>") // "Hello World"
_ = str.Words("XMLHttpRequest") // []string{"XML", "Http", "Request"}
_ = str.NormalizeWhitespace("  hello   world \t\n foo ") // "hello world foo"
_ = str.DeleteSpaces("  tab\t space ")                   // "tabspace"
_ = str.SanitizeString("\x1b[31mred\x1b[0m")             // "[31mred[0m"
_ = str.SanitizeString("日本語")                           // ""
_ = str.CountOccurrences("ababab", "ab")                  // 3
_ = str.CountOccurrences("aaaa", "aa")                    // 2
_ = str.CountOccurrences("hello", "")                     // 0
_ = str.UnescapeHtml("Tom &amp; Jerry") // "Tom & Jerry"
_ = str.EscapeHtml("<script></script>") // "&lt;script&gt;&lt;/script&gt;"
_ = str.ToFullWidth("Abc123") // "Ａｂｃ１２３"
_ = str.ToHalfWidth("ＡＢＣ１２３") // "ABC123"
_ = str.CamelCase("hello-world") // "helloWorld"
_ = str.KebabCase("XMLHttpRequest") // "xml-http-request"
_ = str.Slugify("Hello World!")  // "hello-world"
_ = str.Slugify("café")          // "cafe"
_ = str.ToBase64("Hello World")  // "SGVsbG8gV29ybGQ="
decoded, _ := str.FromBase64("SGVsbG8gV29ybGQ=") // "Hello World"
_, err := str.FromBase64("SGVsbG8gV29ybGQ")      // error: Invalid Base64 string
_ = str.Mask("secret", str.MaskOptions{})                     // "s****t"
_ = str.Mask("1234567890", str.MaskOptions{Start: 2, End: 4}) // "12****7890"
_ = str.SplitByLength("abcdefg", 3)                           // []string{"abc", "def", "g"}
```

## Color and URL helpers

| Function | Notes |
| --- | --- |
| `color.HexaToRgba` | `#` plus 3, 6, or 8 hex digits → `RGBA`. Invalid input returns an error. TypeScript `hexaToRgba` does not validate. |
| `urlutil.IsAbsoluteUrl` | RFC 3986 scheme check. Protocol-relative URLs (`"//example.com"`) are not absolute. |
| `urlutil.ParseQueryString` | Raw query or a URL. Treated as a URL only when the string contains `://`. `mailto:a@b.c?subject=Hi` stays a raw query (`"mailto:a@b.c?subject"` → `"Hi"`). TypeScript 6.0.0 reads that `mailto:` URL (`{ subject: "Hi" }`). A later `://` still switches this port into URL mode. |
| `urlutil.JoinPath` | Slash-normalizing string join, not `path.Join`. Keeps the first segment's leading `/` and the last segment's trailing `/`. Empty pieces are dropped. No `.` / `..` resolution. No segments → `""`. |
| `tool.EscapeRegExp` | Escapes `$ ( ) * + . ? [ \ ] ^ { | }`. Hyphen and `/` are not escaped. Character scan, not a regex. |

```go
import (
	"github.com/riya-amemiya/umt-go/src/color"
	"github.com/riya-amemiya/umt-go/src/tool"
	"github.com/riya-amemiya/umt-go/src/urlutil"
)

rgba, _ := color.HexaToRgba("#FF0000") // {R: 255, G: 0, B: 0, A: 1}
_ = urlutil.IsAbsoluteUrl("https://example.com") // true
_ = urlutil.IsAbsoluteUrl("//example.com")       // false
_ = urlutil.ParseQueryString("https://example.com?a=1")          // map[a:1]
_ = urlutil.ParseQueryString("mailto:a@b.c?subject=Hi")         // map[mailto:a@b.c?subject:Hi]
_ = urlutil.JoinPath("https://example.com/", "/api/", "/users") // "https://example.com/api/users"
_ = urlutil.JoinPath("a", "", "b")                             // "a/b"
_ = tool.EscapeRegExp("a.b")                                   // "a\\.b"
_ = tool.EscapeRegExp("foo-bar")                               // "foo-bar"
```

Fixed regexes in this package are compiled once with package-level `regexp.MustCompile` (`CamelCase`, `KebabCase`, `Slugify`, `UnescapeHtml`, `SanitizeString`, `HexaToRgba`, `StripAnsi` / `StripTags` / `Words`, `NormalizeWhitespace`, `IsAbsoluteUrl`, `JoinPath` slash regexes, UA extractors, calculator, `ParseEmail`, `applyFormatter` / `getValue`). Caller-built patterns (`FormatString` placeholder, `RegexMatch`, currency symbol) stay inline. `EscapeHtml`, `EscapeRegExp`, `DeleteSpaces`, `ToFullWidth`, and `ToHalfWidth` scan runes; they do not compile a regex.

## parseEmail

`ParseEmail(email)` validates at **basic** and returns `(EmailParts, error)`. `ParseEmailWithLevel(email, level)` returns `ParseEmailResult` (`Valid`, `Parts`). Level names are case-insensitive (`"RFC5322"` works). Unknown or empty level is invalid. Go has no 320-character global cap (TypeScript / Python / Rust do); `rfc2822` / `rfc5322` reject length `> 998`, `rfc5321` rejects length `> 256` or local `> 64`.

```go
import "github.com/riya-amemiya/umt-go/src/validate"

parts, _ := validate.ParseEmail("user@example.com") // {Local: "user", Domain: "example.com"}
_ = validate.ParseEmailWithLevel("user@localhost", "basic").Valid   // true
_ = validate.ParseEmailWithLevel("user@localhost", "rfc5321").Valid // false
```

## Crypto helpers

RFC 4648 Base32 in `src/cryptoutil` (alphabet `A-Z` + `2-7`, `=` padding). Encoding, not encryption.

| Function | Notes |
| --- | --- |
| `EncodeBase32` | Takes `[]byte` only (TypeScript / Python also accept a string). Empty input → `""`. `"Hello"` → `"JBSWY3DP"`. `"f"` → `"MY======"`. |
| `DecodeBase32` | Returns `([]byte, error)`. Skips `=` anywhere. **Errors** on invalid / lowercase characters (`"1A"`, `"jbswy3dp"`). TypeScript `decodeBase32` maps those to value `0` and does not throw. Uses a 256-entry lookup table filled at package init. |
| `DecodeBase32ToString` | UTF-8 string of `DecodeBase32`. |

```go
import "github.com/riya-amemiya/umt-go/src/cryptoutil"

_ = cryptoutil.EncodeBase32([]byte("Hello")) // "JBSWY3DP"
decoded, _ := cryptoutil.DecodeBase32("JBSWY3DP") // []byte("Hello")
text, _ := cryptoutil.DecodeBase32ToString("MY======") // "f"
_, err := cryptoutil.DecodeBase32("1A") // error: Invalid base32 character: 1
```

## Calculator

`math.Calculator(expression, exchange)` strips whitespace, then either solves a single-variable equation (`"x=5"` → `"5"`) or evaluates `+ - * / ^` and parentheses. Incomplete input is returned as-is (`"1+"`). `^` reduces the last pair first (`"2^2^2"` → `"16"`). `math.CalculatorInitialization(exchange)` binds the rate map. `math.MathConverter` rewrites `n*n` / `n^2`.

`math.ToBaseN(n, base)` is `strconv.FormatInt`. There is no default base (unlike TypeScript / Python radix 2). Hex digits are lowercase (`ToBaseN(255, 16)` → `"ff"`). A base outside `2`–`36` **panics** (`strconv: illegal AppendInt/FormatInt base`). Rust returns the string `"Invalid radix"` instead.

`math.DegToRad` / `math.RadToDeg` use native `*` `/` (`deg * math.Pi / 180`), not TypeScript / Python's `multiplication` / `division` helpers. They do not wrap angles. `RadToDeg(math.Pi)` is 180.

`Addition` / `Subtraction` / `Multiplication` / `Division` keep decimal results exact (`Addition(0.1, 0.2)` is `0.3`). Empty `Addition` is `0`; empty `Multiplication` is `1`; empty `Subtraction` is `0` (TypeScript `subtract()` throws). `Division` is **variadic** (`Division(10, 2, 5)` is `1`) and has no remainder mode. TypeScript / Python / Rust `division` is binary; `isFloor: false` returns `[quotient, remainder]`. Empty `Division` is `0`; a single argument is returned unchanged. Divisor `0` → `NaN`.

`GCD` / `LCM` are **binary `int`**. TypeScript / Python `gcd` / `lcm` are variadic and scale decimals. `LCM(0, 5)` is `0`. `Factorial` takes `int`; `n <= 1` (including negatives) → `1`. `NCr` / `NPr` return **`-1`** for invalid inputs (`n < r`, negatives), not `NaN`. `NCr(0, 0)` is `1`. Rust / wasm return `0` for invalid `nCr` / `nPr`.

`IsPrimeNumber` is `int`-only (`0` / `1` / negatives → `false`). TypeScript / Python `isPrime` also reject non-integers.

`PrimeFactorization` is the **flat prime-factor list** that matches TypeScript `factorize` (`PrimeFactorization(12)` is `[2, 2, 3]`). `0` / `1` / `-1` → empty. Other negatives use the absolute value (`PrimeFactorization(-12)` is `[2, 2, 3]`). TypeScript / Python / Rust `primeFactorization(-12)` is `[]` because that helper is empty for `n ≤ 1`.

`Factorize` is **not** TypeScript `factorize`. It returns every positive divisor, sorted (`Factorize(12)` is `[1, 2, 3, 4, 6, 12]`; `Factorize(1)` is `[1]`; `Factorize(0)` is empty).

`array.LevenshteinDistance` compares **runes** (Unicode code points). Identical → `0`. Empty vs `s` → rune count. Adjacent transposition is **two** edits (`"ab"` / `"ba"` is `2`). TypeScript `levenshteinDistance` compares UTF-16 code units. There is no Damerau helper.

```go
import "github.com/riya-amemiya/umt-go/src/math"

_ = math.Addition(0.1, 0.2)                          // 0.3
_ = math.Subtraction(0.3, 0.1)                       // 0.2
_ = math.Multiplication(0.1, 0.2, 0.3)               // 0.006
_ = math.Division(0.1, 0.2)                          // 0.5
_ = math.Division(10, 2, 5)                          // 1
_ = math.Calculator("1+2", nil)                      // "3"
_ = math.Calculator("$10*2", map[string]any{"$": 100}) // "2000"
_ = math.MathConverter("1250*1250")                  // "1500*1000+400*100+200*100+50*50"
_ = math.ToBaseN(10, 2)                              // "1010"
_ = math.ToBaseN(255, 16)                            // "ff"
_ = math.RadToDeg(3.141592653589793)                 // 180
_ = math.DegToRad(180)                               // 3.141592653589793
_ = math.GCD(12, 18)                                 // 6
_ = math.LCM(2, 3)                                   // 6
_ = math.Factorial(5)                                // 120
_ = math.NCr(5, 2)                                   // 10
_ = math.NCr(2, 5)                                   // -1
_ = math.IsPrimeNumber(97)                           // true
_ = math.PrimeFactorization(12)                      // [2, 2, 3]
_ = math.PrimeFactorization(-12)                     // [2, 2, 3]
_ = math.Factorize(12)                               // [1, 2, 3, 4, 6, 12]
```

```go
import "github.com/riya-amemiya/umt-go/src/array"

_ = array.LevenshteinDistance("kitten", "sitting") // 3
_ = array.LevenshteinDistance("ab", "ba")          // 2
```

## UA helpers

Coarse User-Agent labels in `src/ua`, aligned with TypeScript `package/main/src/UA`. Matching is case-insensitive (`(?i)`). `ParseUserAgent` lowercases the input, then calls the three extractors. Return values are structs, not bare strings: `BrowserInfo.Name`, `OsInfo.Name`, `DeviceInfo.Type`.

| Function | Notes |
| --- | --- |
| `ExtractBrowserFromUserAgent` | Order: Edge (`edg` / `edge`) → IE → Firefox → Opera (`opr/`, **`"other"`**) → Chrome (`chrome` / `crios`) → Safari → `"other"`. |
| `ExtractOsFromUserAgent` | iPhone / iPad / iPod → `"ios"` (checked before `mac os x`). Android is checked before `linux`. |
| `ExtractDeviceFromUserAgent` | Bots first. Android with `mobile` → `"mobile"`; Android without `mobile` → `"tablet"`. iPad is `"tablet"`. |
| `ParseUserAgent` | `UserAgentInfo{OS, Browser, Device}`. Googlebot has `Device.Type == "bot"` and OS / browser `"other"`. |

```go
import "github.com/riya-amemiya/umt-go/src/ua"

info := ua.ParseUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
// info.Browser.Name == "chrome", info.OS.Name == "windows", info.Device.Type == "desktop"
_ = ua.ExtractBrowserFromUserAgent("… Edg/120.0.0.0").Name // "edge"
_ = ua.ExtractDeviceFromUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)").Type // "bot"
```

## IP helpers

IPv4 dotted-decimal only. Unlike TypeScript, most helpers validate input. Several signatures **do not** match `package/main/src/IP`:

| Function | Go | TypeScript / Python / Rust |
| --- | --- | --- |
| `CidrToLong` | `CidrToLong("192.168.1.0/24")` → `[2]int64{start, end}` | prefix `0`–`32` → mask number |
| `IsInRange` | `IsInRange(ip, "192.168.1.0/24")` | `(ip, network, cidrPrefix)` |
| `GetNetworkAddress` | dotted string (`"192.168.1.0"`) | unsigned 32-bit number |
| `CidrToSubnetMask` | panics if prefix is outside `0`–`32` | Python/Rust return an error |
| `LongToIp` | panics if the value is outside `0..0xFFFFFFFF` | Python returns a string; Rust always returns `String` |

Other constraints (verified against `src/ip/ip.go` and `src/tests/ip/ip_test.go`):

- Leading-zero octets (`"192.168.01.1"`) are rejected.
- `SubnetMaskToCidr` requires contiguous `1` bits then `0` bits (`"255.0.255.0"` errors). TypeScript `subnetMaskToCidr` only counts set bits.
- `IsPrivateIp` is RFC 1918 only (`10/8`, `172.16/12`, `192.168/16`). Loopback and link-local are not private. Invalid input returns `false` (no error). The three `(network, mask)` pairs are a package-level `var` computed once at init, matching TypeScript / Python / Rust.
- `GetIpClass("0.0.0.0")` is `""`.
- `IpToBinaryString` packs via `IpToLong` then formats one 32-bit field (`%032b`). Invalid input (including leading-zero octets) returns an error, same as `IpToLong`.

```go
import "github.com/riya-amemiya/umt-go/src/ip"

long, _ := ip.IpToLong("192.168.1.1")           // 3232235777
_ = ip.LongToIp(3232235777)                     // "192.168.1.1"
_ = ip.CidrToSubnetMask(24)                     // "255.255.255.0"
in, _ := ip.IsInRange("192.168.1.2", "192.168.1.0/24")
net, _ := ip.GetNetworkAddress("192.168.1.1", "255.255.255.0") // "192.168.1.0"
bin, _ := ip.IpToBinaryString("192.168.0.1")
// "11000000101010000000000000000001"
```

## Pipe

`Pipe(value, fns...)` in `src/tool` is data-first with `any`. Functions run left-to-right. With no functions, **the value is returned** (`Pipe(1)` is `1`). There is no fluent `Pipe` class.

TypeScript `pipe(value)` returns a fluent `Pipe<T>`; `pipe(value, fn, ...)` matches this Go shape. Python / Rust `pipe` / `umt_pipe` are fluent-only and do not take extra functions. TypeScript `umt/Pipe` operators are not ported.

```go
import "github.com/riya-amemiya/umt-go/src/tool"

_ = tool.Pipe(1) // 1
_ = tool.Pipe(1,
	func(v any) any { return v.(int) + 1 },
	func(v any) any { return v.(int) * 2 },
) // 4
```

## Development

```bash
cd package/umt_go
make fmt      # go fmt ./...
make check    # go vet ./...
make test     # go test -v -race ./...
make build    # go build ./...
make coverage
make all      # fmt, check, test, build
```

## Versioning

Semantic Versioning via Git tags. Pin with Go modules:

```bash
go get github.com/riya-amemiya/umt-go@v1.0.0
```

## License

MIT License
