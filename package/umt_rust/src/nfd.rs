use runicode::{GeneralCategory, decompose, general_category, is_nfc, nfc};

const HIGHEST_CLASS_MARK: char = '\u{0345}';

pub(crate) fn nfd(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut marks = String::new();
    for c in s.chars().flat_map(decomposed) {
        if is_reorderable(c) {
            marks.push(c);
        } else {
            out.push_str(&nfc(&marks));
            marks.clear();
            out.push(c);
        }
    }
    out.push_str(&nfc(&marks));
    out
}

fn decomposed(c: char) -> impl Iterator<Item = char> {
    let parts = decompose(u32::from(c));
    let len = parts.map_or(1, |parts| parts.as_slice().len());
    (0..len).map(move |i| {
        parts
            .and_then(|parts| char::from_u32(parts.as_slice()[i]))
            .unwrap_or(c)
    })
}

fn is_reorderable(c: char) -> bool {
    matches!(
        general_category(u32::from(c)),
        GeneralCategory::NonspacingMark
            | GeneralCategory::SpacingMark
            | GeneralCategory::EnclosingMark
    ) && (c == HIGHEST_CLASS_MARK || !is_nfc(&String::from_iter([HIGHEST_CLASS_MARK, c])))
}
