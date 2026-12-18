# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Don't use pip, use uv.**

## Project Overview

UMT Python is a port of the TypeScript package in `package/main`. Behavior and API should match that source of truth where applicable. Each function lives in its own module file; public names are re-exported from `src/__init__.py`.

## Development Commands

```bash
make install      # uv sync
make test         # uv run pytest
make lint         # ruff format --check && ruff check
make format       # uv run ruff format
make typecheck    # uv run pyright
make all          # format, lint, typecheck, test

# Single test file
uv run pytest tests/unit/date/test_is_between.py
```

## Architecture and Structure

### Module Organization

- One function per file under `src/<module>/` (for example `src/date/is_between.py`)
- Barrel exports in `src/<module>/__init__.py` and `src/__init__.py`
- No runtime dependencies

### Testing Approach

- Unit tests: `tests/unit/<module>/test_<function>.py`
- Benchmarks: `tests/benchmark/` (`timeit`; `__file__` is not defined inside timeit strings)
- Import from `src`, not the installed package name:

```python
from src.date import is_between
from src.validate import is_number
```

### Code Style Guidelines

- `int | float` pipe unions for numeric arguments (Python 3.10+)
- Avoid `typing.Any`; use `object` if needed
- Reject `isinstance(n, bool)` in numeric validators (`bool` is an `int`)
- Use `decimal.Decimal` from strings for exact math parity with JavaScript
- Import `Callable` / `Iterable` from `collections.abc`
- Do not put `try`/`except` inside loops (`PERF203`)
- Cache fixed regexes with module-level `re.compile` (`strip_ansi` / `strip_tags`, `unescape_html`, `escape_html`, `camel_case`, `kebab_case`, `slugify`, `normalize_whitespace`, `sanitize_string`, `delete_spaces`, `hexa_to_rgba`, `is_absolute_url`, `join_path`, `math_converter`, `parse_email`, `parse_date` format matchers, calculator / `calculator_core` except currency symbol, UA extractors, `literal_expression`, `apply_formatter`, `get_value`, `escape_regexp`, `decode_hex`, `decode_base64_url`, `parse_cidr`). Caller-built patterns (`format_string`, `regex_match`, optional `words` pattern, `template_literal`, calculator currency symbol) stay inline. `to_full_width` / `to_half_width` use `str.maketrans` / `translate`. `escape_html` does not encode backtick or `/`. `to_half_width` is broader than TypeScript (`U+FF01`–`U+FF5E` and `U+3000`). `is_private_ip` hoists RFC 1918 `(network, mask)` pairs at module load. `decode_base32` uses `str.find` and raises `ValueError` on invalid characters (TypeScript maps those to `0`). `to_base_n` uses format strings for radix 2 / 8 / 10 / 16. `from_base64` requires padding and raises `ValueError` on invalid Base64 or invalid UTF-8. `decode_hex` raises `ValueError` on odd length or non-hex. `slugify` is ASCII-only. `parse_email` rejects length `> 320` UTF-16 code units. `rad_to_deg` / `deg_to_rad` use `division` / `multiplication`. Empty `addition()` is `0.0`; empty `multiplication()` is `1.0`; empty `subtraction()` is `0.0` (TypeScript `subtract()` throws). `division` is binary; `is_floor=False` returns `[quotient, remainder]` of the decimal-stripped integers. `gcd` / `lcm` scale decimals. `factorial` is `int` (`x <= 1` → `1`, otherwise `math.factorial`). `n_cr` / `n_pr` return `nan` when invalid. `is_prime` is `False` for `bool`, non-integers, and `n < 2`. `factorize` is a flat prime-factor list; `prime_factorization` is empty for `n ≤ 1` including negatives. Go `Factorize` is all divisors. `count_occurrences` is non-overlapping; empty search → `0` (not `str.count("")`). `levenshtein_distance` / `damerau_levenshtein_distance` compare code points (TypeScript is UTF-16). Damerau is restricted OSA. `pipe` is fluent-only (`pipe(value)` → `Pipe`); TypeScript 5.3.0 data-first `pipe(value, fn, ...)` and `umt/Pipe` operators are not ported. `filter_strict` raises `ValueError`.

### Adding New Functions

1. Implement in `src/<module>/<name>.py` with types and a docstring example
2. Re-export from `src/<module>/__init__.py` and `src/__init__.py` (`__all__`)
3. Add `tests/unit/<module>/test_<name>.py`
4. Update `README.md` when the public surface or constraints change
5. Run `make format lint typecheck test`

Date, array, and math ports must follow `package/main` tests for Sunday-start weeks, NaN partitioning in sorts, and exclusivity defaults on `is_between`. `add_business_days` / `business_days_between` use `is_business_day` (weekday, not a listed holiday compared with `is_same_day`): start excluded, end included; weekend holidays and duplicate calendar days do not extra-count.
