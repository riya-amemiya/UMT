//! Tests for the add_business_days module.

use chrono::{Datelike, TimeZone, Timelike, Utc};
use umt_rust::date::{umt_add_business_days, umt_business_days_between};

#[test]
fn test_adds_one_business_day_from_friday_to_monday() {
    let friday = Utc.with_ymd_and_hms(2025, 4, 18, 9, 30, 0).unwrap();
    let result = umt_add_business_days(&friday, 1, &[]);
    assert_eq!(result.year(), 2025);
    assert_eq!(result.month(), 4);
    assert_eq!(result.day(), 21);
    assert_eq!(result.hour(), 9);
    assert_eq!(result.minute(), 30);
}

#[test]
fn test_adds_one_business_day_from_saturday_to_monday() {
    let saturday = Utc.with_ymd_and_hms(2025, 4, 19, 0, 0, 0).unwrap();
    let result = umt_add_business_days(&saturday, 1, &[]);
    assert_eq!(result.day(), 21);
}

#[test]
fn test_subtracts_one_business_day_from_monday_to_friday() {
    let monday = Utc.with_ymd_and_hms(2025, 4, 21, 0, 0, 0).unwrap();
    let result = umt_add_business_days(&monday, -1, &[]);
    assert_eq!(result.day(), 18);
}

#[test]
fn test_returns_a_clone_when_amount_is_zero() {
    let saturday = Utc.with_ymd_and_hms(2025, 4, 19, 12, 0, 0).unwrap();
    let result = umt_add_business_days(&saturday, 0, &[]);
    assert_eq!(result, saturday);
}

#[test]
fn test_skips_holidays_when_walking_forward() {
    let monday = Utc.with_ymd_and_hms(2025, 4, 21, 0, 0, 0).unwrap();
    let holiday = Utc.with_ymd_and_hms(2025, 4, 22, 0, 0, 0).unwrap();
    let result = umt_add_business_days(&monday, 1, &[holiday]);
    assert_eq!(result.day(), 23);
}

#[test]
fn test_skips_holidays_when_walking_backward() {
    let wednesday = Utc.with_ymd_and_hms(2025, 4, 23, 0, 0, 0).unwrap();
    let holiday = Utc.with_ymd_and_hms(2025, 4, 22, 0, 0, 0).unwrap();
    let result = umt_add_business_days(&wednesday, -1, &[holiday]);
    assert_eq!(result.day(), 21);
}

#[test]
fn test_adds_full_weeks_of_weekdays_in_a_single_jump() {
    let friday = Utc.with_ymd_and_hms(2025, 4, 18, 9, 30, 0).unwrap();
    let plus_five = umt_add_business_days(&friday, 5, &[]);
    assert_eq!(plus_five.year(), 2025);
    assert_eq!(plus_five.month(), 4);
    assert_eq!(plus_five.day(), 25);
    assert_eq!(plus_five.hour(), 9);
    assert_eq!(plus_five.minute(), 30);

    assert_eq!(
        umt_add_business_days(&Utc.with_ymd_and_hms(2025, 4, 19, 0, 0, 0).unwrap(), 5, &[]).day(),
        25
    );
    assert_eq!(
        umt_add_business_days(&Utc.with_ymd_and_hms(2025, 4, 20, 0, 0, 0).unwrap(), 5, &[]).day(),
        25
    );
    assert_eq!(
        umt_add_business_days(&Utc.with_ymd_and_hms(2025, 4, 21, 0, 0, 0).unwrap(), 5, &[]).day(),
        28
    );
    assert_eq!(
        umt_add_business_days(
            &Utc.with_ymd_and_hms(2025, 4, 19, 0, 0, 0).unwrap(),
            -5,
            &[]
        )
        .day(),
        14
    );
    assert_eq!(
        umt_add_business_days(
            &Utc.with_ymd_and_hms(2025, 4, 20, 0, 0, 0).unwrap(),
            -5,
            &[]
        )
        .day(),
        14
    );
    assert_eq!(
        umt_add_business_days(
            &Utc.with_ymd_and_hms(2025, 4, 21, 0, 0, 0).unwrap(),
            -5,
            &[]
        )
        .day(),
        14
    );
}

#[test]
fn test_adds_a_year_of_weekdays_without_walking_each_day() {
    let start = Utc.with_ymd_and_hms(2025, 4, 18, 9, 30, 0).unwrap();
    let in_one_year = umt_add_business_days(&start, 260, &[]);
    assert_eq!(in_one_year.year(), 2026);
    assert_eq!(in_one_year.month(), 4);
    assert_eq!(in_one_year.day(), 17);
    assert_eq!(in_one_year.hour(), 9);
    assert_eq!(umt_business_days_between(&start, &in_one_year, &[]), 260);

    let in_ten_years = umt_add_business_days(&start, 2608, &[]);
    assert_eq!(in_ten_years.year(), 2035);
    assert_eq!(in_ten_years.month(), 4);
    assert_eq!(in_ten_years.day(), 18);
    assert_eq!(umt_business_days_between(&start, &in_ten_years, &[]), 2608);

    let holidays = [
        Utc.with_ymd_and_hms(2025, 5, 5, 0, 0, 0).unwrap(),
        Utc.with_ymd_and_hms(2025, 12, 25, 0, 0, 0).unwrap(),
    ];
    let with_holidays = umt_add_business_days(&start, 258, &holidays);
    assert_eq!(
        umt_business_days_between(&start, &with_holidays, &holidays),
        258
    );
}

#[test]
fn test_extends_past_weekday_holidays_after_the_week_jump() {
    let monday = Utc.with_ymd_and_hms(2025, 4, 21, 0, 0, 0).unwrap();
    let holidays = [
        Utc.with_ymd_and_hms(2025, 4, 23, 0, 0, 0).unwrap(),
        Utc.with_ymd_and_hms(2025, 4, 23, 15, 0, 0).unwrap(),
    ];
    let result = umt_add_business_days(&monday, 5, &holidays);
    assert_eq!(result.day(), 29);
}

#[test]
fn test_ignores_weekend_holidays_and_holidays_outside_the_walked_range() {
    assert_eq!(
        umt_add_business_days(
            &Utc.with_ymd_and_hms(2025, 4, 18, 0, 0, 0).unwrap(),
            5,
            &[Utc.with_ymd_and_hms(2025, 4, 19, 0, 0, 0).unwrap()]
        )
        .day(),
        25
    );
    assert_eq!(
        umt_add_business_days(
            &Utc.with_ymd_and_hms(2025, 4, 21, 0, 0, 0).unwrap(),
            5,
            &[Utc.with_ymd_and_hms(2025, 4, 21, 0, 0, 0).unwrap()]
        )
        .day(),
        28
    );
    assert_eq!(
        umt_add_business_days(
            &Utc.with_ymd_and_hms(2025, 4, 21, 0, 0, 0).unwrap(),
            4,
            &[Utc.with_ymd_and_hms(2025, 4, 26, 0, 0, 0).unwrap()]
        )
        .day(),
        25
    );
}

#[test]
fn test_skips_weekday_holidays_on_a_backward_week_jump() {
    let result = umt_add_business_days(
        &Utc.with_ymd_and_hms(2025, 4, 28, 0, 0, 0).unwrap(),
        -5,
        &[Utc.with_ymd_and_hms(2025, 4, 23, 0, 0, 0).unwrap()],
    );
    assert_eq!(result.day(), 18);
}
