/// Converts URL-safe Base64 (RFC 4648 section 5) to string
///
/// Padding is optional. Missing `=` characters are added up to a multiple
/// of four first, so partial padding such as `"Zg="` is accepted.
///
/// # Arguments
/// * `base64_url_string` - URL-safe Base64 encoded string, with or without `=` padding
///
/// # Returns
/// * `Ok(String)` - Decoded string
/// * `Err("Invalid Base64 string")` - If the input is not valid URL-safe Base64
/// * `Err("Invalid UTF-8 sequence")` - If the decoded bytes are not valid UTF-8
///
/// # Example
/// ```
/// use umt_rust::string::umt_decode_base64_url;
/// assert_eq!(umt_decode_base64_url("SGVsbG8gV29ybGQ").unwrap(), "Hello World");
/// assert_eq!(umt_decode_base64_url("SGVsbG8gV29ybGQ=").unwrap(), "Hello World");
/// ```
pub fn umt_decode_base64_url(base64_url_string: &str) -> Result<String, String> {
    let data = base64_url_string.trim_end_matches('=');
    let padding = base64_url_string.len() - data.len();
    if padding + (4 - base64_url_string.len() % 4) % 4 > 2 {
        return Err("Invalid Base64 string".to_string());
    }

    let mut filled = data.as_bytes().to_vec();
    filled.resize(data.len().next_multiple_of(4), b'A');

    radixty::decode_url_safe(&filled)
        .map_err(|_| "Invalid Base64 string".to_string())
        .and_then(|mut bytes| {
            bytes.truncate(data.len() * 3 / 4);
            String::from_utf8(bytes).map_err(|_| "Invalid UTF-8 sequence".to_string())
        })
}
