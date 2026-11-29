"""Join ACS block-group estimates and intersect the NYCWalks network with their polygons.

Usage: python build_census_heatmap.py blockgroups.geojson acs.json brooklyn-morning.js output.js
Requires Shapely 2.1.2. Input files are those used by build_discovery_evidence.py.
Traffic is a length-weighted mean of modeled segment volumes on intersecting portions.
It is an index of the mapped pedestrian network, with units pedestrians/hour per segment.
Shared polygon boundaries can contribute to both neighbors. No segment counts are summed.
"""
import json
import math
import sys
from pathlib import Path
from shapely import affinity
from shapely.geometry import LineString, shape
from shapely.strtree import STRtree

def metric(geometry):
    return affinity.affine_transform(geometry, [84500, 0, 0, 111100, 74*84500, -40.6*111100])

def valid(value):
    return value if isinstance(value, (int, float)) and math.isfinite(value) and value >= 0 else None

def aggregate_traffic(polygons, segments):
    tree = STRtree(polygons)
    rows = [dict(weekdayNumerator=0, weekendNumerator=0, weekdayMeters=0,
                 weekendMeters=0, networkMeters=0, segmentIds=set()) for _ in polygons]
    for sid, weekday, weekend, coordinates in segments:
        points = [(coordinates[i]/1e6, coordinates[i+1]/1e6) for i in range(0, len(coordinates), 2)]
        line = metric(LineString(points))
        for index in tree.query(line, predicate='intersects'):
            length = line.intersection(polygons[index]).length
            if length <= 0:
                continue
            row = rows[index]
            row['networkMeters'] += length
            row['segmentIds'].add(sid)
            for period, value in [('weekday', weekday), ('weekend', weekend)]:
                if valid(value) is not None:
                    row[period+'Numerator'] += value * length
                    row[period+'Meters'] += length
    return rows

def build(bg_file, acs_file, network_file, output):
    features = json.loads(Path(bg_file).read_text())['features']
    acs = json.loads(Path(acs_file).read_text())['data']
    network = Path(network_file).read_text().split('const morningSegments = ', 1)[1].strip().rstrip(';')
    segments = json.loads(network)
    features.sort(key=lambda f:f['properties']['GEOID'])
    geos = [metric(shape(f['geometry'])) for f in features]
    traffic = aggregate_traffic(geos, segments)
    for feature, totals in zip(features, traffic):
        code = feature['properties']['GEOID']
        data = acs.get('15000US'+code, {})
        def value(table, field='estimate'):
            return valid(data.get(table, {}).get(field, {}).get(table+'001'))
        households = value('B25003')
        land = feature['properties']['ALAND']
        properties = dict(geoid=code, households=households,
                          householdsMoe=value('B25003','error'),
                          householdDensity=round(households/(land/1e6),1) if households is not None and land>0 else None,
                          medianIncome=value('B19013'), incomeMoe=value('B19013','error'),
                          landSqKm=round(land/1e6,5), networkMeters=round(totals['networkMeters'],1),
                          segments=len(totals['segmentIds']))
        for period in ['weekday','weekend']:
            length = totals[period+'Meters']
            properties[period+'Traffic'] = round(totals[period+'Numerator']/length,2) if length else None
            properties[period+'Meters'] = round(length,1)
        feature['properties'] = properties
    result = dict(type='FeatureCollection', features=features)
    Path(output).write_text('// ACS 2020–24, TIGER 2024 block groups, NYCWalks 2018–19. See build_census_heatmap.py.\nconst censusHeatmap = '+json.dumps(result,separators=(',',':'))+';\n')
    print(len(features), 'block groups;', sum(f['properties']['weekdayTraffic'] is not None for f in features), 'with weekday traffic')

if __name__ == '__main__':
    build(*sys.argv[1:])
