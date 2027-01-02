use std::borrow::Cow;
use std::iter;
use std::ops::{Index, Range};

use matchador::{CaptureLocations, Regex};

pub(crate) struct Match<'h> {
    hay: &'h str,
    start: usize,
    end: usize,
}

impl<'h> Match<'h> {
    pub(crate) fn start(&self) -> usize {
        self.start
    }

    pub(crate) fn end(&self) -> usize {
        self.end
    }

    pub(crate) fn range(&self) -> Range<usize> {
        self.start..self.end
    }

    pub(crate) fn as_str(&self) -> &'h str {
        &self.hay[self.start..self.end]
    }
}

pub(crate) struct Captures<'h> {
    re: &'h Regex,
    hay: &'h str,
    locs: CaptureLocations,
}

impl<'h> Captures<'h> {
    pub(crate) fn get(&self, i: usize) -> Option<Match<'h>> {
        self.locs.get(i).map(|(start, end)| Match {
            hay: self.hay,
            start,
            end,
        })
    }

    pub(crate) fn name(&self, name: &str) -> Option<Match<'h>> {
        self.re
            .capture_names()
            .position(|group| group == Some(name))
            .and_then(|i| self.get(i))
    }
}

impl Index<usize> for Captures<'_> {
    type Output = str;

    fn index(&self, i: usize) -> &str {
        self.get(i).expect("no group at this index").as_str()
    }
}

pub(crate) fn find_iter<'h>(re: &Regex, hay: &'h str) -> impl Iterator<Item = Match<'h>> {
    re.find_iter(hay.as_bytes())
        .filter(|found| hay.is_char_boundary(found.start()) && hay.is_char_boundary(found.end()))
        .map(|found| Match {
            hay,
            start: found.start(),
            end: found.end(),
        })
}

pub(crate) fn find<'h>(re: &Regex, hay: &'h str) -> Option<Match<'h>> {
    find_iter(re, hay).next()
}

pub(crate) fn captures<'h>(re: &'h Regex, hay: &'h str) -> Option<Captures<'h>> {
    let mut locs = re.capture_locations();
    re.captures_read(&mut locs, hay.as_bytes())?;
    Some(Captures { re, hay, locs })
}

pub(crate) fn captures_iter<'h>(re: &'h Regex, hay: &'h str) -> impl Iterator<Item = Captures<'h>> {
    let mut at = 0;
    let mut last = None;
    iter::from_fn(move || {
        while at <= hay.len() {
            let mut locs = re.capture_locations();
            let found = re.captures_read_at(&mut locs, hay.as_bytes(), at)?;
            if found.is_empty()
                && (Some(found.end()) == last || !hay.is_char_boundary(found.start()))
            {
                at = found.end() + 1;
                continue;
            }
            last = Some(found.end());
            at = found.end();
            return Some(Captures { re, hay, locs });
        }
        None
    })
}

pub(crate) fn split<'h>(re: &Regex, hay: &'h str) -> Vec<&'h str> {
    let mut parts = Vec::new();
    let mut last = 0;
    for found in find_iter(re, hay) {
        parts.push(&hay[last..found.start()]);
        last = found.end();
    }
    parts.push(&hay[last..]);
    parts
}

pub(crate) fn replace_all<'h>(re: &Regex, hay: &'h str, rep: &str) -> Cow<'h, str> {
    splice(hay, find_iter(re, hay).map(|found| (found.range(), rep)))
}

pub(crate) fn replace_all_with<'h, R: AsRef<str>>(
    re: &'h Regex,
    hay: &'h str,
    mut rep: impl FnMut(&Captures<'h>) -> R,
) -> Cow<'h, str> {
    splice(
        hay,
        captures_iter(re, hay).filter_map(|caps| Some((caps.get(0)?.range(), rep(&caps)))),
    )
}

fn splice<'h, R: AsRef<str>>(
    hay: &'h str,
    mut parts: impl Iterator<Item = (Range<usize>, R)>,
) -> Cow<'h, str> {
    let Some(first) = parts.next() else {
        return Cow::Borrowed(hay);
    };
    let mut out = String::with_capacity(hay.len());
    let mut last = 0;
    for (span, rep) in iter::once(first).chain(parts) {
        out.push_str(&hay[last..span.start]);
        out.push_str(rep.as_ref());
        last = span.end;
    }
    out.push_str(&hay[last..]);
    Cow::Owned(out)
}
