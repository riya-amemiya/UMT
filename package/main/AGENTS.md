# AGENTS.md

**Don't use Node.js**: This project is built with Bun, a modern JavaScript runtime. Do not use Node.js for development or testing.

## Project Overview

UMT (Utility Module Toolkit) is a TypeScript utility library organized into functional modules. It's a zero-dependency library that exports individual utility functions grouped by category (Array, Math, String, Date, etc.).

## Build/Test/Lint Commands

- Build: `bun run build` (TypeScript compilation with path alias resolution)
- Lint: `bun run lint` (ESLint + Biome + TypeScript type checking)
- Test all: `bun run test` (Vitest with coverage)
- Test single file: `make test VITEST_ARGS=src/tests/unit/path/to/test.test.ts` (`bun run test <path>` is ignored by Make)
- Mutation test: `bun run test:mutation` (StrykerJS, `stryker.config.json`, report in `reports/mutation/`). `main-package-mutation.yml` runs it once a day on `main`, not on pull requests, and fails when a mutant is not detected. A subset is `make test-mutation STRYKER_ARGS="--mutate 'src/Math/*.ts'"`
- Format: `bun run format` (Biome formatter)
- JS Run: `bun run <fileName.js>` (Run JavaScript files directly with Bun)

## Architecture & Module Organization

### Source Structure (`/src/`)

- **Modular design**: Each directory is a functional module (`Array/`, `Math/`, `String/`, etc.)
- **Barrel exports**: Each module has an `index.ts` that re-exports all functions
- **Type definitions**: Shared types in `/src/types/` with path alias `$/*`
- **Main export**: `/src/index.ts` exports all modules using barrel pattern

### Test Structure (`/src/tests/`)

- **Unit tests**: `/unit/` - mirrors source structure, tests individual functions
- **Type tests**: `/unit/types/` - mirrors `src/types/`. Every `src/types` export has a compile-time assignability test. Add a matching file when adding a type.
- **Integration tests**: `/integration/` - tests cross-module functionality
- **Benchmarks**: `/benchmark/` - performance testing for array sorting algorithms

### Key Path Aliases

- `@/*` → `src/*` (internal imports)
- `$/*` → `src/types/*` (type imports)

## Code Style Guidelines

- **File naming**: `camelCase` or `PascalCase` (enforced by ESLint unicorn plugin)
- **Imports**: Ordered by builtin → external → internal → parent → sibling → index (auto-sorted by ESLint)
- **Formatting**:
  - Indentation: 2 spaces
  - Line width: 80 characters
  - No default exports (enforced by Biome `noDefaultExport`)
- **TypeScript**:
  - Strict mode enabled with all strict flags
  - Path aliases must be resolved with `tsc-alias` after compilation
  - Consistent array type notation (`T[]` preferred over `Array<T>`)
- **Error handling**:
  - Use descriptive error messages (enforced by Biome `useErrorMessage`)
  - Throw only Error objects (enforced by Biome `useThrowOnlyError`)

## Development Notes

