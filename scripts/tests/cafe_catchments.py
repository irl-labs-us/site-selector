"""Regression checks for boundary-safe cafe proximity and the built snapshot."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build_cafe_catchments import cafe_counter, enrich
from build_commercial_sites import assignment


def place(identity, x, y, confidence=.9):
    return dict(id=identity, kind='cafe', lon=x/84500, lat=y/111100, confidence=confidence)


def test_boundaries():
    count = cafe_counter([place('center', 0, 0), place('boundary', 400, 0),
                          place('outside', 400.01, 0), place('low', 0, 0, .7)])
    assert count((0, 0)) == 2
    census = {'features': [dict(properties=dict(geoid='A'), geometry=None)]}
    # A cafe's containing Census polygon is deliberately irrelevant. Count it
    # across the border; ignore an ineligible origin, then use the lower median.
    rows = [['street', '', '', x/84500, 0, 0, 0, 0, 0, 0, 'A'] for x in (0, 1000, 0)]
    p = enrich(census, rows, [True, True, False], [place('across-border', 1, 0)])['features'][0]['properties']
    assert p['cafesNearby400m'] == 0 and p['cafesNearbyOriginCount'] == 2
    fallback = {'features': [dict(properties=dict(geoid='B'), geometry=dict(type='Polygon', coordinates=[[
        [-.001, -.001], [.001, -.001], [.001, .001], [-.001, .001], [-.001, -.001]]]))]}
    assert enrich(fallback, [], [], [place('near-fallback', 0, 0)])['features'][0]['properties']['cafesNearby400m'] == 1
    try:
        cafe_counter([place('duplicate', 0, 0), place('duplicate', 1, 0)])
        raise AssertionError('Duplicate source IDs accepted')
    except ValueError:
        pass


def test_built_data():
    census = assignment('prototype/census-data.js', 'censusHeatmap')
    original = {f['properties']['geoid']: dict(f['properties']) for f in census['features']}
    corridors = assignment('prototype/discovery-data.js', 'discoveryCorridors')
    eligible = assignment('prototype/land-eligibility.js', 'eligibleCorridors')
    places = assignment('prototype/brooklyn-places.js', 'brooklynPlaces')['places']
    rebuilt = enrich(census, corridors, eligible, places)
    for feature in rebuilt['features']:
        p = feature['properties']
        assert p == original[p['geoid']], 'Non-reproducible derived snapshot'
    # Independent brute-force distance check at reported boundary-failure point.
    pin = [-73.97681, 40.681803]
    expected = sum(p['kind'] == 'cafe' and p['confidence'] > .7 and
                   math.hypot((p['lon']-pin[0])*84500, (p['lat']-pin[1])*111100) <= 400 for p in places)
    assert expected == 11 and cafe_counter(places)(pin) == expected
    leading = original['360470129014']
    assert leading['cafes'] == 0 and leading['cafesNearby400m'] > 0
    print('PASS catchment borders, exact radius, eligibility, lower median, fallback, duplicate IDs and snapshot rebuild')


if __name__ == '__main__':
    test_boundaries()
    test_built_data()
