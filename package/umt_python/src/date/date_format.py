import re
from datetime import datetime
from typing import Any

from .get_timezone_offset_string import get_timezone_offset_string

_TOKEN_PATTERN = re.compile(
    r"\[([^\]]+)]|(Y{1,4}|M{1,2}|D{1,2}|d{1,2}|H{1,2}|h{1,2}|a|A|m{1,2}|s{1,2}|Z{1,2}|SSS)"
)


def date_format(date: Any, format_string: str = "YYYY-MM-DDTHH:mm:ssZ") -> str:  # noqa: ANN401
    """
    Converts a date to a string according to the specified format pattern.

    Args:
        date: The datetime object to format
        format_string: The format pattern string (default: "YYYY-MM-DDTHH:mm:ssZ")

    Returns:
        The formatted date string

    Available format tokens:
        YYYY: Full year (e.g., 2025)
        YY: Short year (e.g., 25)
        MM: Month with leading zero (01-12)
        M: Month without leading zero (1-12)
        DD: Day with leading zero (01-31)
        D: Day without leading zero (1-31)
        d: Day of week (0-6)
        HH: Hours with leading zero (00-23)
        H: Hours without leading zero (0-23)
        hh: Hours (12-hour) with leading zero (01-12)
        h: Hours (12-hour) without leading zero (1-12)
        mm: Minutes with leading zero (00-59)
        m: Minutes without leading zero (0-59)
        ss: Seconds with leading zero (00-59)
        s: Seconds without leading zero (0-59)
        SSS: Milliseconds with leading zeros (000-999)
        A: AM/PM
        a: am/pm
        Z: Timezone offset (+09:00)
        ZZ: Timezone offset without colon (+0900)

    Example:
        >>> from datetime import datetime
        >>> date_format(datetime(2025, 4, 4), 'YYYY-MM-DD')
        '2025-04-04'
    """
    if not isinstance(date, datetime):
        raise TypeError("Invalid Date in format")

    hours = date.hour

    def replacer(match: re.Match[str]) -> str:
        escaped = match.group(1)
        token = match.group(2)
        if escaped:
            return escaped
        if token == "YY":
            return str(date.year)[-2:]
        if token == "YYYY":
            return str(date.year).zfill(4)
        if token == "M":
            return str(date.month)
        if token == "MM":
            return str(date.month).zfill(2)
        if token == "D":
            return str(date.day)
        if token == "DD":
            return str(date.day).zfill(2)
        if token == "d":
            return str((date.weekday() + 1) % 7)
        if token == "H":
            return str(hours)
        if token == "HH":
            return str(hours).zfill(2)
        if token == "h":
            return str(hours % 12 or 12)
        if token == "hh":
            return str(hours % 12 or 12).zfill(2)
        if token == "a":
            return "am" if hours < 12 else "pm"
        if token == "A":
            return "AM" if hours < 12 else "PM"
        if token == "m":
            return str(date.minute)
        if token == "mm":
            return str(date.minute).zfill(2)
        if token == "s":
            return str(date.second)
        if token == "ss":
            return str(date.second).zfill(2)
        if token == "SSS":
            return str(date.microsecond // 1000).zfill(3)
        if token == "Z":
            return get_timezone_offset_string(date)
        if token == "ZZ":
            return get_timezone_offset_string(date).replace(":", "")
        return match.group(0)

    return _TOKEN_PATTERN.sub(replacer, format_string)
