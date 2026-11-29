"""Build commercial-site context from PLUTO26v3 retail lots and DOF2025 registrations.

Usage: python build_commercial_sites.py census-data.js discovery-data.js eligibility.js pluto.json[.gz] storefronts.json[.gz] commercial-sites.js
Shapely 2 required. Distances are straight-line meters in the existing Brooklyn local plane.
Counts are distinct tax properties, not shop units or currently advertised vacancies.
"""
import gzip
import json
import math
import re
import statistics
import sys
from collections import defaultdict
from pathlib import Path
from shapely import affinity
from shapely.geometry import Point, shape
from shapely.strtree import STRtree


def load(path):
    return json.loads(gzip.decompress(Path(path).read_bytes()) if str(path).endswith('.gz') else Path(path).read_text())


def assignment(path, name):
    text = Path(path).read_text()
    start = re.search(r'const\s+'+re.escape(name)+r'\s*=\s*', text).end()
    return json.JSONDecoder().raw_decode(text[start:])[0]


def bbl(value):
    value = str(value or '').split('.')[0]
    return value if len(value) == 10 and value.isdigit() else None


def coordinates(row):
    try:
        lon, lat = float(row['longitude']), float(row['latitude'])
        return (lon, lat) if -74.3 < lon < -73.6 and 40.45 < lat < 40.95 else None
    except (ValueError, KeyError, TypeError):
        return None


def metric(point):
    return affinity.affine_transform(point, [84500, 0, 0, 111100, 74*84500, -40.6*111100])


def inventory(pluto, storefronts):
    sites = {}
    for row in pluto:
        key, pin = bbl(row.get('bbl')), coordinates(row)
        if key and pin and float(row.get('retailarea') or 0) > 0:
            if key in sites:
                raise ValueError('Duplicate PLUTO BBL: '+key)
            sites[key] = dict(bbl=key, pin=pin, address=row.get('address', ''), vacant=False, registered=False)
    registered = defaultdict(list)
    for row in storefronts:
        if row.get('reporting_year') != '2025':
            raise ValueError('Only the complete 2025 reporting period is allowed')
        key = bbl(row.get('borough_block_lot'))
        if key and key.startswith('3'):
            registered[key].append(row)
    unlocated = 0
    for key, rows in registered.items():
        if key not in sites:
            pins = [pin for row in rows if (pin := coordinates(row))]
            if not pins:
                unlocated += 1
                continue
            # A property can contain several storefront rows. Aggregate once per BBL.
            pin = (statistics.median(p[0] for p in pins), statistics.median(p[1] for p in pins))
            sites[key] = dict(bbl=key, pin=pin, address=rows[0].get('property_street_address_or', ''), vacant=False, registered=True)
        sites[key]['registered'] = True
        sites[key]['vacant'] = any(row.get('vacant_on_12_31', '').strip().upper() == 'YES' for row in rows)
    return list(sites.values()), unlocated


def build(census_file, discovery_file, eligibility_file, pluto_file, storefront_file, output_file):
    census = assignment(census_file, 'censusHeatmap')
    corridors = assignment(discovery_file, 'discoveryCorridors')
    eligible = assignment(eligibility_file, 'eligibleCorridors')
    if len(corridors) != len(eligible):
        raise ValueError('Candidate and eligibility lengths differ')
    pluto, registrations = load(pluto_file), load(storefront_file)
    sites, unlocated = inventory(pluto, registrations)
    if not sites:
        raise ValueError('No located commercial inventory')
    points = [metric(Point(s['pin'])) for s in sites]
    tree = STRtree(points)
    vacancies = [s for s in sites if s['vacant']]
    vacant_tree = STRtree([metric(Point(s['pin'])) for s in vacancies])

    def counts(pin):
        p = metric(Point(pin))
        return [len(tree.query(p, predicate='dwithin', distance=100)),
                len(tree.query(p, predicate='dwithin', distance=400)),
                len(vacant_tree.query(p, predicate='dwithin', distance=400))]

    metrics, groups = [], defaultdict(list)
    for row, allowed in zip(corridors, eligible):
        value = counts(row[3:5]) if allowed else None
        metrics.append(value)
        if allowed:
            groups[row[10]].append(value)
    report = dict(pluto_rows=len(pluto), storefront_rows=len(registrations), inventory_properties=len(sites),
                  vacant_properties=len(vacancies), unlocated_registered_properties=unlocated,
                  candidate_stretches=sum(eligible), near_retail_stretches=0, eligible_groups=0, groups_near_retail=0)
    for f in census['features']:
        p = f['properties']
        if p.get('siteEligible') is False:
            continue
        values = groups[p['geoid']]
        commercial_count = sum(row[0] > 0 for row in values)
        if not values:
            point = shape(f['geometry']).representative_point()
            values = [counts((point.x, point.y))]
        # Lower median selects an observed count, avoiding fractional premises.
        p['retailSites400m'] = statistics.median_low(sorted(row[1] for row in values))
        p['reportedVacantProperties400m'] = statistics.median_low(sorted(row[2] for row in values))
        p['commercialCandidateCount'] = commercial_count
        report['eligible_groups'] += 1
        report['groups_near_retail'] += commercial_count > 0
        report['near_retail_stretches'] += commercial_count
    Path(census_file).write_text('// Source evidence and commercial-site context. See docs/research/COMPOSITE_METRIC.md.\nconst censusHeatmap = '+json.dumps(census, separators=(',', ':'))+';\n')
    payload = dict(plutoVersion='26v3', plutoUpdated='2026-11-23', vacancyAsOf='2025-12-31',
                   inventoryProperties=len(sites), metrics=metrics,
                   vacancies=[[s['bbl'], s['address'], *s['pin']] for s in vacancies])
    Path(output_file).write_text('// PLUTO retail properties + DOF registered storefronts. Counts are distinct BBLs; vacancy is reported as of December 31, 2025.\nconst commercialSiteData = '+json.dumps(payload, separators=(',', ':'))+';\n')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    build(*sys.argv[1:])
