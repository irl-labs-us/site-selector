"""Add comparable ACS 2015–19 versus 2020–24 income trend to census-data.js.

Usage: python build_income_trend.py census-data.js bg2019.geojson g20195ny.csv 20195ny0058000.zip
Historical TIGER coordinates are NAD83, treated as lon/lat like the existing source snapshot.
Require same GEOID and polygon intersection-over-union >= 0.98 in the local metric plane.
Sequence 0058 B19013 starts at data cell 177, verified by official 2019 lookup.
BLS annual CPI-U US city average: 2019=255.657, 2024=313.689.
"""
import csv
import io
import json
import math
import sys
import zipfile
from pathlib import Path
from shapely.geometry import shape
from shapely import affinity

INFLATION=313.689/255.657

def metric(g):
    return affinity.affine_transform(g,[84500,0,0,111100,74*84500,-40.6*111100])

def estimate(text):
    try:
        value=float(text)
        return value if 0<=value<250000 else None
    except (ValueError,TypeError):
        return None

def build(census_file,boundary_file,geo_file,sequence_file):
    current=json.loads(Path(census_file).read_text().split('const censusHeatmap = ',1)[1].strip().rstrip(';'))
    geos={f['properties']['GEOID']:metric(shape(f['geometry'])) for f in json.loads(Path(boundary_file).read_text())['features']}
    with open(geo_file) as f:
        logrec={r[4]:r[48][7:] for r in csv.reader(f) if r[2]=='150' and r[48].startswith('15000US36047')}
    archive=zipfile.ZipFile(sequence_file)
    values={}
    for kind in ['e','m']:
        with archive.open(kind+'20195ny0058000.txt') as f:
            for row in csv.reader(io.TextIOWrapper(f)):
                code=logrec.get(row[5])
                if code:values.setdefault(code,{})[kind]=estimate(row[177-1])
    comparable=available=0
    for feature in current['features']:
        p=feature['properties']
        p.update(income2019=None,income2019Real=None,income2019MoeReal=None,incomeTrend=None,incomeTrendEvidence=None,incomeTrendMoe=None,incomeTrendStatus='Boundary changed or missing',incomeBoundaryOverlap=None)
        code=p['geoid']
        if code not in geos:continue
        new=metric(shape(feature['geometry']));old=geos[code]
        overlap=new.intersection(old).area/new.union(old).area
        p['incomeBoundaryOverlap']=round(overlap,4)
        if overlap<.98:continue
        comparable+=1
        row=values.get(code,{})
        prior=row.get('e');now=p['medianIncome']
        if prior is None or prior<=0 or now is None or now>=250000:
            p['incomeTrendStatus']='Income missing or top-coded';continue
        adjusted=prior*INFLATION
        p['income2019']=prior;p['income2019Real']=round(adjusted,2)
        p['incomeTrend']=round(100*(now-adjusted)/adjusted,2)
        available+=1
        prior_moe=row.get('m');now_moe=p['incomeMoe']
        if prior_moe is None or now_moe is None:
            p['incomeTrendStatus']='Uncertainty unavailable';continue
        moe=math.hypot(prior_moe*INFLATION,now_moe)
        p['income2019MoeReal']=round(prior_moe*INFLATION,2)
        p['incomeTrendMoe']=round(100*moe/adjusted,2)
        p['incomeTrendEvidence']=round(100*(now-adjusted-moe)/adjusted,2)
        p['incomeTrendStatus']='Increase supported at 90%' if now-adjusted>moe else 'Decrease supported at 90%' if adjusted-now>moe else 'Change uncertain at 90%'
    Path(census_file).write_text('// Sources and historical comparison: scripts/build_income_trend.py, build_composite_inputs.py, build_census_heatmap.py\nconst censusHeatmap = '+json.dumps(current,separators=(',',':'))+';\n')
    print(comparable,'comparable boundaries;',available,'real-income changes;',sum(f['properties']['incomeTrendEvidence'] is not None for f in current['features']),'with uncertainty')

if __name__=='__main__':
    build(*sys.argv[1:])
