use super::json_deserializer::JsonDeserializer;
use crate::object::remove_prototype::DANGEROUS_KEYS;
use ninjson::Value;
use serde::de::DeserializeOwned;

/// Error type for JSON parsing failures
#[derive(Debug, Clone, PartialEq)]
pub struct JsonParseError {
    pub message: String,
}

impl std::fmt::Display for JsonParseError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.message)
    }
}

impl std::error::Error for JsonParseError {}

impl From<ninjson::Error> for JsonParseError {
    fn from(err: ninjson::Error) -> Self {
        JsonParseError {
            message: err.to_string(),
        }
    }
}

impl From<serde::de::value::Error> for JsonParseError {
    fn from(err: serde::de::value::Error) -> Self {
        JsonParseError {
            message: err.to_string(),
        }
    }
}

/// Removes prototype-polluting keys from every object in a parsed JSON value.
fn strip_dangerous_keys(value: Value) -> Value {
    match value {
        Value::Object(map) => Value::Object(
            map.into_iter()
                .filter(|(key, _)| !DANGEROUS_KEYS.contains(&key.as_str()))
                .map(|(key, nested)| (key, strip_dangerous_keys(nested)))
                .collect(),
        ),
        Value::Array(items) => Value::Array(items.into_iter().map(strip_dangerous_keys).collect()),
        _ => value,
    }
}

/// Parses a JSON string into a typed Rust value.
///
/// Like the TypeScript `parseJson`, the keys `__proto__`, `constructor` and
/// `prototype` are stripped from every parsed object.
///
/// # Arguments
///
/// * `json` - A JSON string to parse
///
/// # Returns
///
/// Returns `Ok(T)` with the parsed value on success,
/// or `Err(JsonParseError)` if parsing fails.
///
/// # Example
///
/// ```
/// use umt_rust::tool::umt_parse_json;
/// use serde::Deserialize;
///
/// #[derive(Deserialize, Debug, PartialEq)]
/// struct Person {
///     name: String,
///     age: i32,
/// }
///
/// let json = r#"{"name": "John", "age": 30}"#;
/// let person: Person = umt_parse_json(json).unwrap();
/// assert_eq!(person.name, "John");
/// assert_eq!(person.age, 30);
/// ```
#[inline]
pub fn umt_parse_json<T: DeserializeOwned>(json: &str) -> Result<T, JsonParseError> {
    T::deserialize(JsonDeserializer(umt_parse_json_value(json)?)).map_err(JsonParseError::from)
}

/// Parses a JSON string into a ninjson::Value.
///
/// This is useful when you don't know the structure of the JSON beforehand.
///
/// # Arguments
///
/// * `json` - A JSON string to parse
///
/// # Returns
///
/// Returns `Ok(ninjson::Value)` on success,
/// or `Err(JsonParseError)` if parsing fails.
///
/// # Example
///
/// ```
/// use umt_rust::tool::umt_parse_json_value;
///
/// let json = r#"{"key": "value"}"#;
/// let value = umt_parse_json_value(json).unwrap();
/// assert_eq!(value.get("key").unwrap().as_str(), Some("value"));
/// ```
#[inline]
pub fn umt_parse_json_value(json: &str) -> Result<ninjson::Value, JsonParseError> {
    let value = ninjson::parse(json)?;
    let may_contain_dangerous_key =
        json.contains('\\') || DANGEROUS_KEYS.iter().any(|key| json.contains(key));
    Ok(if may_contain_dangerous_key {
        strip_dangerous_keys(value)
    } else {
        value
    })
}