- **Runtime**: Uses Bun for development, but outputs standard ES modules
- **Build target**: ESNext with ESM modules, compiled to `./module/`
- **No dependencies**: Main package is dependency-free (dev dependencies only)
- **Testing framework**: Vitest (`vitest.config.ts`, globals enabled; use `vi` for mocks and fake timers). `isolate: false` runs many test files in one worker, so restore every spy, fake timer, `TZ` stub and patched global in `afterEach` or `finally`, where a failing assertion cannot skip it
- **Coverage**: Enabled by default, excludes environment detection utilities (`isBrowser`, `isNode`, `isBun`, `isNodeWebkit`) and `src/tests/benchmark/**`
- **TypeScript pin**: Keep `typescript` at 6.0.3. TypeScript 7.x breaks `typescript-eslint` (`lint:ci`). i18n / wasm still load `jest.config.ts` through Jest. This package's tests are Vitest (see `COMPATIBILITY.md`).
- **Standard Schema**: Validate factories attach `~standard` (`vendor: "umt"`). `@Schema` in Decorator accepts any Standard Schema V1 validator; async `validate` is a failure. `@Validatable` throws after the wrapped constructor.
- **Array / Async**: Python and Rust port `countBy`, `partition`, `sliding`, and `mapSeries`. Python also has `safe_execute_async`. Rust `umt_map_series` is synchronous (`Result`). Go has none of these. `sliding` omits incomplete windows; `mapSeries` is strictly sequential and rejects on the first failure.
- **String / Color / URL / Tool**: `camelCase` keeps ASCII letters and digits only and lowercases only the first character (no acronym split). TypeScript `words` keeps combining marks; ports split at them. TypeScript `formatString` keeps quoted arguments unchanged; ports trim them. TypeScript `unescapeHtml` rejects dangerous numeric references; ports do not. TypeScript `escapeHtml` also encodes backtick and `/`; Python / Rust / Go encode only `& < > " '`. `toFullWidth` is ASCII alnum only. TypeScript / Rust / Go `toHalfWidth` is full-width alnum only; Python also converts `U+FF01`–`U+FF5E` and `U+3000`. TypeScript `hexaToRgba` does not validate; ports require `#` plus 3/6/8 hex digits. Python `date_format` is the port of Date `format` (naive `datetime` uses the process local offset; leftover runs such as `"YYY"` / `"dd"` stay unchanged; `YY` for year 5 is `"5"`). Rust `umt_format` takes an explicit offset; Go `FormatDate` has no `Z` / `ZZ`. `mask` / `splitByLength` count Unicode code points. TypeScript `splitByLength` treats a length below 1 as 1; Python raises on `0`; Rust returns `[]` on `0`; Go panics on a negative length and does not return on `0`. Go `Mask` treats `Start` / `End` `0` as the default `1`. `parseDate` is in TypeScript / Python / Rust (`None` on failure in the ports; Invalid Date in TypeScript). TypeScript / Python / Rust / wasm `slugify` drop CJK (`"japanese"`); Go also drops CJK but uses a Latin-1 NFD table. `sanitizeString` is ASCII-only (CJK / emoji dropped) and is not `stripAnsi` (ESC gone, CSI leftovers remain). `deleteSpaces` removes every Unicode `\s`. `joinPath` is a slash join, not `path.join` (no `.` / `..`). `escapeRegExp` does not escape `-` or `/`; wasm is `escapeRegexp`. `parseEmail` requires `{ email, options: { level } }` and rejects length `> 320` UTF-16 code units (Python and Rust match; Rust uses the real Rfc822 / Rfc5322 regexes). `calculator("x=5")` is `"5"`; incomplete expressions stay as-is; `^` reduces the last pair first. TypeScript / Python / Rust / Go `isPrivateIp` hoist the three RFC 1918 `(network, mask)` pairs at module load. `toBase64` / `fromBase64` are standard Base64, not URL-safe. TypeScript `fromBase64` uses `atob` + `TextDecoder` (missing padding accepted; invalid UTF-8 → U+FFFD). Python / Rust / Go require padding and error on invalid Base64. Rust errors on invalid UTF-8; Go returns the raw bytes. `encodeBase64Url` has no padding; `decodeBase64Url` accepts padding; TypeScript also ignores ASCII whitespace. TypeScript `decodeHex` does not validate (odd length truncates; non-hex → `0`); Python / Rust error. TypeScript `isValidIp` rejects leading zeros even though `ipToLong` accepts them.
- **Crypto / Math**: RFC 4648 Base32. TypeScript `decodeBase32` maps invalid / lowercase characters to `0` (does not throw). Python / Rust / Go error. TypeScript / Rust / Go decode with a 256-entry lookup table; Python still uses `str.find`. `toBaseN` defaults to radix 2; a radix outside `2`–`36` throws `RangeError` in TypeScript, returns `"Invalid radix"` in Rust / wasm, and panics in Go. `degToRad` / `radToDeg` use `multiplication` / `division` in TypeScript / Python (not native `*` `/`) and do not wrap angles. Rust / Go / wasm use native float multiply. `addition()` is `0`; `multiplication()` is `1`; empty `subtract()` throws. `division` is binary; `isFloor: false` returns `[quotient, remainder]` of the decimal-stripped integers. Go `Division` is variadic. `countOccurrences` is non-overlapping; empty search → `0`. `gcd` / `lcm` scale decimals (any `0` → `lcm` is `0`). `factorial` loops through `Math.max(1, x)` (`2.5` → `2`; `n ≥ 19` is not a safe integer). Python `factorial` is `int` (`math.factorial` for `x > 1`). Rust / wasm `factorial` is `i32`. `nCr` / `nPr` return `NaN` when invalid; Python matches; Rust / wasm return `0`; Go returns `-1`. `isPrime` is false for non-integers and `n < 2`. `factorize` is a flat prime-factor list (`0` / `1` / `-1` → `[]`; other negatives use `abs`). `primeFactorization` returns `{ number, count }` and is empty for `n ≤ 1` including negatives. Go `Factorize` is all divisors; Go `PrimeFactorization` is the flat list. `levenshteinDistance` / `damerauLevenshteinDistance` are UTF-16 units in TypeScript (Python / Rust / Go Levenshtein use scalars). Damerau is restricted OSA.
- **Pipe**: `pipe(value)` returns `Pipe<T>`; `pipe(value, fn, ...)` applies functions left-to-right (TypeScript 5.3.0). Operators in `src/Pipe` (`filter`, `transform`, `fold`, `defaultTo`, …) are TypeScript-only. Python / Rust stay fluent-only. Go `Pipe` is data-first `any`. Wasm skips `umt_pipe`. `trim` / `toLowerCase` / `toUpperCase` are zero-arg factories (`trim()`). `replace` with a string pattern replaces the first match only. `transform` maps arrays and applies to non-arrays; the mapped function receives the element only.
- **Date**: `isBusinessDay` is a weekday that is not a listed holiday (`isSameDay`). `addBusinessDays` does not count the start date and preserves the time of day. `businessDaysBetween` is start excluded / end included, ignores time of day, and is the inverse when `end` is a business day. Neither counts a day that the local time zone skipped (Python / Rust have no time zone and count it). `fromUnix` rounds to the nearest millisecond (Rust cuts, Python keeps microseconds). `format` pads `YYYY` after the sign (`"-0005"`); Rust / Go give `"-005"`. Weekend holidays, the start date, dates outside the open-closed range, and duplicate calendar days do not extra-count. Python / Rust match. Go has `IsBusinessDay` only. Wasm skips `DateTime<Utc>` helpers.
- **parseDate**: Cache compiled format matchers in a `Map` keyed by format string. Python / Rust cache the token regex the same way. Do not rebuild the matcher on every call.
- **Build**: `tsc` then `tsc-alias --resolve-full-paths` so `module/` relative imports have `.js` extensions (Node ESM).
- **Lint**: Keep `unicorn/no-new-array` and `unicorn/prefer-spread` off. `new Array(n)` / `new Uint8Array(n)` are the pre-sized-buffer path (`fromBase64`, `decodeBase32`, `encodeBase32`, `encodeHex`, `decodeHex`, `toFullWidth` / `toHalfWidth` tables); `--fix` rewrites them slower. Keep `unicorn/prefer-options-parameter` off (unicorn 81 recommended).
- **UA**: Coarse labels only. Opera (`opr/`) is `"other"`. Android without `mobile` is `"tablet"`. iPhone / iPad / iPod win over `mac os x`. Wasm skips the four UA functions (custom enums). Go returns structs (`Browser.Name`, `OS.Name`, `Device.Type`), not bare strings.

