use crate::re;
use matchador::Regex;
use std::borrow::Cow;
use std::sync::LazyLock;

static TAG_RE: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"<[^<>]*>").unwrap());

/// Removes HTML/XML tags from a string, keeping the text content.
///
/// Unlike escaping, this deletes the tags entirely. The removal repeats until
/// the string is stable so that nested constructs (e.g. `"<sc<script>ript>"`)
/// cannot survive a single pass.
///
/// # Arguments
/// * `s` - The string to strip
///
/// # Returns
/// The string with tags removed
///
/// # Examples
/// ```
/// use umt_rust::string::umt_strip_tags;
/// assert_eq!(umt_strip_tags("<p>Hello <b>World</b></p>"), "Hello World");
/// assert_eq!(umt_strip_tags("<sc<script>ript>"), "");
/// ```
pub fn umt_strip_tags(s: &str) -> String {
    let mut result = s.to_string();
    while let Cow::Owned(next) = re::replace_all(&TAG_RE, &result, "") {
        result = next;
    }
    result
}
