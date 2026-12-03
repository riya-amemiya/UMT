import math


def factorial(x: int) -> int:
    """
    Calculate factorial of a number.

    Args:
        x: Number to calculate factorial for.

    Returns:
        The factorial of x.

    Example:
        >>> factorial(5)
        120
        >>> factorial(0)
        1
    """
    if x <= 1:
        return 1
    return math.factorial(x)
