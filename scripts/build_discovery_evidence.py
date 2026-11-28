"""Join Brooklyn candidate corridors to ACS 2020–24 and LODES 2023 snapshots.

Usage: python build_discovery_evidence.py candidates.json blockgroups.geojson acs.json wac.csv.gz xwalk.csv.gz discovery-data.js
candidates.json contains the candidates produced by scripts/build_brooklyn_traffic.py.
The ACS response uses Census Reporter's bulk /1.0/data/show/acs2024_5yr endpoint,
table_ids=B19001,B19013,B25003,B25070 and geo_ids=150|05000US36047.
Boundaries: TIGER 2024 block groups for Kings County; keep GEOID.
Jobs: New York LODES8 ny_wac_S000_JT01_2023 and ny_xwalk.
Dependencies: Shapely 2. Input geography is lon/lat. The local Brooklyn metric
plane is the same one used to form the pedestrian corridors.
"""
from collections import defaultdict
import csv
import gzip
import json
import math
from pathlib import Path
import sys
from shapely import affinity
from shapely.geometry import Point, shape
from shapely.strtree import STRtree

candidate_file, bg_file, acs_file, wac_file, xwalk_file, output = sys.argv[1:]

def read_json(path):
    return json.loads(Path(path).read_text())

def round_valid(value):
    return round(value) if value is not None and value >= 0 else None

def metrics(geo):
    return affinity.affine_transform(geo,[84500,0,0,111100,74*84500,-40.6*111100])

def row_value(row,table,col,field='estimate'):
    return row.get(table,{}).get(field,{}).get(f'{table}{col:03d}')

def share(row,table,cols,den):
    nums=[row_value(row,table,col) for col in cols]
    if den is None or den<=0 or any(n is None or n<0 for n in nums): return None
    return round(100*sum(nums)/den,1)

acs=read_json(acs_file)['data']
geos=[]
areas=[]
ids=[]
households=[]
incomes={}
for feature in read_json(bg_file)['features']:
    code=feature['properties']['GEOID']
    row=acs.get('15000US'+code,{})
    poly=metrics(shape(feature['geometry']))
    geos.append(poly)
    areas.append(poly.area)
    ids.append(code)
    households.append(round_valid(row_value(row,'B25003',1)))
    total=row_value(row,'B25070',1)
    unclassified=row_value(row,'B25070',11)
    denom=total-unclassified if total is not None and unclassified is not None else None
    incomes[code]=[
        round_valid(row_value(row,'B19013',1)),round_valid(row_value(row,'B19013',1,'error')),
        share(row,'B19001',range(14,18),row_value(row,'B19001',1)),
        share(row,'B25070',range(7,11),denom)
    ]
bg_tree=STRtree(geos)
with gzip.open(wac_file,'rt') as f:
    jobs={r['w_geocode']:int(r['C000']) for r in csv.DictReader(f) if r['w_geocode'].startswith('36047')}
points=[]
counts=[]
with gzip.open(xwalk_file,'rt') as f:
    for row in csv.DictReader(f):
        block=row['tabblk2020']
        if block in jobs:
            points.append(metrics(Point(float(row['blklondd']),float(row['blklatdd']))))
            counts.append(jobs[block])
assert len(jobs)==len(points), 'Missing workplace-block coordinates'
job_tree=STRtree(points)
rows=[]
for c in read_json(candidate_file):
    point=metrics(Point(c['pin']))
    area=point.buffer(400,quad_segs=16)
    # Source estimates cover block groups. Area-weighting assumes uniform settlement.
    homes=0
    complete=True
    for idx in bg_tree.query(area,predicate='intersects'):
        weight=area.intersection(geos[idx]).area/areas[idx]
        if households[idx] is None and weight>0.001:
            complete=False
        elif households[idx] is not None:
            homes+=weight*households[idx]
    matches=bg_tree.query(point,predicate='intersects')
    code=min((ids[j] for j in matches),default=None)
    job_count=sum(counts[i] for i in job_tree.query(point,predicate='dwithin',distance=400))
    rows.append([c['name'],*c['bounds'],*c['pin'],c['am'],c['weekend'],c['n'],
                 round(homes) if complete else None,job_count,code])
with open(output,'w') as f:
    f.write('// Morning flows, household estimates, primary jobs and ACS block-group keys. See build_discovery_evidence.py.\n')
    f.write('const discoveryGroups='+json.dumps(incomes,separators=(',',':'))+';\nconst discoveryCorridors=[\n')
    for i,r in enumerate(rows):
        f.write((',' if i else '')+json.dumps(r,separators=(',',':'))+'\n')
    f.write('];\n')
print(len(rows),'corridors;',len(incomes),'ACS groups;',len(points),'job blocks')
