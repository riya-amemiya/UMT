import math
import unittest

from src.math import lcm


class TestLcm(unittest.TestCase):
    def test_basic_cases(self):
        self.assertEqual(lcm(2, 3), 6)
        self.assertEqual(lcm(4, 6), 12)

    def test_edge_cases(self):
        self.assertEqual(lcm(0, 5), 0)
        self.assertEqual(lcm(5, 0), 0)

    def test_docstring_example(self):
        self.assertEqual(lcm(2, 3), 6)
        self.assertEqual(lcm(4, 6), 12)
        self.assertEqual(lcm(2, 3, 4), 12)

    def test_more_than_two_numbers(self):
        self.assertEqual(lcm(4, 6, 8, 12), 24)
        self.assertEqual(lcm(-2, 3, -5), 30)
        self.assertEqual(lcm(1.5, 2.5, 3), 15)

    def test_more_than_two_numbers_with_zero(self):
        self.assertEqual(lcm(2, 3, 0), 0)
        self.assertEqual(lcm(2, 0, 5), 0)

    def test_matches_native_lcm_for_integers(self):
        self.assertEqual(lcm(2, 3), float(math.lcm(2, 3)))
        self.assertEqual(lcm(4, 6, 8, 12), float(math.lcm(4, 6, 8, 12)))
        self.assertEqual(lcm(-2, 3, -5), float(math.lcm(2, 3, 5)))
        self.assertEqual(lcm(12_345, 67_890), float(math.lcm(12_345, 67_890)))
        self.assertEqual(lcm(1.0, 5.0), float(math.lcm(1, 5)))
        self.assertEqual(lcm(2.0, 3.0, 4.0), float(math.lcm(2, 3, 4)))

    def test_keeps_decimal_lcm_exact(self):
        self.assertEqual(lcm(0.5, 1.5), 1.5)
        self.assertEqual(lcm(2.5, 5), 5)
        self.assertEqual(lcm(1.5, 3), 3)
        self.assertEqual(lcm(2, 0.5), 2)
        self.assertEqual(lcm(1.5, 2.5, 3), 15)


if __name__ == "__main__":
    unittest.main()
