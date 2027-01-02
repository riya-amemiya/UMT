use super::umt_math_separator;
use crate::re;
use matchador::Regex;
use std::sync::LazyLock;

static MUL_OR_EXP_RE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\d+\.?(\d+)?(\*|\^)\d+\.?(\d+)?").unwrap());

/// Expands square of n into a sum of simpler multiplications.
///
/// This function converts expressions like n^2 or n*n into a sum of simpler
/// multiplications using the distributive property. For example, 1250^2 is
/// converted to (1000 + 200 + 50)^2 = 1500*1000 + 400*100 + 200*100 + 50*50.
/// An expansion that reproduces its own input, such as `"5*5+0*0"` for
/// `"5*5"`, is returned after the first repetition instead of being expanded
/// forever.
///
/// # Arguments
///
/// * `equation` - Mathematical expression to convert.
///
/// # Returns
///
/// Converted expression.
///
/// # Examples
///
/// ```
/// use umt_rust::math::umt_math_converter;
///
/// let result = umt_math_converter("1250*1250");
/// assert_eq!(result, "1500*1000+400*100+200*100+50*50");
/// ```
pub fn umt_math_converter(equation: &str) -> String {
    let mut converted_equation = equation.to_string();

    loop {
        let capture = match re::find(&MUL_OR_EXP_RE, &converted_equation) {
            Some(m) => m.as_str().to_string(),
            None => return converted_equation,
        };

        // Split by * or ^
        let parts: Vec<&str> = capture.split(['*', '^']).collect();
        if parts.len() != 2 {
            return converted_equation;
        }

        let operand1 = parts[0];
        let operand2 = parts[1];

        // Determine operator
        let operator = if capture.contains('*') { "*" } else { "^" };

        if operand1 == operand2 || operator == "^" {
            let operand1_val: i32 = match operand1.parse() {
                Ok(v) => v,
                Err(_) => return converted_equation,
            };
            let sep_result = umt_math_separator(operand1_val);
            let (primary, remainder) = if sep_result[0] == 0 {
                (operand1_val, 0)
            } else {
                (sep_result[0], sep_result[1])
            };

            if primary == 0 {
                return converted_equation;
            }

            let square = if remainder <= 100 {
                format!("{}*{}", remainder, remainder)
            } else {
                umt_math_converter(&format!("{}*{}", remainder, remainder))
            };
            let expanded = format!("{}*{}+{}", operand1_val + remainder, primary, square);

            if expanded == converted_equation {
                return expanded;
            }

            converted_equation = expanded;
        } else {
            return converted_equation;
        }
    }
}
