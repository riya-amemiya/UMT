/// Converts Base64 to string
///
/// # Arguments
/// * `base64_string` - Base64 encoded string
///
/// # Returns
/// Result containing decoded string or error
///
/// # Example
/// ```
/// use umt_rust::string::umt_from_base64;
/// assert_eq!(umt_from_base64("SGVsbG8gV29ybGQ=").unwrap(), "Hello World");
/// ```
#[inline]
pub fn umt_from_base64(base64_string: &str) -> Result<String, String> {
    if !base64_string.len().is_multiple_of(4) {
        return Err("Invalid Base64 string".to_string());
    }

    radixty::decode(base64_string.as_bytes())
        .map_err(|_| "Invalid Base64 string".to_string())
        .and_then(|bytes| {
            String::from_utf8(bytes).map_err(|_| "Invalid UTF-8 sequence".to_string())
        })
}
