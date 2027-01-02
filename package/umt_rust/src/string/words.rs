use crate::re;
use matchador::Regex;
use std::sync::LazyLock;

static LOWER_UPPER_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"([\p{Ll}\p{N}])(\p{Lu})").unwrap());
static UPPER_UPPER_LOWER_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(\p{Lu})(\p{Lu}\p{Ll})").unwrap());
static SEPARATORS_RE: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"[^\p{L}\p{N}]+").unwrap());

/// Splits a string into words on case boundaries and non-alphanumeric separators.
///
/// Uses Unicode property escapes so CJK and other letters are preserved. When a
/// custom pattern is supplied, the matches of that pattern are returned directly.
///
/// # Arguments
/// * `s` - The string to split
/// * `pattern` - Optional custom matching pattern; defaults to a Unicode word matcher
///
/// # Returns
/// A vector of words
///
/// # Examples
/// ```
/// use umt_rust::string::umt_words;
/// assert_eq!(umt_words("helloWorld", None), vec!["hello", "World"]);
/// assert_eq!(umt_words("XMLHttpRequest", None), vec!["XML", "Http", "Request"]);
/// ```
pub fn umt_words(s: &str, pattern: Option<&Regex>) -> Vec<String> {
    if let Some(pattern) = pattern {
        return re::find_iter(pattern, s)
            .map(|m| m.as_str().to_string())
            .collect();
    }

    // Insert a space between a lowercase/number and an uppercase letter,
    // then between an uppercase letter and an uppercase-followed-by-lowercase.
    let step1 = re::replace_all_with(&LOWER_UPPER_RE, s, |caps| {
        format!("{} {}", &caps[1], &caps[2])
    });
    let with_boundaries = re::replace_all_with(&UPPER_UPPER_LOWER_RE, &step1, |caps| {
        format!("{} {}", &caps[1], &caps[2])
    });

    re::split(&SEPARATORS_RE, &with_boundaries)
        .into_iter()
        .filter(|part| !part.is_empty())
        .map(|part| part.to_string())
        .collect()
}
