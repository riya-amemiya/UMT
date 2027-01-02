use serde::Deserialize;
use serde::de::IgnoredAny;
use std::collections::HashMap;
use umt_rust::string::format_string::get_value;
use umt_rust::tool::{umt_parse_json, umt_parse_json_value};

#[test]
fn test_should_parse_valid_json_string() {
    let json_string = r#"{"key": "value"}"#;
    let result: HashMap<String, String> = umt_parse_json(json_string).unwrap();

    let mut expected = HashMap::new();
    expected.insert("key".to_string(), "value".to_string());
    assert_eq!(result, expected);
}

#[test]
fn test_should_return_error_for_invalid_json_string() {
    let invalid_json_string = r#"{"key": "value""#;
    let result: Result<IgnoredAny, _> = umt_parse_json(invalid_json_string);
    assert!(result.is_err());
}

#[test]
fn test_should_parse_json_string_with_array() {
    let json_string = r#"["value1", "value2"]"#;
    let result: Vec<String> = umt_parse_json(json_string).unwrap();
    assert_eq!(result, vec!["value1".to_string(), "value2".to_string()]);
}

#[test]
fn test_should_parse_json_string_with_nested_objects() {
    #[derive(Deserialize, Debug, PartialEq)]
    struct Nested {
        #[serde(rename = "nestedKey")]
        nested_key: String,
    }

    #[derive(Deserialize, Debug, PartialEq)]
    struct Outer {
        key: Nested,
    }

    let json_string = r#"{"key": {"nestedKey": "nestedValue"}}"#;
    let result: Outer = umt_parse_json(json_string).unwrap();
    assert_eq!(
        result,
        Outer {
            key: Nested {
                nested_key: "nestedValue".to_string(),
            },
        }
    );
}

#[test]
fn test_should_parse_json_string_with_numbers() {
    #[derive(Deserialize, Debug, PartialEq)]
    struct Data {
        key: i32,
    }

    let json_string = r#"{"key": 123}"#;
    let result: Data = umt_parse_json(json_string).unwrap();
    assert_eq!(result, Data { key: 123 });
}

#[test]
fn test_should_parse_json_string_with_boolean_values() {
    #[derive(Deserialize, Debug, PartialEq)]
    struct Data {
        key: bool,
    }

    let json_string = r#"{"key": true}"#;
    let result: Data = umt_parse_json(json_string).unwrap();
    assert_eq!(result, Data { key: true });
}

#[test]
fn test_should_parse_json_value_as_dynamic() {
    let json_string = r#"{"key": "value"}"#;
    let result = umt_parse_json_value(json_string).unwrap();
    assert_eq!(result.get("key"), Some(&json!("value")));
}

#[test]
fn test_should_parse_array_of_numbers() {
    let json_string = r#"[1, 2, 3]"#;
    let result: Vec<i32> = umt_parse_json(json_string).unwrap();
    assert_eq!(result, vec![1, 2, 3]);
}

#[test]
fn test_should_parse_null_value() {
    let json_string = "null";
    let result: Option<i32> = umt_parse_json(json_string).unwrap();
    assert_eq!(result, None);
}

#[test]
fn test_should_parse_floating_point_numbers() {
    #[derive(Deserialize, Debug, PartialEq)]
    struct Data {
        value: f64,
    }

    let json_string = r#"{"value": 3.14159}"#;
    let result: Data = umt_parse_json(json_string).unwrap();
    assert!((result.value - 3.14159).abs() < 1e-10);
}

#[test]
fn test_should_parse_complex_nested_structure() {
    let json_string = r#"{
        "users": [
            {"name": "Alice", "age": 30},
            {"name": "Bob", "age": 25}
        ],
        "total": 2
    }"#;

    let result = umt_parse_json_value(json_string).unwrap();
    assert_eq!(get_value(&result, "total"), Some(&json!(2)));
    assert_eq!(get_value(&result, "users[0].name"), Some(&json!("Alice")));
    assert_eq!(get_value(&result, "users[1].age"), Some(&json!(25)));
}

#[test]
fn test_should_handle_empty_object() {
    let json_string = "{}";
    let result: HashMap<String, String> = umt_parse_json(json_string).unwrap();
    assert!(result.is_empty());
}

