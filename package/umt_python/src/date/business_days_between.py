from datetime import datetime

from .is_weekend import is_weekend


def business_days_between(
    start: datetime,
    end: datetime,
    holidays: list[datetime] | None = None,
) -> int:
    """
    Count business days from `start` to `end`.

    Business days follow `is_business_day` (weekdays that are not listed
    holidays). Days are compared by calendar date; the time of day is
    ignored. The start day is excluded and the end day is included, so the
    result is the inverse of `add_business_days`: when `end` is a business
    day, `add_business_days(start, business_days_between(start, end, holidays),
    holidays)` lands on the calendar day of `end`. When `end` is before
    `start`, the result is negative (the start day is still excluded and the
    end day is still included).

    Args:
        start: Start date (excluded)
        end: End date (included)
        holidays: Optional holiday dates

    Returns:
        Signed number of business days between the dates

    Example:
        >>> from datetime import datetime
        >>> business_days_between(datetime(2025, 4, 18), datetime(2025, 4, 21))
        1
        >>> business_days_between(datetime(2025, 4, 21), datetime(2025, 4, 25))
        4
        >>> business_days_between(datetime(2025, 4, 21), datetime(2025, 4, 18))
        -1
    """
    days = (end.date() - start.date()).days
    if days == 0:
        return 0

    step = -1 if days < 0 else 1
    abs_days = abs(days)
    weekdays = (abs_days // 7) * 5
    remaining = abs_days % 7
    from_weekday = start.weekday()
    for offset in range(1, remaining + 1):
        weekday = (from_weekday + step * offset) % 7
        if weekday < 5:
            weekdays += 1

    if not holidays:
        return step * weekdays

    from_ordinal = start.toordinal()
    to_ordinal = end.toordinal()
    seen: set[int] = set()
    for holiday in holidays:
        key = holiday.toordinal()
        if key in seen:
            continue
        seen.add(key)
        in_range = (
            from_ordinal < key <= to_ordinal
            if step > 0
            else to_ordinal <= key < from_ordinal
        )
        if in_range and not is_weekend(holiday):
            weekdays -= 1

    return step * weekdays
