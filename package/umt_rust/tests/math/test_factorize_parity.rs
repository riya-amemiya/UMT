use umt_rust::math::umt_factorize;

#[test]
fn test_factorize_one_is_empty() {
    assert_eq!(umt_factorize(1), Vec::<i32>::new());
    assert_eq!(umt_factorize(-1), Vec::<i32>::new());
    assert_eq!(umt_factorize(0), Vec::<i32>::new());
}

#[test]
fn test_factorize_negative_uses_absolute_value() {
    assert_eq!(umt_factorize(-12), vec![2, 2, 3]);
    assert_eq!(umt_factorize(-16), vec![2, 2, 2, 2]);
}

#[test]
fn test_factorize_composite_and_prime() {
    assert_eq!(umt_factorize(12), vec![2, 2, 3]);
    assert_eq!(umt_factorize(97), vec![97]);
}

#[test]
fn test_factorize_largest_prime_does_not_overflow() {
    assert_eq!(umt_factorize(i32::MAX), vec![i32::MAX]);
}

#[test]
fn test_factorize_min_is_power_of_two() {
    assert_eq!(umt_factorize(i32::MIN), vec![2; 31]);
}

fn factorize_by_trial_division(n: i32) -> Vec<i32> {
    let mut result = vec![];
    let mut remaining = n.unsigned_abs();
    let mut factor = 2_u32;
    while factor
        .checked_mul(factor)
        .is_some_and(|square| square <= remaining)
    {
        while remaining.is_multiple_of(factor) {
            result.push(factor as i32);
            remaining /= factor;
        }
        factor += 1;
    }
    if remaining > 1 {
        result.push(remaining as i32);
    }
    result
}

#[test]
fn test_factorize_matches_trial_division() {
    for n in -200..=20_000 {
        assert_eq!(umt_factorize(n), factorize_by_trial_division(n), "n = {n}");
    }
}
