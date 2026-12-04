import math
import unittest

from src.math import gcd


class TestGcd(unittest.TestCase):
    def test_basic_cases(self):
        self.assertEqual(gcd(12, 18), 6)
        self.assertEqual(gcd(12, 18, 24), 6)

    def test_floating_point(self):
        self.assertEqual(gcd(0.5, 0.25), 0.25)

    def test_edge_cases(self):
        self.assertEqual(gcd(0, 5), 5)
        self.assertEqual(gcd(5, 0), 5)

    def test_docstring_example(self):
        self.assertEqual(gcd(12, 18), 6)
        self.assertEqual(gcd(12, 18, 24), 6)
        self.assertEqual(gcd(0.5, 0.25), 0.25)

    def test_matches_native_gcd_for_integers(self):
        self.assertEqual(gcd(12, 18), float(math.gcd(12, 18)))
        self.assertEqual(gcd(12, 18, 24), float(math.gcd(12, 18, 24)))
        self.assertEqual(gcd(56, 48, 32, 24), float(math.gcd(56, 48, 32, 24)))
        self.assertEqual(gcd(-12, 18), float(math.gcd(12, 18)))
        self.assertEqual(gcd(12_345, 67_890), float(math.gcd(12_345, 67_890)))
        self.assertEqual(gcd(12.0, 18.0), float(math.gcd(12, 18)))
        self.assertEqual(gcd(12.0, 18.0, 24.0), float(math.gcd(12, 18, 24)))

    def test_keeps_decimal_gcd_exact(self):
        self.assertEqual(gcd(0.5, 0.25), 0.25)
        self.assertEqual(gcd(2.5, 1.5), 0.5)
        self.assertEqual(gcd(0.1, 0.3), 0.1)
        self.assertEqual(gcd(2, 0.5), 0.5)
        self.assertEqual(gcd(1.5, 2.5, 3), 0.5)


if __name__ == "__main__":
    unittest.main()
