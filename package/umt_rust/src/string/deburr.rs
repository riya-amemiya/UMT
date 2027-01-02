use crate::nfd::nfd;
use crate::re;
use matchador::Regex;
use std::sync::LazyLock;

static DIACRITIC_RE: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\p{Diacritic}").unwrap());

/// Removes diacritical marks from a string by decomposing characters and
/// stripping every character with the Unicode `Diacritic` property
/// (e.g. "é" becomes "e").
///
/// # Arguments
/// * `s` - The string to deburr
///
/// # Returns
/// The string without diacritical marks
///
/// # Examples
/// ```
/// use umt_rust::string::umt_deburr;
/// assert_eq!(umt_deburr("déjà vu"), "deja vu");
/// assert_eq!(umt_deburr("Crème brûlée"), "Creme brulee");
/// ```
#[inline]
pub fn umt_deburr(s: &str) -> String {
    re::replace_all(&DIACRITIC_RE, &nfd(s), "").into_owned()
}
