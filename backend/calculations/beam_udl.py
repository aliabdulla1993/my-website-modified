"""Preliminary response of a simply supported beam under a full-span UDL."""

from math import isfinite
from typing import Optional, TypedDict


class BeamUDLResults(TypedDict):
    reaction_each_support_kn: float
    maximum_shear_kn: float
    maximum_moment_knm: float
    midspan_deflection_mm: float
    span_deflection_ratio: Optional[float]


def calculate_simply_supported_udl(
    span_m: float,
    udl_kn_per_m: float,
    elastic_modulus_gpa: float,
    second_moment_mm4: float,
) -> BeamUDLResults:
    """Return elastic beam response using the stated input units.

    Assumptions: a prismatic, simply supported beam; constant elastic modulus
    and second moment of area; a uniformly distributed load over the full span;
    small-deflection Euler-Bernoulli behaviour. Point loads, self-weight,
    shear deformation, load combinations, and design factors are excluded.
    """
    inputs = (span_m, udl_kn_per_m, elastic_modulus_gpa, second_moment_mm4)
    if not all(isfinite(value) for value in inputs):
        raise ValueError("All inputs must be finite numbers.")
    if span_m <= 0:
        raise ValueError("Span must be greater than zero.")
    if udl_kn_per_m < 0:
        raise ValueError("The uniformly distributed load cannot be negative.")
    if elastic_modulus_gpa <= 0 or second_moment_mm4 <= 0:
        raise ValueError("Elastic modulus and second moment of area must be greater than zero.")

    # Convert to a consistent N-mm system for the elastic deflection equation:
    # 1 kN/m = 1 N/mm, 1 m = 1000 mm, and 1 GPa = 1000 N/mm².
    span_mm = span_m * 1000
    udl_n_per_mm = udl_kn_per_m
    elastic_modulus_n_per_mm2 = elastic_modulus_gpa * 1000

    try:
        # For a full-span UDL on simple supports: R = wL/2 and Mmax = wL²/8.
        reaction_each_support_kn = udl_kn_per_m * span_m / 2
        maximum_shear_kn = reaction_each_support_kn
        maximum_moment_knm = udl_kn_per_m * span_m**2 / 8

        # Midspan elastic deflection: 5wL⁴/(384EI), with w in N/mm and L in mm.
        midspan_deflection_mm = (
            5
            * udl_n_per_mm
            * span_mm**4
            / (384 * elastic_modulus_n_per_mm2 * second_moment_mm4)
        )
    except (OverflowError, ZeroDivisionError) as error:
        raise ValueError("The selected inputs are too large to calculate safely.") from error

    span_deflection_ratio = (
        span_mm / midspan_deflection_mm if midspan_deflection_mm > 0 else None
    )
    results = (
        reaction_each_support_kn,
        maximum_shear_kn,
        maximum_moment_knm,
        midspan_deflection_mm,
    )
    if not all(isfinite(value) for value in results):
        raise ValueError("The selected inputs produce a non-finite result.")
    if span_deflection_ratio is not None and not isfinite(span_deflection_ratio):
        raise ValueError("The selected inputs produce a non-finite span/deflection ratio.")

    return {
        "reaction_each_support_kn": reaction_each_support_kn,
        "maximum_shear_kn": maximum_shear_kn,
        "maximum_moment_knm": maximum_moment_knm,
        "midspan_deflection_mm": midspan_deflection_mm,
        "span_deflection_ratio": span_deflection_ratio,
    }
