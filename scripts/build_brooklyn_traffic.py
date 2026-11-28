"""Build offline morning data from NYCWalks WGS84 GeoJSON lines, NYC borough polygons
and 2025 Kings County TIGER named primary/local street edges (GeoJSON).
Usage: python build_brooklyn_traffic.py segments.jsonl boroughs.json roads.json output.js
Requires Shapely 2. Coordinates in the output are integer millionths of a degree.
"""
import json
import math
import statistics
import sys
from collections import defaultdict
from pathlib import Path

from shapely.geometry import LineString, Point, shape
from shapely.prepared import prep
from shapely.strtree import STRtree

segments_path, boundary_path, roads_path, output = sys.argv[1:]
boundary = prep(next(shape(f['geometry']) for f in json.load(open(boundary_path))['features']
                     if f['properties']['borocode'] == '3'))
roads = json.load(open(roads_path))['features']
# Local plane for short distances in Brooklyn, in meters.
def metric(coords):
    return LineString([((lon+74)*84500, (lat-40.6)*111100) for lon,lat in coords])

def lonlat(point):
    return [round(point.x/84500-74,6), round(point.y/111100+40.6,6)]

road_lines = [metric(f['geometry']['coordinates']) for f in roads]
road_index = STRtree(road_lines)
nodes = defaultdict(list)
scores = defaultdict(list)
pins = {'sun5205': [-74.0114652,40.6436353]}
addresses = {'fourth': ('4th Ave',651), 'pros': ('Prospect Ave',1240),
             'sun5015': ('5th Ave',5015), 'slope461': ('6th Ave',461)}
for i, f in enumerate(roads):
    p = f['properties']
    for node in [p['TNIDF'],p['TNIDT']]:
        nodes[node].append(i)
    for key,(street,no) in addresses.items():
        if p['FULLNAME'] != street: continue
        for side in 'LR':
            start,end = [p[side+k] for k in ('FROMADD','TOADD')]
            if not all(v and v.isdigit() for v in [start,end]): continue
            a,b = int(start),int(end)
            if not min(a,b)<=no<=max(a,b) or (no-a)%2: continue
            line = road_lines[i]
            t = max(.05,min(.95,(no-a)/(b-a) if a!=b else .5))
            pt = line.interpolate(t,normalized=True)
            step = line.interpolate(t+.001,normalized=True)
            dx,dy = step.x-pt.x,step.y-pt.y
            scale = (8 if side=='L' else -8)/max(.0001,math.hypot(dx,dy))
            pins[key] = lonlat(Point(pt.x-dy*scale,pt.y+dx*scale))

records = []
for text in open(segments_path):
    f=json.loads(text)
    line=shape(f['geometry'])
    if not boundary.intersects(line): continue
    # Clip shore/border segments so Queens-side geometry cannot be matched.
    if not boundary.covers(line): line=boundary.context.intersection(line)
    parts=[line] if line.geom_type=='LineString' else getattr(line,'geoms',[])
    for part in parts:
        if part.geom_type!='LineString' or part.length==0: continue
        p=f['properties']
        flows=[p[k] for k in ['predwkdyAM','predwkndAM']]
        coords=list(part.coords)
        records.append([int(p['id']),*flows,[round(v*1e6) for pt in coords for v in pt]])
        path=metric(coords)
        if path.length<30 or None in flows: continue
        mid=path.interpolate(.5,normalized=True)
        i=int(road_index.nearest(mid))
        road=road_lines[i]
        if mid.distance(road)>25: continue
        # Reject crossing or perpendicular paths using along-road progress.
        if abs(road.project(Point(path.coords[-1]))-road.project(Point(path.coords[0])))<.75*path.length: continue
        scores[i].append(flows)
def props(i): return roads[i]['properties']
def cross(node,name):
    return sorted({props(j)['FULLNAME'] for j in nodes[node]}-{name})
candidates=[]
for i in scores:
    name=props(i)['FULLNAME']
    neighbors=[]
    bounds=[]
    for node in [props(i)['TNIDF'],props(i)['TNIDT']]:
        options=[j for j in nodes[node] if j!=i and j in scores and props(j)['FULLNAME']==name]
        if len(options)!=1: break
        j=options[0]
        far=next((n for n in [props(j)['TNIDF'],props(j)['TNIDT']] if n!=node),None)
        names=cross(far,name)
        if not names: break
        neighbors.append(j)
        bounds.append(names[0])
    if len(set(neighbors))!=2 or len(set(bounds))!=2: continue
    stretch=[i,*neighbors]
    values=[statistics.median([statistics.median(x[t] for x in scores[j]) for j in stretch]) for t in (0,1)]
    candidates.append(dict(name=name,bounds=bounds,am=values[0],weekend=values[1],n=sum(len(scores[j]) for j in stretch),pin=lonlat(road_lines[i].interpolate(.5,normalized=True))))
def picks(key):
    chosen=[]
    for c in sorted(candidates,key=lambda c:(-c[key],c['name'],c['bounds'])):
        if any(c['name']==d['name'] or math.hypot((c['pin'][0]-d['pin'][0])*84500,(c['pin'][1]-d['pin'][1])*111100)<600 for d in chosen): continue
        chosen.append(c)
        if len(chosen)==3: break
    return chosen
summary=dict(count=len({r[0] for r in records}),eligible=len(candidates),pins=pins,weekday=picks('am'),weekend=picks('weekend'))
with open(output,'w') as out:
    out.write('const brooklynMorning = '+json.dumps(summary)+';\nconst morningSegments = [\n')
    for i,r in enumerate(records): out.write((',' if i else '')+json.dumps(r,separators=(',',':'))+'\n')
    out.write('];\n')
print(summary)
