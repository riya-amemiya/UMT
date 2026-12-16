use umt_rust::math::{PrimeFactor, umt_prime_factorization};

#[test]
fn test_prime_factorization_single_prime() {
    let result = umt_prime_factorization(8);
    assert_eq!(
        result,
        vec![PrimeFactor {
            number: 2,
            count: 3
        }]
    );
}

#[test]
fn test_prime_factorization_27() {
    let result = umt_prime_factorization(27);
    assert_eq!(
        result,
        vec![PrimeFactor {
            number: 3,
            count: 3
        }]
    );
}

#[test]
fn test_prime_factorization_multiple_primes() {
    let result = umt_prime_factorization(12);
    assert_eq!(
        result,
        vec![
            PrimeFactor {
                number: 2,
                count: 2
            },
            PrimeFactor {
                number: 3,
                count: 1
            }
        ]
    );
}

#[test]
fn test_prime_factorization_100() {
    let result = umt_prime_factorization(100);
    assert_eq!(
        result,
        vec![
            PrimeFactor {
                number: 2,
                count: 2
            },
            PrimeFactor {
                number: 5,
                count: 2
            }
        ]
    );
}

#[test]
fn test_prime_factorization_prime_number() {
    let result = umt_prime_factorization(2);
    assert_eq!(
        result,
        vec![PrimeFactor {
            number: 2,
            count: 1
        }]
    );
}

#[test]
fn test_prime_factorization_17() {
    let result = umt_prime_factorization(17);
    assert_eq!(
        result,
        vec![PrimeFactor {
            number: 17,
            count: 1
        }]
    );
}

#[test]
fn test_prime_factorization_31() {
    let result = umt_prime_factorization(31);
    assert_eq!(
        result,
        vec![PrimeFactor {
            number: 31,
            count: 1
        }]
    );
}

#[test]
fn test_prime_factorization_perfect_squares() {
    let result = umt_prime_factorization(25);
    assert_eq!(
        result,
        vec![PrimeFactor {
            number: 5,
            count: 2
        }]
    );
}

#[test]
fn test_prime_factorization_49() {
    let result = umt_prime_factorization(49);
    assert_eq!(
        result,
        vec![PrimeFactor {
            number: 7,
            count: 2
        }]
    );
}

#[test]
fn test_prime_factorization_large_prime() {
    let result = umt_prime_factorization(997);
    assert_eq!(
        result,
        vec![PrimeFactor {
            number: 997,
            count: 1
        }]
    );
}

#[test]
fn test_prime_factorization_998() {
    let result = umt_prime_factorization(998);
    assert_eq!(
        result,
        vec![
            PrimeFactor {
                number: 2,
                count: 1
            },
            PrimeFactor {
                number: 499,
                count: 1
            }
        ]
    );
}

#[test]
fn test_prime_factorization_consecutive() {
    let result = umt_prime_factorization(30);
    assert_eq!(
        result,
        vec![
            PrimeFactor {
                number: 2,
                count: 1
            },
            PrimeFactor {
                number: 3,
                count: 1
            },
            PrimeFactor {
                number: 5,
                count: 1
            }
        ]
    );
}

#[test]
fn test_prime_factorization_97() {
    let result = umt_prime_factorization(97);
    assert_eq!(
        result,
        vec![PrimeFactor {
            number: 97,
            count: 1
        }]
    );
}

#[test]
fn test_prime_factorization_35() {
    let result = umt_prime_factorization(35);
    assert_eq!(
        result,
        vec![
            PrimeFactor {
                number: 5,
                count: 1
            },
            PrimeFactor {
                number: 7,
                count: 1
            }
        ]
    );
}

#[test]
fn test_prime_factorization_91() {
    let result = umt_prime_factorization(91);
    assert_eq!(
        result,
        vec![
            PrimeFactor {
                number: 7,
                count: 1
            },
            PrimeFactor {
                number: 13,
                count: 1
            }
        ]
    );
}

#[test]
fn test_prime_factorization_121() {
    let result = umt_prime_factorization(121);
    assert_eq!(
        result,
        vec![PrimeFactor {
            number: 11,
            count: 2
        }]
    );
}

#[test]
fn test_prime_factorization_210() {
    let result = umt_prime_factorization(210);
    assert_eq!(
        result,
        vec![
            PrimeFactor {
                number: 2,
                count: 1
            },
            PrimeFactor {
                number: 3,
                count: 1
            },
            PrimeFactor {
                number: 5,
                count: 1
            },
            PrimeFactor {
                number: 7,
                count: 1
            }
        ]
    );
}

#[test]
fn test_prime_factorization_mersenne_31() {
    let result = umt_prime_factorization(2_147_483_647);
    assert_eq!(
        result,
        vec![PrimeFactor {
            number: 2_147_483_647,
            count: 1
        }]
    );
}

#[test]
fn test_prime_factorization_non_positive() {
    assert_eq!(umt_prime_factorization(0), vec![]);
    assert_eq!(umt_prime_factorization(1), vec![]);
    assert_eq!(umt_prime_factorization(-1), vec![]);
    assert_eq!(umt_prime_factorization(-12), vec![]);
}

fn prime_factorization_by_trial_division(x: i64) -> Vec<PrimeFactor> {
    let mut copy_x = x;
    let mut out: Vec<PrimeFactor> = vec![];
    let mut index = 2i64;
    while index * index <= copy_x {
        if copy_x % index == 0 {
            let mut n = 0;
            while copy_x % index == 0 {
                n += 1;
                copy_x /= index;
            }
            out.push(PrimeFactor {
                number: index,
                count: n,
            });
        }
        index += 1;
    }
    if copy_x > 1 {
        out.push(PrimeFactor {
            number: copy_x,
            count: 1,
        });
    }
    out
}

#[test]
fn test_prime_factorization_matches_trial_division() {
    for n in -200..=20_000 {
        assert_eq!(
            umt_prime_factorization(n),
            prime_factorization_by_trial_division(n),
            "n = {n}"
        );
    }
}
