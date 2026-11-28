"""Enrich group evidence with modeled walking minutes to an entry-enabled MTA subway entrance.

Usage (Shapely 2 required):
 python build_transit_access.py census-data.js discovery-data.js eligibility.js walk-edges.geojson entrances.json

Network input: Census TIGER/Line 2025 Kings County EDGES filtered to
S1200/S1400/S1710/S1720/S1730. Preserve TNIDF/TNIDT topology and full geometry.
Entrance input: https://data.ny.gov/resource/i9wp-a4ja.json?$limit=10000 (2024 snapshot).
"""
import heapq
import json
import math
import re
import statistics
import sys
from collections import defaultdict
from pathlib import Path
from shapely import affinity
from shapely.geometry import shape, Point
from shapely.strtree import STRtree

WALK_METERS_PER_MINUTE = 80
MAX_SNAP_METERS = 75
WALK_CLASSES = {'S1200', 'S1400', 'S1710', 'S1720', 'S1730'}


def metric(geometry):
    return affinity.affine_transform(geometry, [84500, 0, 0, 111100, 74*84500, -40.6*111100])


class WalkingNetwork:
    def __init__(self, features, entrances):
        self.edges = [f for f in features if f['properties']['MTFCC'] in WALK_CLASSES]
        self.lines = [metric(shape(f['geometry'])) for f in self.edges]
        self.tree = STRtree(self.lines)
        self.adjacency = defaultdict(list)
        for edge, line in zip(self.edges, self.lines):
            a, b = edge['properties']['TNIDF'], edge['properties']['TNIDT']
            self.adjacency[a].append((b, line.length))
            self.adjacency[b].append((a, line.length))
        self.entrance_positions = defaultdict(list)
        self.distances = {}
        queue = []
        self.accepted_entrances = 0
        for row in entrances:
            if row.get('entry_allowed', '').upper() != 'YES':
                continue
            try:
                point = metric(Point(float(row['entrance_longitude']), float(row['entrance_latitude'])))
            except (KeyError, ValueError):
                continue
            index, offset, connector = self.snap(point)
            if connector > MAX_SNAP_METERS:
                continue
            self.accepted_entrances += 1
            self.entrance_positions[index].append((offset, connector))
            edge, line = self.edges[index], self.lines[index]
            for node, distance in [(edge['properties']['TNIDF'], connector+offset),
                                   (edge['properties']['TNIDT'], connector+line.length-offset)]:
                if distance < self.distances.get(node, math.inf):
                    self.distances[node] = distance
                    heapq.heappush(queue, (distance, node))
        if not queue:
            raise ValueError('No usable entry-enabled entrances snapped to network')
        while queue:
            distance, node = heapq.heappop(queue)
            if distance != self.distances[node]:
                continue
            for neighbor, length in self.adjacency[node]:
                candidate = distance+length
                if candidate < self.distances.get(neighbor, math.inf):
                    self.distances[neighbor] = candidate
                    heapq.heappush(queue, (candidate, neighbor))

    def snap(self, point):
        index = int(self.tree.nearest(point))
        line = self.lines[index]
        return index, line.project(point), line.distance(point)

    def walking_meters(self, point):
        index, offset, connector = self.snap(metric(point))
        if connector > MAX_SNAP_METERS:
            return None
        edge, line = self.edges[index], self.lines[index]
        best = min(self.distances.get(edge['properties']['TNIDF'], math.inf)+offset,
                   self.distances.get(edge['properties']['TNIDT'], math.inf)+line.length-offset)
        # Avoid a needless trip via an endpoint when origin and entrance share an edge.
        for entrance_offset, entrance_connector in self.entrance_positions[index]:
            best = min(best, abs(offset-entrance_offset)+entrance_connector)
        return best+connector if math.isfinite(best) else None


def load_assignment(file, assignment):
    name = assignment.split('const ', 1)[1].split('=')[0].strip()
    match = re.search(r'const\s+'+re.escape(name)+r'\s*=\s*', Path(file).read_text())
    return json.JSONDecoder().raw_decode(Path(file).read_text()[match.end():])[0]


def build(census_file, discovery_file, eligibility_file, edges_file, entrances_file):
    census = load_assignment(census_file, 'const censusHeatmap = ')
    corridors = load_assignment(discovery_file, 'const discoveryCorridors = ')
    eligible = load_assignment(eligibility_file, 'const eligibleCorridors=')
    if len(corridors) != len(eligible):
        raise ValueError('Candidate and eligibility rows are not aligned')
    edges = json.loads(Path(edges_file).read_text())['features']
    entrances = json.loads(Path(entrances_file).read_text())
    network = WalkingNetwork(edges, entrances)
    origins = defaultdict(list)
    for row, allowed in zip(corridors, eligible):
        if allowed:
            origins[row[10]].append(Point(row[3], row[4]))
    report = dict(edges=len(network.edges), source_entrances=len(entrances), snapped_entry_entrances=network.accepted_entrances,
                  eligible_groups=0, observed_groups=0, routed_origins=0, failed_origins=0, origin_methods=defaultdict(int))
    for feature in census['features']:
        p = feature['properties']
        for key in ['transitWalkMinutes', 'transitWalkOriginCount', 'transitWalkRoutedCount', 'transitWalkOriginMethod']:
            p.pop(key, None)
        if p.get('siteEligible') is False:
            continue
        points = origins[p['geoid']]
        method = 'candidate street midpoints'
        if not points:
            points = [shape(feature['geometry']).representative_point()]
            method = 'non-park land representative point'
        distances = [network.walking_meters(point) for point in points]
        known = [value for value in distances if value is not None]
        # Partial routing can bias the median toward the easiest-to-connect streets.
        observed = bool(known) and len(known)/len(points) >= .8
        p.update(transitWalkMinutes=round(statistics.median(known)/WALK_METERS_PER_MINUTE, 2) if observed else None,
                 transitWalkOriginCount=len(points), transitWalkRoutedCount=len(known), transitWalkOriginMethod=method)
        report['eligible_groups'] += 1
        report['observed_groups'] += observed
        report['routed_origins'] += len(known)
        report['failed_origins'] += len(points)-len(known)
        report['origin_methods'][method] += 1
    Path(census_file).write_text('// ACS, Census TIGER, NYCWalks, Overture, DOF and MTA source evidence. See docs/research/COMPOSITE_METRIC.md.\nconst censusHeatmap = '+json.dumps(census, separators=(',', ':'))+';\n')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    build(*sys.argv[1:])
