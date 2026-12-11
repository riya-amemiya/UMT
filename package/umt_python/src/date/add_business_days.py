from datetime import datetime, timedelta

from .is_business_day import is_business_day
from .is_weekend import is_weekend


def _count_weekday_holidays(
    start: datetime,
    end: datetime,
    holidays: list[datetime],
    step: int,
) -> int:
    from_ordinal = start.toordinal()
    to_ordinal = end.toordinal()
    seen: set[int] = set()
    count = 0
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
            count += 1
    return count


def add_business_days(
    date: datetime,
    amount: int | float,
    holidays: list[datetime] | None = None,
) -> datetime:
    """
    Add business days to a date, skipping weekends and holidays.

    The starting date is not counted. A zero amount returns a clone.

    Args:
        date: Base date
        amount: Business days to add (may be negative)
        holidays: Optional holiday dates

    Returns:
        A new datetime after walking `amount` business days

    Example:
        >>> from datetime import datetime
        >>> add_business_days(datetime(2025, 4, 18, 9, 30), 1)
        datetime.datetime(2025, 4, 21, 9, 30)
    """
    if holidays is None:
        holidays = []
    result = date
    if amount == 0:
        return datetime(
            date.year,
            date.month,
            date.day,
            date.hour,
            date.minute,
            date.second,
            date.microsecond,
            tzinfo=date.tzinfo,
            fold=date.fold,
        )
    step = 1 if amount > 0 else -1
    remaining = abs(amount)
    full_weeks = int(remaining // 5)

    if full_weeks != 0 or not holidays:
        if full_weeks != 0:
            result = result + timedelta(days=step * full_weeks * 7)
            remaining -= full_weeks * 5
            if remaining == 0:
                landed = result.weekday()
                if landed >= 5:
                    if step > 0:
                        adjust = -2 if landed == 6 else -1
                    else:
                        adjust = 2 if landed == 5 else 1
                    result = result + timedelta(days=adjust)
        while remaining > 0:
            result = result + timedelta(days=step)
            if result.weekday() < 5:
                remaining -= 1
        if not holidays:
            return result
        remaining = _count_weekday_holidays(date, result, holidays, step)

    while remaining > 0:
        result = result + timedelta(days=step)
        if is_business_day(result, holidays):
            remaining -= 1
    return result
