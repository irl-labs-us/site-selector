"""Add 2024 DOF rent benchmarks and clip block-group display to non-park Brooklyn land.

Usage: python build_rent_and_land_mask.py census-data.js discovery-data.js blockgroups.geojson boroughs.geojson parks.geojson rent.json eligibility.js
Requires Shapely 2.1.2. Rent is reported monthly rent received per square foot, annualized.
Source: NYC DOF Storefront Registration Class 2/4 statistics, dxru-eun8, reporting year 2024.
Parks: combined NYC Functional Parkland xhvt-s4va, planimetric outlines y6ja-fw4f (4950), and NPS boundary service layer 2. Land: NYC DCP borough polygons excluding water.
"""
import json
import math
import sys
from pathlib import Path
from shapely import make_valid, affinity, prepare
from shapely.geometry import Point, shape, mapping
from shapely.ops import unary_union

def metric(g):
    return affinity.affine_transform(g,[84500,0,0,111100,74*84500,-40.6*111100])

def annual_rent(row):
    try:
        monthly=float(row.get('median_monthly_rent_per_square','').replace(',',''))
        return round(monthly*12,2) if math.isfinite(monthly) and monthly>0 else None
    except ValueError:
        return None

def rounded_coordinates(value):
    if isinstance(value[0],(int,float)):
        return [round(n,6) for n in value]
    return [rounded_coordinates(part) for part in value]

def build(census_file,discovery_file,bg_file,borough_file,parks_file,rent_file,eligibility_file):
    census=json.loads(Path(census_file).read_text().split('const censusHeatmap = ',1)[1].strip().rstrip(';'))
    originals={f['properties']['GEOID']:shape(f['geometry']) for f in json.loads(Path(bg_file).read_text())['features']}
    borough=next(make_valid(shape(f['geometry'])) for f in json.loads(Path(borough_file).read_text())['features'] if f['properties']['borocode']=='3')
    parks=unary_union([make_valid(shape(f['geometry'])) for f in json.loads(Path(parks_file).read_text())['features']])
    land=make_valid(borough.difference(parks))
    prepare(land)
    rents={}
    for row in json.loads(Path(rent_file).read_text()):
        code=row['aggregate_level_id']
        if row['aggregate_level_citywide'].lower()=='census tract' and len(code)==7 and code.startswith('3'):
            rents['36047'+code[1:]]=row
    observed=excluded=0
    for feature in census['features']:
        p=feature['properties']
        row=rents.get(p['geoid'][:11],{})
        p['commercialRent']=annual_rent(row)
        p['rentReportingYear']=2024
        p['rentTract']=p['geoid'][:11] if p['commercialRent'] is not None else None
        p['rentLeasedStorefronts']=row.get('storefront_leased_to_tenants')
        observed+=p['commercialRent'] is not None
        clipped=make_valid(originals[p['geoid']].intersection(land))
        if clipped.geom_type=='GeometryCollection':
            clipped=unary_union([g for g in clipped.geoms if g.geom_type in ['Polygon','MultiPolygon']])
        area=metric(clipped).area
        # Ignore <100 m² residual slivers from mismatched source boundaries.
        on_land=originals[p['geoid']].intersection(borough)
        land_area=metric(on_land).area
        park_area=metric(on_land.intersection(parks)).area
        p['parkShare']=round(park_area/land_area,4) if land_area else 0
        park_only=p['parkShare']>=.90 and p.get('households')==0
        p['siteEligible']=p['landSqKm']>0 and not park_only and area>=100 and clipped.geom_type in ['Polygon','MultiPolygon']
        p['eligibleLandSqKm']=round(area/1e6,6)
        feature['geometry']=mapping(clipped.simplify(.000005,preserve_topology=True)) if p['siteEligible'] else None
        if feature['geometry']:
            feature['geometry']['coordinates']=rounded_coordinates(feature['geometry']['coordinates'])
        excluded+=not p['siteEligible']
    text=Path(discovery_file).read_text().split('const discoveryCorridors=',1)[1].strip().rstrip(';')
    corridors=json.loads(text)
    by_id={f['properties']['geoid']:f['properties'] for f in census['features']}
    eligible=[bool(by_id.get(row[10],{}).get('siteEligible') and land.covers(Point(row[3],row[4]))) for row in corridors]
    Path(eligibility_file).write_text('// Indexed to discoveryCorridors. Non-park Brooklyn land, NYC DCP and NYC Parks.\nconst eligibleCorridors = '+json.dumps(eligible,separators=(',',':'))+';\nconst eligibleBlockIds = new Set(discoveryCorridors.filter((row,index)=>eligibleCorridors[index]).map(row=>row.slice(0,5).join("|")));\n')
    Path(census_file).write_text('// Sources: scripts/build_rent_and_land_mask.py and other Census/Places build scripts.\nconst censusHeatmap = '+json.dumps(census,separators=(',',':'))+';\n')
    print(observed,'block groups with tract rents;',excluded,'water/park-only groups removed;',sum(not b for b in eligible),'corridors removed')
    assert land.covers(Point(-73.9808,40.6678))
    assert not land.covers(Point(-73.968,40.660))
    assert not land.covers(Point(-74.030,40.680))

if __name__=='__main__':
    build(*sys.argv[1:])
