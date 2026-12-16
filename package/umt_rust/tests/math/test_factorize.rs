use umt_rust::math::umt_factorize;

#[test]
fn test_factorize() {
    assert_eq!(umt_factorize(0), Vec::<i32>::new());
    assert_eq!(umt_factorize(1), Vec::<i32>::new());
    assert_eq!(umt_factorize(2), vec![2]);
    assert_eq!(umt_factorize(3), vec![3]);
    assert_eq!(umt_factorize(4), vec![2, 2]);
    assert_eq!(umt_factorize(10), vec![2, 5]);
    assert_eq!(umt_factorize(7), vec![7]);
    assert_eq!(umt_factorize(16), vec![2, 2, 2, 2]);
    assert_eq!(umt_factorize(27), vec![3, 3, 3]);
    assert_eq!(umt_factorize(30), vec![2, 3, 5]);
    assert_eq!(umt_factorize(35), vec![5, 7]);
    assert_eq!(umt_factorize(91), vec![7, 13]);
    assert_eq!(umt_factorize(97), vec![97]);
    assert_eq!(umt_factorize(100), vec![2, 2, 5, 5]);
    assert_eq!(umt_factorize(121), vec![11, 11]);
    assert_eq!(umt_factorize(210), vec![2, 3, 5, 7]);
}
