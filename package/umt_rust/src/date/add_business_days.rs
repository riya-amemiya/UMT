//! Add business days to a date.

use std::collections::HashSet;

use chrono::{DateTime, Datelike, Duration, Utc};

use super::is_business_day::umt_is_business_day;
use super::is_weekend::umt_is_weekend;

fn count_weekday_holidays(
    start: &DateTime<Utc>,
    end: &DateTime<Utc>,
    holidays: &[DateTime<Utc>],
    step: i64,
) -> u64 {
    let from_ordinal = start.date_naive().num_days_from_ce();
    let to_ordinal = end.date_naive().num_days_from_ce();
    let mut seen = HashSet::new();
    let mut count = 0u64;
    for holiday in holidays {
        let key = holiday.date_naive().num_days_from_ce();
        if !seen.insert(key) {
            continue;
        }
        let in_range = if step > 0 {
            key > from_ordinal && key <= to_ordinal
        } else {
            key >= to_ordinal && key < from_ordinal
        };
        if in_range && !umt_is_weekend(holiday) {
            count += 1;
        }
    }
    count
}

/// Adds business days to a date, skipping weekends and holidays.
///
/// The starting date is not counted. A zero amount returns a clone.
/// The `DateTime<Utc>` fields are treated as the working wall-clock,
/// matching the local-time semantics of the TypeScript reference.
///
/// # Arguments
///
/// * `date` - Base date
/// * `amount` - Business days to add (may be negative)
/// * `holidays` - Optional holiday dates
///
/// # Examples
///
/// ```
/// use chrono::{Datelike, TimeZone, Utc};
/// use umt_rust::date::umt_add_business_days;
///
/// let friday = Utc.with_ymd_and_hms(2025, 4, 18, 9, 30, 0).unwrap();
/// let result = umt_add_business_days(&friday, 1, &[]);
/// assert_eq!(result.day(), 21);
/// ```
pub fn umt_add_business_days(
    date: &DateTime<Utc>,
    amount: i64,
    holidays: &[DateTime<Utc>],
) -> DateTime<Utc> {
    if amount == 0 {
        return *date;
    }
    let step = if amount > 0 { 1 } else { -1 };
    let mut remaining = amount.unsigned_abs();
    let mut result = *date;
    let full_weeks = remaining / 5;

    if full_weeks != 0 || holidays.is_empty() {
        if full_weeks != 0 {
            result += Duration::days(step * full_weeks as i64 * 7);
            remaining -= full_weeks * 5;
            if remaining == 0 {
                let landed = result.weekday().num_days_from_monday();
                if landed >= 5 {
                    let adjust = if step > 0 {
                        if landed == 6 { -2 } else { -1 }
                    } else if landed == 5 {
                        2
                    } else {
                        1
                    };
                    result += Duration::days(adjust);
                }
            }
        }
        while remaining > 0 {
            result += Duration::days(step);
            if result.weekday().num_days_from_monday() < 5 {
                remaining -= 1;
            }
        }
        if holidays.is_empty() {
            return result;
        }
        remaining = count_weekday_holidays(date, &result, holidays, step);
    }

    while remaining > 0 {
        result += Duration::days(step);
        if umt_is_business_day(&result, holidays) {
            remaining -= 1;
        }
    }
    result
}
