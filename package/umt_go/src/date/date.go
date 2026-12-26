package date

import (
	"fmt"
	"strconv"
	"strings"
	"time"
)

// IsLeapYear determines if a given year is a leap year.
func IsLeapYear(year int) bool {
	return (year%4 == 0 && year%100 != 0) || year%400 == 0
}

// DayOfWeek returns the name of the day of the week for a given date.
// Returns the full English name, e.g. "Monday", "Tuesday", etc.
func DayOfWeek(year, month, day int) string {
	t := time.Date(year, time.Month(month), day, 0, 0, 0, 0, time.UTC)
	return t.Weekday().String()
}

// Birthday calculates the age based on a birth date.
// Uses the current time to determine age.
func Birthday(year, month, day int) int {
	now := time.Now()
	birthDate := time.Date(year, time.Month(month), day, 0, 0, 0, 0, time.UTC)

	currentYear := now.Year()
	birthYear := birthDate.Year()

	age := currentYear - birthYear

	// Check if birthday hasn't occurred yet this year
	thisYearBirthday := time.Date(currentYear, birthDate.Month(), birthDate.Day(), 0, 0, 0, 0, time.UTC)
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)

	if today.Before(thisYearBirthday) {
		age--
	}

	if age < 0 {
		return 0
	}

	return age
}

// DateRange generates a slice of dates from start to end (inclusive), with one-day steps.
func DateRange(start, end time.Time) []time.Time {
	// Normalize to start of day
	start = time.Date(start.Year(), start.Month(), start.Day(), 0, 0, 0, 0, start.Location())
	end = time.Date(end.Year(), end.Month(), end.Day(), 0, 0, 0, 0, end.Location())

	var dates []time.Time
	current := start
	for !current.After(end) {
		dates = append(dates, current)
		current = current.AddDate(0, 0, 1)
	}
	return dates
}

// GetDay returns the day of the week as a number (0=Sunday, 6=Saturday).
func GetDay(year, month, day int) int {
	t := time.Date(year, time.Month(month), day, 0, 0, 0, 0, time.UTC)
	return int(t.Weekday())
}

// GetDayName converts a day number (0=Sunday) to a day name in the specified language.
// Supported languages: "en", "ja", "ko", "de", "fr". Default is "ja".
func GetDayName(dayNum int, lang string) string {
	dayList := map[string][]string{
		"de": {"So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"},
		"ko": {"일", "월", "화", "수", "목", "금", "토"},
		"en": {"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"},
		"ja": {"日", "月", "火", "水", "木", "金", "土"},
		"fr": {"Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"},
	}

	if lang == "" {
		lang = "ja"
	}

	days, ok := dayList[lang]
	if !ok {
		days = dayList["ja"]
	}

	if dayNum >= 0 && dayNum <= 6 {
		return days[dayNum]
	}
	// Default to Sunday for invalid day numbers
	return days[0]
}

var formatDateTokens = []string{
	"YYYY", "SSS", "YY", "MM", "DD", "HH", "hh", "mm", "ss", "M", "D", "d", "H", "h", "m", "s", "A", "a",
}

func writePaddedInt(b *strings.Builder, n, width int) {
	var buf [12]byte
	digits := strconv.AppendInt(buf[:0], int64(n), 10)
	if n < 0 {
		b.WriteByte('-')
		digits = digits[1:]
		width--
	}
	for i := len(digits); i < width; i++ {
		b.WriteByte('0')
	}
	b.Write(digits)
}

func hour12(hours int) int {
	h12 := hours % 12
	if h12 == 0 {
		return 12
	}
	return h12
}

// FormatDate formats a time.Time value using a custom format string.
// Supported tokens:
//   - YYYY: Full year (e.g., 2025)
//   - YY: Short year (e.g., 25)
//   - MM: Month with leading zero (01-12)
//   - M: Month without leading zero (1-12)
//   - DD: Day with leading zero (01-31)
//   - D: Day without leading zero (1-31)
//   - d: Day of week (0-6)
//   - HH: Hours with leading zero (00-23)
//   - H: Hours without leading zero (0-23)
//   - hh: Hours (12-hour) with leading zero (01-12)
//   - h: Hours (12-hour) without leading zero (1-12)
//   - mm: Minutes with leading zero (00-59)
//   - m: Minutes without leading zero (0-59)
//   - ss: Seconds with leading zero (00-59)
//   - s: Seconds without leading zero (0-59)
//   - SSS: Milliseconds with leading zeros (000-999)
//   - A: AM/PM
//   - a: am/pm
func FormatDate(t time.Time, format string) string {
	var b strings.Builder
	b.Grow(len(format) + 8)
	i := 0
	for i < len(format) {
		if format[i] == '[' {
			end := i + 1
			for end < len(format) && format[end] != ']' {
				end++
			}
			if end < len(format) {
				b.WriteString(format[i+1 : end])
				i = end + 1
				continue
			}
		}

		matched := false
		for _, token := range formatDateTokens {
			if i+len(token) <= len(format) && format[i:i+len(token)] == token {
				switch token {
				case "YYYY":
					writePaddedInt(&b, t.Year(), 4)
				case "YY":
					writePaddedInt(&b, t.Year()%100, 2)
				case "MM":
					writePaddedInt(&b, int(t.Month()), 2)
				case "M":
					writePaddedInt(&b, int(t.Month()), 1)
				case "DD":
					writePaddedInt(&b, t.Day(), 2)
				case "D":
					writePaddedInt(&b, t.Day(), 1)
				case "d":
					writePaddedInt(&b, int(t.Weekday()), 1)
				case "HH":
					writePaddedInt(&b, t.Hour(), 2)
				case "H":
					writePaddedInt(&b, t.Hour(), 1)
				case "hh":
					writePaddedInt(&b, hour12(t.Hour()), 2)
				case "h":
					writePaddedInt(&b, hour12(t.Hour()), 1)
				case "mm":
					writePaddedInt(&b, t.Minute(), 2)
				case "m":
					writePaddedInt(&b, t.Minute(), 1)
				case "ss":
					writePaddedInt(&b, t.Second(), 2)
				case "s":
					writePaddedInt(&b, t.Second(), 1)
				case "SSS":
					writePaddedInt(&b, t.Nanosecond()/1e6, 3)
				case "A":
					if t.Hour() < 12 {
						b.WriteString("AM")
					} else {
						b.WriteString("PM")
					}
				case "a":
					if t.Hour() < 12 {
						b.WriteString("am")
					} else {
						b.WriteString("pm")
					}
				}
				i += len(token)
				matched = true
				break
			}
		}

		if !matched {
			b.WriteByte(format[i])
			i++
		}
	}

	return b.String()
}

// Now returns the current time.
func Now() time.Time {
	return time.Now()
}

// NewDate creates a new time.Time for the given year, month, and day in UTC.
func NewDate(year, month, day int) time.Time {
	return time.Date(year, time.Month(month), day, 0, 0, 0, 0, time.UTC)
}

// GetTimezoneOffsetString returns the timezone offset of the given time as a
// string in the format "+HH:MM" or "-HH:MM".
//
// For example, JST (UTC+9) returns "+09:00", EST (UTC-5) returns "-05:00",
// and UTC returns "+00:00".
func GetTimezoneOffsetString(t time.Time) string {
	_, offset := t.Zone()
	sign := "+"
	if offset < 0 {
		sign = "-"
		offset = -offset
	}
	hours := offset / 3600
	minutes := (offset % 3600) / 60
	return fmt.Sprintf("%s%02d:%02d", sign, hours, minutes)
}
