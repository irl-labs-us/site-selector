"""Run with Shapely 2.1.2 installed: python scripts/tests/census_intersection.py."""
import importlib.util
from pathlib import Path
import unittest
from shapely.geometry import box

source = Path(__file__).resolve().parents[1] / 'build_census_heatmap.py'
spec = importlib.util.spec_from_file_location('census_heatmap', source)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class TrafficIntersectionTest(unittest.TestCase):
    def test_crossing_portions_and_missing_period(self):
        polygons = [module.metric(box(0, 0, 1, 1)), module.metric(box(1, 0, 2, 1))]
        segments = [
            [1, 100, 20, [0, 500000, 2000000, 500000]],
            [2, 300, None, [1000000, 500000, 2000000, 500000]],
        ]
        rows = module.aggregate_traffic(polygons, segments)
        self.assertAlmostEqual(rows[0]['weekdayNumerator'] / rows[0]['weekdayMeters'], 100)
        self.assertAlmostEqual(rows[1]['weekdayNumerator'] / rows[1]['weekdayMeters'], 200)
        self.assertAlmostEqual(rows[1]['weekendNumerator'] / rows[1]['weekendMeters'], 20)
        self.assertEqual(rows[0]['segmentIds'], {1})
        self.assertEqual(rows[1]['segmentIds'], {1, 2})
        self.assertAlmostEqual(rows[1]['weekdayMeters'], 2 * rows[0]['weekdayMeters'])

if __name__ == '__main__':
    unittest.main()
