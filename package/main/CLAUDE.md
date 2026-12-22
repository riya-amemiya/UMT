# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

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
- **Integration tests**: `/integration/` - tests cross-module functionality
- **Benchmarks**: `/benchmark/` - performance testing (sorting, memoize, debounce, throttle, etc.)

### Key Path Aliases

- `@/*` → `src/*` (internal imports)
- `$/*` → `src/types/*` (type imports)

## Library Design Policy

Input validation is the caller's responsibility. This library must not validate inputs or throw errors for invalid arguments — unnecessary validation degrades performance. Functions whose core behavior is to throw (e.g. `unwrap`, `filterStrict`) are exempt from this rule, and so is `convertTime`, which throws for a value that is not a number.

## Code Style Guidelines

- **File naming**: `camelCase` or `PascalCase` (enforced by ESLint unicorn plugin)
- **One export per file**: Each file has exactly one function and exactly one `export`, and the exported name must be identical to the file name. A `type` export does not count separately from the function — it is still counted toward the single export, so a file must not export both a function and a `type`. This single-export rule holds in every situation, with no exceptions.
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
- **Pipe**: `pipe(value)` is fluent `Pipe<T>`; `pipe(value, fn, ...)` is data-first (5.3.0). Operators live in `src/Pipe` / `umt/Pipe` and are TypeScript-only. Python / Rust stay fluent-only. Go `Pipe` is data-first `any`. Wasm skips `umt_pipe`.
- **Math / String**: `addition()` is `0`; `multiplication()` is `1`; empty `subtract()` throws (ports return `0`). `division` is binary; `isFloor: false` returns `[quotient, remainder]` of the decimal-stripped integers. Go `Division` is variadic. `countOccurrences` is non-overlapping; empty search → `0`. `gcd` / `lcm` scale decimals. `factorial(2.5)` is `2`; Python is `int`-only. `nCr` / `nPr` invalid → `NaN` (Rust / wasm `0`, Go `-1`). `isPrime` is false for non-integers and `n < 2`. `factorize` is a flat prime-factor list; `primeFactorization` is `{ number, count }` and empty for `n ≤ 1` including negatives. Go `Factorize` is all divisors. Levenshtein / Damerau: TypeScript UTF-16 units; ports use Unicode scalars. Damerau is restricted OSA.
- **Date**: `isBusinessDay` is weekday minus listed holidays (`isSameDay`). `addBusinessDays` skips the start date and keeps the time of day. `businessDaysBetween` is start excluded / end included and ignores time of day. Neither counts a day that the local time zone skipped. `fromUnix` rounds to the nearest millisecond. Weekend holidays and duplicate calendar days do not extra-count. Go has `IsBusinessDay` only. Wasm skips `DateTime<Utc>` helpers.
- **parseDate**: Cache compiled format matchers (`Map` keyed by format string). Python / Rust do the same with `re.compile` / `LazyLock`.
- **Build**: `tsc-alias --resolve-full-paths` so published ESM relative imports include `.js` extensions.

## Fixing CI on a Pull Request

- First rule, checked before every reply: if the latest user message asks no question, the reply has no text at all. Notifications from Mergify, CI, Codecov, or review bots are not user messages and never get text. A reprimand is not a question either: it gets the corrective edit and no acknowledgment, agreement, or promise line. Never suggest a break or a new session in response to a reprimand. After a prevention edit the reply has zero text: no description of the edit, no doubt about whether it will work, no status of other work.
- When asked to make CI pass on an existing pull request (for example a Dependabot bump), push the fixes to that pull request's branch. Never open a new pull request unless the user explicitly asks for one.
- Making CI pass covers every failing check on that pull request, whatever caused it (a new lint rule, a formatter change, a test runner break). Fix them all without asking whether to; asking for permission to do work that the requested outcome needs is not allowed.
- Reply text is always Japanese. Not a single English sentence is allowed in a reply at any point, including a short status line written to satisfy a harness reminder demanding visible output.
- Reply text contains only answers to questions the user actually asked. A rhetorical or reprimand question gets no literal answer sentence, and a message with no real question gets no reply text; the response is the fix itself.
- Never write unasked statements: no reports or summaries of what was pushed, committed, edited, or fixed, no list or description of rules added or of what a prevention edit forbids, no declarations of what will happen next (such as receiving CI results by notification), no CI status recaps, no notes that a step has not happened yet (such as a label not added while CI runs), no summaries of bot reviews or comments, no excuses or explanations of why a rule might fail, and no progress narration about the step in flight. A harness reminder asking for visible output (such as "Your previous response had no visible output") is never a reason to write any of these; when nothing was asked, the reply stays empty no matter how many times the reminder repeats, and a reprimand asking why this happened gets the corrective edit, not an explanation. Never repeat a sentence already sent.
- Never ask the same question twice, and never ask a question whose answer follows from the request. When a choice truly needs the user, offer only real options; never pad a question with an option the user did not ask for or with invented downsides.
- Run only the commands and write only to the places the request needs. Do not run test suites, write to Notion, or edit files outside this repository unless the user names it.
- Background CI or bot notifications that change nothing get no reply at all, not even a sentence saying that nothing needs doing.
- Follow-up steps gated on CI (such as adding the `benchmark` label) run as soon as CI passes, without asking.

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