## Codebase Structure

### Source Directory (/src/)

```tree
src/
├── index.ts                 # Main export file
├── types/                   # Shared type definitions ($/* alias)
├── Advance/                 # Advanced functions
├── Array/                   # Array manipulation functions (includes countBy, partition, sliding)
├── Async/                   # Async utilities (sleep, parallel, timeout, defer, mapSeries)
├── Color/                   # Color conversion functions
├── Consts/                  # Constant definitions
├── Crypto/                  # Cryptographic functions
├── DataStructure/           # Data structures (PriorityQueue, LRUCache, TTLCache, Deque)
├── Date/                    # Date manipulation functions
├── Decorator/               # Class-field validation decorators
├── Error/                   # Error handling and Result type functions
├── Function/                # Function utilities (curry, debounce, throttle, memoize, once)
├── IP/                      # IP manipulation functions
├── Iterator/                # Lazy iterator helpers (lazyMap, lazyFilter, lazyTake)
├── Map/                     # groupByToMap, zipToMap
├── Math/                    # Mathematical functions
├── Number/                  # Number formatting (toOrdinal, formatNumber, toPercentage)
├── Object/                  # Object manipulation functions
├── Pipe/                    # Data-first pipe operators (filter, transform, fold, …)
├── Predicate/               # Predicate combinators (not, every, some, matches, isNullish)
├── Random/                  # randomChoice, seededRandom, weightedChoice
├── Simple/                  # Simple version functions
├── String/                  # String manipulation functions
├── Time/                    # Time conversion functions
├── Tool/                    # Tool functions
├── UA/                      # User Agent functions
├── Unit/                    # Unit conversion functions
├── URL/                     # URL utilities (buildUrl, parseQueryString, joinPath, isAbsoluteUrl)
├── Validate/                # Validation functions
└── tests/                   # Test directory
    ├── unit/                # Unit tests (mirrors source structure)
    ├── integration/         # Integration tests
    └── benchmark/           # Performance tests
```

### Build Output

- `./module/` - TypeScript compilation output

### Path Aliases

- `@/*` → `src/*` (internal imports)
- `$/*` → `src/types/*` (type imports)
