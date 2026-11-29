"""Enrich census-data.js with LODES jobs, ACS income context and Overture Places.

Usage: python build_composite_inputs.py census-data.js acs.json wac.csv.gz brooklyn-places.js
Uses the exact block-group polygon and snapshots from the existing discovery model.
Requires Shapely 2.1.2. All point joins use polygon covers and the lowest GEOID on shared borders.
"""
import csv
import gzip
import json
import sys
from pathlib import Path
from shapely.geometry import Point, shape
from shapely.strtree import STRtree

def js_data(path, name):
    return json.loads(Path(path).read_text().split('const '+name+' = ',1)[1].strip().rstrip(';'))

def build(census_file, acs_file, jobs_file, places_file):
    census=js_data(census_file,'censusHeatmap')
    features=census['features']
    by_id={f['properties']['geoid']:f['properties'] for f in features}
    acs=json.loads(Path(acs_file).read_text())['data']
    jobs={key:0 for key in by_id}
    with gzip.open(jobs_file,'rt') as stream:
        for row in csv.DictReader(stream):
            code=row['w_geocode'][:12]
            if code in jobs:
                jobs[code]+=int(row['C000'])
    geos=[shape(f['geometry']) for f in features]
    tree=STRtree(geos)
    for f in features:
        f['properties'].update(cafes=0,destinations=0,transit=0)
    for place in js_data(places_file,'brooklynPlaces')['places']:
        if not isinstance(place.get('confidence'),(int,float)) or place['confidence']<=.70:
            continue
        hits=tree.query(Point(place['lon'],place['lat']),predicate='intersects')
        if not len(hits):
            continue
        index=min(hits,key=lambda i:features[i]['properties']['geoid'])
        category=place['category']
        key='cafes' if place['kind']=='cafe' else 'transit' if category in {
            'train_station','metro_station','light_rail_and_subway_station','bus_station'
        } else 'destinations'
        features[index]['properties'][key]+=1
    for p in by_id.values():
        p['jobs']=jobs[p['geoid']]
        area=p['landSqKm']
        for key in ['jobs','cafes','destinations','transit']:
            p[key+'Density']=round(p[key]/area,2) if area>0 else None
        row=acs.get('15000US'+p['geoid'],{})
        def value(table,col):
            n=row.get(table,{}).get('estimate',{}).get(table+str(col).zfill(3))
            return n if n is not None and n>=0 else None
        def share(table,cols,denominator):
            values=[value(table,i) for i in cols]
            return round(100*sum(values)/denominator,2) if denominator and denominator>0 and all(v is not None for v in values) else None
        p['highIncomeShare']=share('B19001',range(14,18),value('B19001',1))
        total,unclassified=value('B25070',1),value('B25070',11)
        p['rentBurdenShare']=share('B25070',range(7,11),total-unclassified if total is not None and unclassified is not None else None)
    Path(census_file).write_text('// ACS 2020–24, TIGER 2024, LODES 2023, NYCWalks 2018–19, Overture 2026-11-18.0. See build_census_heatmap.py and build_composite_inputs.py.\nconst censusHeatmap = '+json.dumps(census,separators=(',',':'))+';\n')
    print('Enriched',len(features),'groups;',sum(jobs.values()),'primary jobs;',sum(p['cafes'] for p in by_id.values()),'cafés assigned')

if __name__=='__main__':
    build(*sys.argv[1:])
