import unittest
from datetime import datetime

from src.date import add_business_days, business_days_between


class TestAddBusinessDays(unittest.TestCase):
    def test_adds_one_business_day_from_friday_to_monday(self):
        result = add_business_days(datetime(2025, 4, 18, 9, 30), 1)
        self.assertEqual(result, datetime(2025, 4, 21, 9, 30))

    def test_adds_one_business_day_from_saturday_to_monday(self):
        result = add_business_days(datetime(2025, 4, 19), 1)
        self.assertEqual(result.day, 21)

    def test_subtracts_one_business_day_from_monday_to_friday(self):
        result = add_business_days(datetime(2025, 4, 21), -1)
        self.assertEqual(result.day, 18)

    def test_returns_a_clone_when_amount_is_zero(self):
        saturday = datetime(2025, 4, 19, 12, 0)
        result = add_business_days(saturday, 0)
        self.assertEqual(result, saturday)
        self.assertIsNot(result, saturday)

    def test_skips_holidays_when_walking_forward(self):
        result = add_business_days(datetime(2025, 4, 21), 1, [datetime(2025, 4, 22)])
        self.assertEqual(result.day, 23)

    def test_skips_holidays_when_walking_backward(self):
        result = add_business_days(datetime(2025, 4, 23), -1, [datetime(2025, 4, 22)])
        self.assertEqual(result.day, 21)

    def test_does_not_mutate_the_input_date(self):
        friday = datetime(2025, 4, 18)
        add_business_days(friday, 1)
        self.assertEqual(friday, datetime(2025, 4, 18))

    def test_adds_full_weeks_of_weekdays_in_a_single_jump(self):
        friday = datetime(2025, 4, 18, 9, 30)
        plus_five = add_business_days(friday, 5)
        self.assertEqual(plus_five, datetime(2025, 4, 25, 9, 30))

        self.assertEqual(add_business_days(datetime(2025, 4, 19), 5).day, 25)
        self.assertEqual(add_business_days(datetime(2025, 4, 20), 5).day, 25)
        self.assertEqual(add_business_days(datetime(2025, 4, 21), 5).day, 28)
        self.assertEqual(add_business_days(datetime(2025, 4, 19), -5).day, 14)
        self.assertEqual(add_business_days(datetime(2025, 4, 20), -5).day, 14)
        self.assertEqual(add_business_days(datetime(2025, 4, 21), -5).day, 14)

    def test_adds_a_year_of_weekdays_without_walking_each_day(self):
        start = datetime(2025, 4, 18, 9, 30)
        in_one_year = add_business_days(start, 260)
        self.assertEqual(in_one_year, datetime(2026, 4, 17, 9, 30))
        self.assertEqual(business_days_between(start, in_one_year), 260)

        in_ten_years = add_business_days(start, 2608)
        self.assertEqual(in_ten_years, datetime(2035, 4, 18, 9, 30))
        self.assertEqual(business_days_between(start, in_ten_years), 2608)

        holidays = [datetime(2025, 5, 5), datetime(2025, 12, 25)]
        with_holidays = add_business_days(start, 258, holidays)
        self.assertEqual(business_days_between(start, with_holidays, holidays), 258)

    def test_extends_past_weekday_holidays_after_the_week_jump(self):
        monday = datetime(2025, 4, 21)
        holidays = [datetime(2025, 4, 23), datetime(2025, 4, 23, 15)]
        result = add_business_days(monday, 5, holidays)
        self.assertEqual(result.day, 29)

    def test_ignores_weekend_holidays_and_holidays_outside_the_walked_range(self):
        self.assertEqual(
            add_business_days(datetime(2025, 4, 18), 5, [datetime(2025, 4, 19)]).day,
            25,
        )
        self.assertEqual(
            add_business_days(datetime(2025, 4, 21), 5, [datetime(2025, 4, 21)]).day,
            28,
        )
        self.assertEqual(
            add_business_days(datetime(2025, 4, 21), 4, [datetime(2025, 4, 26)]).day,
            25,
        )

    def test_skips_weekday_holidays_on_a_backward_week_jump(self):
        result = add_business_days(datetime(2025, 4, 28), -5, [datetime(2025, 4, 23)])
        self.assertEqual(result.day, 18)


if __name__ == "__main__":
    unittest.main()
