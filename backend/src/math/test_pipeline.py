"""Unit tests for pipeline.py.  Run:  python -m unittest discover -s backend/src/math -p "test_*.py" """
import json
import subprocess
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import pipeline  # noqa: E402

SCRIPT = Path(__file__).parent / "pipeline.py"


class AnalyseTests(unittest.TestCase):
    def test_two_real_roots(self):
        info = pipeline.analyse(1, 0, -4)  # y = x^2 - 4
        self.assertEqual(info["discriminant"], 16)
        self.assertEqual(info["real_roots"], [-2, 2])
        self.assertEqual(info["vertex"], [0, -4])
        self.assertEqual(info["turning_point_type"], "minimum")

    def test_roots_are_not_hard_coded(self):
        info = pipeline.analyse(1, -5, 6)  # (x - 2)(x - 3)
        self.assertEqual(info["real_roots"], [2, 3])
        self.assertEqual(info["vertex"], [2.5, -0.25])
        self.assertEqual(info["axis_of_symmetry"], "x = 2.5")

    def test_repeated_root(self):
        info = pipeline.analyse(1, -2, 1)  # (x - 1)^2
        self.assertEqual(info["discriminant"], 0)
        self.assertEqual(info["real_roots"], [1])

    def test_complex_roots(self):
        info = pipeline.analyse(1, 0, 4)  # x^2 + 4
        self.assertEqual(info["real_roots"], [])
        self.assertEqual(info["roots"], ["x = 0 - 2i", "x = 0 + 2i"])

    def test_opens_down(self):
        info = pipeline.analyse(-2, 4, 1)
        self.assertEqual(info["opens"], "down")
        self.assertEqual(info["turning_point_type"], "maximum")
        self.assertEqual(info["vertex"], [1, 3])


class InputTests(unittest.TestCase):
    def test_rejects_a_zero(self):
        with self.assertRaises(ValueError):
            pipeline.parse_args(["0", "1", "1"])

    def test_rejects_non_numbers_and_extremes(self):
        for args in (["x", "1", "1"], ["1", "nan", "1"], ["1", "1", "1e9"], ["1", "1"]):
            with self.assertRaises(ValueError, msg=args):
                pipeline.parse_args(args)


class CliTests(unittest.TestCase):
    def test_cli_outputs_json_with_svg(self):
        out = subprocess.run([sys.executable, str(SCRIPT), "1", "-5", "6"], capture_output=True, text=True, check=True)
        data = json.loads(out.stdout)
        self.assertEqual(data["real_roots"], [2, 3])
        self.assertTrue(data["svg"].startswith("<svg"))

    def test_cli_exit_code_2_on_bad_input(self):
        out = subprocess.run([sys.executable, str(SCRIPT), "0", "1", "1"], capture_output=True, text=True)
        self.assertEqual(out.returncode, 2)
        self.assertIn("a must not be 0", out.stderr)


if __name__ == "__main__":
    unittest.main()
