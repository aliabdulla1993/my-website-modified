import unittest

from backend.calculations.beam_udl import calculate_simply_supported_udl


class SimplySupportedUDLTests(unittest.TestCase):
    def test_returns_reactions_moment_and_deflection_in_documented_units(self) -> None:
        result = calculate_simply_supported_udl(
            span_m=6,
            udl_kn_per_m=18,
            elastic_modulus_gpa=30,
            second_moment_mm4=800_000_000,
        )

        self.assertAlmostEqual(result["reaction_each_support_kn"], 54)
        self.assertAlmostEqual(result["maximum_shear_kn"], 54)
        self.assertAlmostEqual(result["maximum_moment_knm"], 81)
        self.assertAlmostEqual(result["midspan_deflection_mm"], 12.65625)
        self.assertAlmostEqual(result["span_deflection_ratio"], 6000 / 12.65625)

    def test_zero_load_has_zero_response_and_no_deflection_ratio(self) -> None:
        result = calculate_simply_supported_udl(
            span_m=6,
            udl_kn_per_m=0,
            elastic_modulus_gpa=30,
            second_moment_mm4=800_000_000,
        )

        self.assertEqual(result["maximum_moment_knm"], 0)
        self.assertEqual(result["midspan_deflection_mm"], 0)
        self.assertIsNone(result["span_deflection_ratio"])

    def test_rejects_non_physical_inputs(self) -> None:
        with self.assertRaisesRegex(ValueError, "Span"):
            calculate_simply_supported_udl(
                span_m=0,
                udl_kn_per_m=18,
                elastic_modulus_gpa=30,
                second_moment_mm4=800_000_000,
            )
        with self.assertRaisesRegex(ValueError, "cannot be negative"):
            calculate_simply_supported_udl(
                span_m=6,
                udl_kn_per_m=-1,
                elastic_modulus_gpa=30,
                second_moment_mm4=800_000_000,
            )

    def test_rejects_non_finite_inputs(self) -> None:
        with self.assertRaisesRegex(ValueError, "finite"):
            calculate_simply_supported_udl(
                span_m=float("inf"),
                udl_kn_per_m=18,
                elastic_modulus_gpa=30,
                second_moment_mm4=800_000_000,
            )


if __name__ == "__main__":
    unittest.main()
