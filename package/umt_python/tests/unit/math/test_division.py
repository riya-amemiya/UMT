import math
import unittest

from src.math import division


class TestDivision(unittest.TestCase):
    def test_basic_cases(self):
        self.assertEqual(division(6, 3), 2.0)
        self.assertAlmostEqual(division(0.1, 0.2), 0.5)

    def test_with_remainder(self):
        result = division(10, 3, False)
        self.assertEqual(result[0], 3)
        self.assertEqual(result[1], 1)

    def test_division_by_zero(self):
        self.assertTrue(math.isnan(division(1, 0)))
        result = division(1, 0, False)
        self.assertTrue(math.isnan(result[0]))
        self.assertTrue(math.isnan(result[1]))

    def test_docstring_example(self):
        self.assertAlmostEqual(division(0.1, 0.2), 0.5)
        result = division(10, 3, False)
        self.assertEqual(result[0], 3)
        self.assertEqual(result[1], 1)

    def test_matches_native_division_for_integers(self):
        self.assertEqual(division(10, 2), 10 / 2)
        self.assertEqual(division(7, 2), 7 / 2)
        self.assertEqual(division(1, 3), 1 / 3)
        self.assertEqual(division(-10, 2), -10 / 2)
        self.assertEqual(division(10, -2), 10 / -2)
        self.assertEqual(division(-10, -2), -10 / -2)
        self.assertEqual(division(1_000_000, 1_000_000), 1_000_000 / 1_000_000)
        self.assertEqual(division(1.0, 2.0), 1 / 2)
        self.assertEqual(division(0, -1), float(0) / float(-1))

    def test_keeps_decimal_quotient_exact(self):
        self.assertEqual(division(0.1, 0.2), 0.5)
        self.assertEqual(division(2, 0.5), 4)
        self.assertEqual(division(0.5, 2), 0.25)
        self.assertEqual(division(2.0, 0.5), 4.0)


if __name__ == "__main__":
    unittest.main()
