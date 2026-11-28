"""Routing checks: detours, same-edge entrances, exit-only records and disconnected streets."""
import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build_transit_access import WalkingNetwork
from shapely.geometry import Point


def lonlat(x, y):
    return [x/84500-74, y/111100+40.6]


def edge(a, b, points, code='S1400'):
    return dict(properties=dict(TNIDF=a, TNIDT=b, MTFCC=code),
                geometry=dict(type='LineString', coordinates=[lonlat(*p) for p in points]))


def entrance(x, y, allowed='YES'):
    lon, lat = lonlat(x, y)
    return dict(entrance_longitude=str(lon), entrance_latitude=str(lat), entry_allowed=allowed)


class TransitAccess(unittest.TestCase):
    def setUp(self):
        # A U-shaped walk with an excluded highway shortcut and disconnected island.
        self.network = WalkingNetwork([
            edge(1, 2, [(0, 0), (0, 100)]), edge(2, 3, [(0, 100), (100, 100)]),
            edge(3, 4, [(100, 100), (100, 0)]), edge(1, 4, [(0, 0), (100, 0)], 'S1100'),
            edge(5, 6, [(2000, 2000), (2100, 2000)])],
            [entrance(100, 0), entrance(0, 0, 'NO')])

    def test_network_detour_and_exit_only_exclusion(self):
        self.assertAlmostEqual(self.network.walking_meters(Point(lonlat(0, 0))), 300, places=4)
        self.assertEqual(self.network.accepted_entrances, 1)

    def test_same_edge_does_not_detour_via_nodes(self):
        self.assertAlmostEqual(self.network.walking_meters(Point(lonlat(100, 10))), 10, places=4)

    def test_disconnected_and_far_snaps_are_missing(self):
        self.assertIsNone(self.network.walking_meters(Point(lonlat(2050, 2000))))
        self.assertIsNone(self.network.walking_meters(Point(lonlat(-1000, -1000))))

    def test_built_coverage_and_units(self):
        raw = Path('prototype/census-data.js').read_text().split('const censusHeatmap = ', 1)[1].rstrip(';\n')
        rows = [f['properties'] for f in json.loads(raw)['features'] if f['properties'].get('siteEligible') is not False]
        observed = [p for p in rows if p['transitWalkMinutes'] is not None]
        self.assertEqual(len(observed), 2095)
        self.assertTrue(all(0 <= p['transitWalkMinutes'] < 180 for p in observed))
        self.assertTrue(all(p['transitWalkRoutedCount']/p['transitWalkOriginCount'] >= .8 for p in observed))


if __name__ == '__main__':
    unittest.main()
