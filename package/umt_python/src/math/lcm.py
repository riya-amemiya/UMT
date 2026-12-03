import math

from .division import division
from .gcd import gcd
from .multiplication import multiplication
from .value_swap import value_swap


def lcm(x: float, y: float, *z: float) -> float:
    """
    Least Common Multiple (LCM).

    Args:
        x: First number.
        y: Second number.
        *z: Additional numbers (optional).

    Returns:
        The LCM of all input numbers, or 0 if any of them is 0.

    Example:
        >>> lcm(2, 3)
        6
        >>> lcm(4, 6)
        12
        >>> lcm(2, 3, 4)
        12
    """
    if x == 0 or y == 0:
        return 0

    if isinstance(x, int):
        xi = abs(x)
    elif isinstance(x, float) and x.is_integer():
        xi = int(abs(x))
    else:
        return _lcm_fold(x, y, z)

    if isinstance(y, int):
        yi = abs(y)
    elif isinstance(y, float) and y.is_integer():
        yi = int(abs(y))
    else:
        return _lcm_fold(x, y, z)

    if not z:
        return float(math.lcm(xi, yi))

    ints = [xi, yi]
    for v in z:
        if v == 0:
            return 0
        if isinstance(v, int):
            ints.append(abs(v))
        elif isinstance(v, float) and v.is_integer():
            ints.append(int(abs(v)))
        else:
            return _lcm_fold(x, y, z)
    return float(math.lcm(*ints))


def _lcm_fold(x: float, y: float, z: tuple[float, ...]) -> float:
    result = _lcm_pair(x, y)
    for value in z:
        result = _lcm_pair(result, value)
    return result


def _lcm_pair(x: float, y: float) -> float:
    """Computes the LCM of two numbers."""
    if x == 0 or y == 0:
        return 0
    new_x, new_y = value_swap(abs(x), abs(y))
    return multiplication(division(new_x, gcd(new_x, new_y)), new_y)
