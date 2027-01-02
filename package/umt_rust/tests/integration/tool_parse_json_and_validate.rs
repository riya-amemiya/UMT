//! Integration tests for JSON parsing and validation
//!
//! Tests the interaction between parse_json and validate functions to ensure:
//! - JSON strings are correctly parsed into objects
//! - Parsed objects match the expected schema (using validators)
//! - Type validation works for various data types (number, boolean)
//! - Nested object validation works correctly

use ninjson::Value;
use std::collections::HashMap;
use umt_rust::tool::{JsonParseError, umt_parse_json_value};
use umt_rust::validate::object::umt_validate_object;

fn fields(value: &Value) -> Option<HashMap<String, Value>> {
    match value {
        Value::Object(map) => Some(map.clone().into_iter().collect()),
        _ => None,
    }
}

fn parse_fields(json: &str) -> Result<HashMap<String, Value>, JsonParseError> {
    umt_parse_json_value(json).map(|value| fields(&value).expect("Value should be an object"))
}

fn is_number(value: &Value) -> bool {
    matches!(value, Value::Number(_))
}

fn is_boolean(value: &Value) -> bool {
    matches!(value, Value::Bool(_))
}

#[test]
fn should_parse_json_string_with_number_values() {
    let json_string = r#"{"key": 123}"#;
    let result = parse_fields(json_string).expect("JSON parsing should succeed for valid input");

    let mut validators: HashMap<String, Box<dyn Fn(&Value) -> bool>> = HashMap::new();
    validators.insert("key".to_string(), Box::new(is_number));

    let validation = umt_validate_object(&result, Some(&validators), None);
    assert!(validation.validate);
    assert_eq!(result.get("key"), Some(&json!(123)));
}

#[test]
fn should_parse_json_string_with_boolean_values() {
    let json_string = r#"{"key": true}"#;
    let result = parse_fields(json_string).expect("JSON parsing should succeed for valid input");

    let mut validators: HashMap<String, Box<dyn Fn(&Value) -> bool>> = HashMap::new();
    validators.insert("key".to_string(), Box::new(is_boolean));

    let validation = umt_validate_object(&result, Some(&validators), None);
    assert!(validation.validate);
    assert_eq!(result.get("key"), Some(&json!(true)));
}

#[test]
fn should_validate_nested_objects() {
    let json_string = r#"{"user": {"id": 1, "active": true}}"#;
    let result = parse_fields(json_string).expect("JSON parsing should succeed for valid input");

    let mut validators: HashMap<String, Box<dyn Fn(&Value) -> bool>> = HashMap::new();
    validators.insert(
        "user".to_string(),
        Box::new(|v| {
            if let Some(user) = fields(v) {
                let mut inner_validators: HashMap<String, Box<dyn Fn(&Value) -> bool>> =
                    HashMap::new();
                inner_validators.insert("id".to_string(), Box::new(is_number));
                inner_validators.insert("active".to_string(), Box::new(is_boolean));

                umt_validate_object(&user, Some(&inner_validators), None).validate
            } else {
                false
            }
        }),
    );

    let validation = umt_validate_object(&result, Some(&validators), None);
    assert!(validation.validate);

    let user = result.get("user").expect("Key 'user' should exist");
    assert_eq!(user.get("id"), Some(&json!(1)));
    assert_eq!(user.get("active"), Some(&json!(true)));
}

#[test]
fn should_handle_invalid_json_strings() {
    let invalid_json = "{key: invalid}";
    assert!(parse_fields(invalid_json).is_err());
}

#[test]
fn should_fail_validation_for_mismatched_types() {
    let json_string = r#"{"key": "123"}"#; // string instead of number
    let result = parse_fields(json_string).expect("JSON parsing should succeed for valid input");

    let mut validators: HashMap<String, Box<dyn Fn(&Value) -> bool>> = HashMap::new();
    validators.insert("key".to_string(), Box::new(is_number));

    let validation = umt_validate_object(&result, Some(&validators), None);
    assert!(!validation.validate);
}

#[test]
fn should_fail_validation_for_missing_required_fields() {
    let json_string = r#"{"id": 1}"#; // missing 'active' field
    let result = parse_fields(json_string).expect("JSON parsing should succeed for valid input");

    let mut validators: HashMap<String, Box<dyn Fn(&Value) -> bool>> = HashMap::new();
    validators.insert("id".to_string(), Box::new(is_number));
    validators.insert("active".to_string(), Box::new(is_boolean));

    let validation = umt_validate_object(&result, Some(&validators), None);
    assert!(!validation.validate);
    assert!(validation.message.contains("Missing required field"));
}
