import unittest

from src.string import damerau_levenshtein_distance, levenshtein_distance


class TestDamerauLevenshteinDistance(unittest.TestCase):
    def test_docstring_examples(self):
        self.assertEqual(damerau_levenshtein_distance("ca", "ac"), 1)
        self.assertEqual(damerau_levenshtein_distance("kitten", "sitting"), 3)
        self.assertEqual(damerau_levenshtein_distance("ca", "abc"), 3)

    def test_identical(self):
        self.assertEqual(damerau_levenshtein_distance("hello", "hello"), 0)
        self.assertEqual(damerau_levenshtein_distance("", ""), 0)

    def test_empty(self):
        self.assertEqual(damerau_levenshtein_distance("", "abc"), 3)
        self.assertEqual(damerau_levenshtein_distance("abc", ""), 3)

    def test_adjacent_transposition(self):
        self.assertEqual(damerau_levenshtein_distance("ab", "ba"), 1)
        self.assertEqual(levenshtein_distance("ab", "ba"), 2)
        self.assertEqual(damerau_levenshtein_distance("abcd", "acbd"), 1)
        self.assertEqual(damerau_levenshtein_distance("abcdef", "badcfe"), 3)

    def test_single_edits(self):
        self.assertEqual(damerau_levenshtein_distance("a", "b"), 1)
        self.assertEqual(damerau_levenshtein_distance("cat", "cats"), 1)
        self.assertEqual(damerau_levenshtein_distance("cats", "cat"), 1)

    def test_transposition_not_cheaper(self):
        self.assertEqual(damerau_levenshtein_distance("aax", "aay"), 1)

    def test_symmetric(self):
        self.assertEqual(damerau_levenshtein_distance("abc", "ca"), 3)
        self.assertEqual(damerau_levenshtein_distance("sitting", "kitten"), 3)

    def test_compares_code_points(self):
        self.assertEqual(damerau_levenshtein_distance("\U0001f600x", "x\U0001f600"), 1)

    def test_case_sensitive(self):
        self.assertEqual(damerau_levenshtein_distance("Hello", "hello"), 1)
        self.assertEqual(damerau_levenshtein_distance("ABC", "abc"), 3)

    def test_unicode(self):
        self.assertEqual(damerau_levenshtein_distance("café", "cafe"), 1)
        self.assertEqual(damerau_levenshtein_distance("😀", "😁"), 1)
        self.assertEqual(damerau_levenshtein_distance("こんにちは", "こんばんは"), 2)

    def test_matches_builtin_min_path(self):
        samples = [
            ("ca", "ac"),
            ("kitten", "sitting"),
            ("", "hello"),
            ("hello", ""),
            ("ab", "ba"),
            ("abcd", "acbd"),
            ("abcdef", "badcfe"),
            ("aax", "aay"),
            ("café", "cafe"),
            ("こんにちは", "こんばんは"),
            ("\U0001f600x", "x\U0001f600"),
            ("a" * 32, "b" * 32),
            ("prefix", "prefix-and-more"),
            ("and-more-suffix", "suffix"),
        ]
        for left, right in samples:
            with self.subTest(left=left, right=right):
                self.assertEqual(
                    damerau_levenshtein_distance(left, right),
                    _min_path_distance(left, right),
                )


def _min_path_distance(string1: str, string2: str) -> int:
    if string1 == string2:
        return 0
    if len(string1) <= len(string2):
        short, long = string1, string2
    else:
        short, long = string2, string1
    short_length = len(short)
    long_length = len(long)
    if short_length == 0:
        return long_length
    rows = [
        list(range(short_length + 1)),
        [0] * (short_length + 1),
        [0] * (short_length + 1),
    ]
    for row_index in range(1, long_length + 1):
        current = rows[row_index % 3]
        previous = rows[(row_index + 2) % 3]
        before_previous = rows[(row_index + 1) % 3]
        long_char = long[row_index - 1]
        current[0] = row_index
        for col_index in range(1, short_length + 1):
            short_char = short[col_index - 1]
            cost = 0 if short_char == long_char else 1
            best = min(
                previous[col_index] + 1,
                current[col_index - 1] + 1,
                previous[col_index - 1] + cost,
            )
            if (
                row_index > 1
                and col_index > 1
                and long_char == short[col_index - 2]
                and long[row_index - 2] == short_char
            ):
                best = min(best, before_previous[col_index - 2] + 1)
            current[col_index] = best
    return rows[long_length % 3][short_length]


if __name__ == "__main__":
    unittest.main()
