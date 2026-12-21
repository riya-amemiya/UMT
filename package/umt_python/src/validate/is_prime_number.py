import math


def is_prime_number(n: int | float) -> bool:
    """
    Determines if a number is prime.

    Args:
        n: Number to check (must be an integer or a float representing an integer).

    Returns:
        True if the number is prime, False otherwise.

    Example:
        >>> is_prime_number(2)
        True
        >>> is_prime_number(17)
        True
        >>> is_prime_number(4)
        False
        >>> is_prime_number(1)
        False
        >>> is_prime_number(-3)
        False
    """
    if isinstance(n, bool):
        return False

    if isinstance(n, float):
        if not n.is_integer():
            return False
        n = int(n)

    if not isinstance(n, int):
        return False

    if n <= 1:
        return False

    if n <= 3:
        return True

    if n % 2 == 0 or n % 3 == 0:
        return False

    limit = math.isqrt(n)
    index = 5
    while index <= limit:
        if n % index == 0 or n % (index + 2) == 0:
            return False
        index += 6
    return True
