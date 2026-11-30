"""Build group-level cafe context from candidate-centered 400 m catchments.

Usage: python scripts/build_cafe_catchments.py
Keeps historical inside-polygon counts intact. Counts use the same local metric
plane as commercial-site context; this is straight-line proximity, not routing.
"""
import json
import math
import statistics
from collections import defaultdict
from pathlib import Path

from build_commercial_sites import assignment
from shapely.geometry import shape


def cafe_counter(places):
    cells = defaultdict(list)
    seen = set()
    for place in places:
        if place.get('kind') != 'cafe' or not isinstance(place.get('confidence'), (int, float)) or place['confidence'] <= .70:
            continue
        lon, lat = place.get('lon'), place.get('lat')
        if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in (lon, lat)):
            raise ValueError('Cafe has invalid coordinates')
        identity = place['id']
        if identity in seen:
            raise ValueError('Duplicate cafe record: '+identity)
        seen.add(identity)
        point = (lon*84500, lat*111100)
        cells[(math.floor(point[0]/400), math.floor(point[1]/400))].append(point)

    def count(pin):
        x, y = pin[0]*84500, pin[1]*111100
        cx, cy = math.floor(x/400), math.floor(y/400)
        return sum((px-x)**2+(py-y)**2 <= 400**2
                   for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                   for px, py in cells[(cx+dx, cy+dy)])
    return count


def enrich(census, corridors, eligible, places):
    if len(corridors) != len(eligible):
        raise ValueError('Candidate and eligibility lengths differ')
    count = cafe_counter(places)
    groups = defaultdict(list)
    for row, allowed in zip(corridors, eligible):
        if allowed:
            groups[row[10]].append(count(row[3:5]))
    for feature in census['features']:
        p = feature['properties']
        if p.get('siteEligible') is False:
            continue
        values = groups[p['geoid']]
        p['cafesNearbyOriginCount'] = len(values)
        if not values:
            point = shape(feature['geometry']).representative_point()
            values = [count((point.x, point.y))]
        p['cafesNearby400m'] = statistics.median_low(sorted(values))
    return census


if __name__ == '__main__':
    census_file = Path('prototype/census-data.js')
    census = enrich(assignment(census_file, 'censusHeatmap'),
                    assignment('prototype/discovery-data.js', 'discoveryCorridors'),
                    assignment('prototype/land-eligibility.js', 'eligibleCorridors'),
                    assignment('prototype/brooklyn-places.js', 'brooklynPlaces')['places'])
    census_file.write_text('// Sources and builds: docs/research/COMPOSITE_METRIC.md; scripts/build_cafe_catchments.py.\nconst censusHeatmap = '+json.dumps(census, separators=(',', ':'))+';\n')
    values = [f['properties']['cafesNearby400m'] for f in census['features'] if f['properties'].get('siteEligible') is not False]
    print(json.dumps(dict(groups=len(values), zero=sum(v == 0 for v in values), max=max(values))))