#[test]
fn test_should_handle_empty_array() {
    let json_string = "[]";
    let result: Vec<i32> = umt_parse_json(json_string).unwrap();
    assert!(result.is_empty());
}

#[test]
fn test_should_handle_string_with_special_characters() {
    let json_string = r#"{"key": "hello\nworld\ttab"}"#;
    let result = umt_parse_json_value(json_string).unwrap();
    assert_eq!(result.get("key"), Some(&json!("hello\nworld\ttab")));
}

#[test]
fn test_should_handle_unicode_strings() {
    let json_string = r#"{"key": "hello \u4e16\u754c"}"#;
    let result = umt_parse_json_value(json_string).unwrap();
    assert!(
        result
            .get("key")
            .unwrap()
            .as_str()
            .unwrap()
            .contains("hello")
    );
}

#[test]
fn test_json_parse_error_display() {
    use umt_rust::tool::JsonParseError;

    let error = JsonParseError {
        message: "test error".to_string(),
    };
    assert_eq!(format!("{}", error), "test error");
}

#[test]
fn test_json_parse_error_from_serde_error() {
    let result: Result<IgnoredAny, _> = umt_parse_json("invalid json");
    let error = result.unwrap_err();
    assert!(!error.message.is_empty());
}

#[test]
fn test_should_strip_proto_keys() {
    let value = umt_parse_json_value(r#"{"__proto__": {"polluted": true}, "safe": 1}"#).unwrap();
    assert_eq!(value, json!({"safe": 1}));
}

#[test]
fn test_should_strip_constructor_and_prototype_keys() {
    let value = umt_parse_json_value(
        r#"{"constructor": {"polluted": true}, "prototype": {"bad": true}, "ok": 2}"#,
    )
    .unwrap();
    assert_eq!(value, json!({"ok": 2}));
}

#[test]
fn test_should_strip_dangerous_keys_in_nested_objects_and_arrays() {
    let value =
        umt_parse_json_value(r#"{"a": {"__proto__": {"x": 1}, "b": 2}, "c": [{"prototype": 1}]}"#)
            .unwrap();
    assert_eq!(value, json!({"a": {"b": 2}, "c": [{}]}));
}

#[test]
fn test_should_strip_escaped_dangerous_keys() {
    let value = umt_parse_json_value(r#"{"__proto__": 1, "safe": "a\\b"}"#).unwrap();
    assert_eq!(value, json!({"safe": "a\\b"}));
}

#[test]
fn test_should_strip_dangerous_keys_for_typed_maps() {
    let result: HashMap<String, i32> = umt_parse_json(r#"{"constructor": 1, "ok": 2}"#).unwrap();
    assert_eq!(result, HashMap::from([("ok".to_string(), 2)]));
}

#[test]
fn test_should_keep_dangerous_words_inside_string_values() {
    let value = umt_parse_json_value(r#"["prototype", 1]"#).unwrap();
    assert_eq!(value, json!(["prototype", 1]));
}

#[test]
fn test_should_return_error_for_invalid_json_on_sanitizing_path() {
    let result: Result<IgnoredAny, _> = umt_parse_json(r#"{"__proto__": "#);
    assert!(result.is_err());
}

#[test]
fn test_should_return_error_for_type_mismatch_on_sanitizing_path() {
    let result: Result<HashMap<String, i32>, _> = umt_parse_json(r#"{"prototype": 1, "a": "x"}"#);
    assert!(result.is_err());
}

#[derive(Deserialize, Debug, PartialEq, Eq, Hash)]
enum Shape {
    Empty,
    Circle(u32),
    Line(i32, i32),
    Rect { width: u32, height: u32 },
}

#[derive(Deserialize, Debug, PartialEq, Eq, Hash)]
struct Id(u32);

#[test]
fn test_should_parse_enum_variants() {
    let result: Vec<Shape> = umt_parse_json(
        r#"["Empty", {"Empty": null}, {"Circle": 2}, {"Line": [-1, 3]}, {"Rect": {"width": 4, "height": 5}}]"#,
    )
    .unwrap();
    assert_eq!(
        result,
        vec![
            Shape::Empty,
            Shape::Empty,
            Shape::Circle(2),
            Shape::Line(-1, 3),
            Shape::Rect {
                width: 4,
                height: 5
            },
        ]
    );
}

#[test]
fn test_should_reject_invalid_enum_values() {
    assert!(umt_parse_json::<Shape>(r#"{"Circle": 1, "Empty": null}"#).is_err());
    assert!(umt_parse_json::<Shape>("{}").is_err());
    assert!(umt_parse_json::<Shape>("1").is_err());
    assert!(umt_parse_json::<Shape>(r#""Square""#).is_err());
}

#[test]
fn test_should_parse_present_optional_value() {
    assert_eq!(umt_parse_json::<Option<i32>>("-5").unwrap(), Some(-5));
}

#[test]
fn test_should_parse_newtype_struct() {
    assert_eq!(umt_parse_json::<Id>("7").unwrap(), Id(7));
}

#[test]
fn test_should_parse_128_bit_integers() {
    for value in [
        i128::MIN,
        i128::from(i64::MIN) - 1,
        -1,
        0,
        1 << 64,
        i128::MAX,
    ] {
        assert_eq!(umt_parse_json::<i128>(&value.to_string()).unwrap(), value);
    }
    for value in [0, 1 << 64, u128::MAX] {
        assert_eq!(umt_parse_json::<u128>(&value.to_string()).unwrap(), value);
    }
    assert_eq!(umt_parse_json::<i128>("-0").unwrap(), 0);
    assert_eq!(
        umt_parse_json::<HashMap<i128, u128>>(
            r#"{"-9223372036854775809": 18446744073709551616, "constructor": 1}"#
        )
        .unwrap(),
        HashMap::from([(-9223372036854775809, 18446744073709551616)])
    );
}

#[test]
fn test_should_reject_values_outside_128_bit_integer_types() {
    for json in [
        "170141183460469231731687303715884105728",
        "-170141183460469231731687303715884105729",
        "1.0",
        "1e2",
        r#""1""#,
        "null",
    ] {
        assert!(umt_parse_json::<i128>(json).is_err(), "{}", json);
    }
    for json in ["340282366920938463463374607431768211456", "-1", "-0", "1.0"] {
        assert!(umt_parse_json::<u128>(json).is_err(), "{}", json);
    }
}

#[test]
fn test_should_read_wide_integers_as_floats() {
    assert_eq!(
        umt_parse_json::<f64>("18446744073709551616").unwrap(),
        18446744073709551616.0
    );
    assert!(umt_parse_json::<u64>("18446744073709551616").is_err());
}

#[test]
fn test_should_parse_scalar_map_keys() {
    assert_eq!(
        umt_parse_json::<HashMap<i32, String>>(r#"{"-1": "a", "2": "b"}"#).unwrap(),
        HashMap::from([(-1, "a".to_string()), (2, "b".to_string())])
    );
    assert_eq!(
        umt_parse_json::<HashMap<bool, i32>>(r#"{"true": 1, "false": 0}"#).unwrap(),
        HashMap::from([(true, 1), (false, 0)])
    );
    for json in [r#"{"x": 1}"#, r#"{" 1": 1}"#, r#"{"1 ": 1}"#] {
        assert!(
            umt_parse_json::<HashMap<i32, i32>>(json).is_err(),
            "{}",
            json
        );
    }
}

#[test]
fn test_should_keep_numeric_text_in_string_map_keys() {
    assert_eq!(
        umt_parse_json::<HashMap<String, i32>>(r#"{"1": 1}"#).unwrap(),
        HashMap::from([("1".to_string(), 1)])
    );
}

#[test]
fn test_should_parse_wrapped_map_keys() {
    assert_eq!(
        umt_parse_json::<HashMap<Id, i32>>(r#"{"7": 1}"#).unwrap(),
        HashMap::from([(Id(7), 1)])
    );
    assert_eq!(
        umt_parse_json::<HashMap<Option<u8>, i32>>(r#"{"7": 1}"#).unwrap(),
        HashMap::from([(Some(7), 1)])
    );
    assert_eq!(
        umt_parse_json::<HashMap<Shape, i32>>(r#"{"Empty": 1}"#).unwrap(),
        HashMap::from([(Shape::Empty, 1)])
    );
}
