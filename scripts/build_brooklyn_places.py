"""Build the bounded Overture Places preview from a versioned public release.

Requires DuckDB CLI with httpfs and spatial. Example:
  python3 build_brooklyn_places.py path/to/brooklyn-boundary.geojson brooklyn-places.js
The boundary is the Brooklyn row of NYC DCP borough boundaries, EPSG:4326:
https://data.cityofnewyork.us/resource/gthc-hcne.geojson?borocode=3
"""
import argparse
import json
import subprocess
import tempfile
from pathlib import Path

RELEASE = '2026-11-18.0'
CAFES = ('coffee_shop', 'cafe')
DESTINATIONS = (
    'elementary_school', 'middle_school', 'high_school', 'public_school',
    'private_school', 'charter_school', 'school', 'college_university',
    'library', 'train_station', 'metro_station', 'light_rail_and_subway_station',
    'bus_station',
)

def quote(value):
    return "'" + str(value).replace("'", "''") + "'"

def build(boundary, output):
    cafe_list = ', '.join(map(quote, CAFES))
    categories = ', '.join(map(quote, CAFES + DESTINATIONS))
    with tempfile.TemporaryDirectory() as tmp:
        rows = Path(tmp) / 'rows.json'
        sql = f"""
        LOAD spatial;
        LOAD httpfs;
        SET s3_region='us-west-2';
        COPY (
          WITH brooklyn AS (
            SELECT geom FROM ST_Read({quote(boundary)}) WHERE boroname = 'Brooklyn'
          )
          SELECT id, names.primary AS name, taxonomy.primary AS category,
            CASE WHEN taxonomy.primary IN ({cafe_list}) THEN 'cafe'
                 ELSE 'destination' END AS kind,
            round(ST_X(geometry), 6) AS lon, round(ST_Y(geometry), 6) AS lat,
            confidence, operating_status AS status,
            list_sort(list_distinct(list_transform(sources, s -> s.dataset))) AS providers
          FROM read_parquet('s3://overturemaps-us-west-2/release/{RELEASE}/theme=places/type=place/*')
          WHERE bbox.xmin BETWEEN -74.05 AND -73.83 AND bbox.ymin BETWEEN 40.56 AND 40.745
            AND confidence > 0.70
            AND taxonomy.primary IN ({categories})
            AND (operating_status IS NULL OR operating_status = 'open')
            AND names.primary IS NOT NULL AND length(trim(names.primary)) > 0
            AND ST_Intersects(geometry, (SELECT geom FROM brooklyn))
          ORDER BY id
        ) TO {quote(rows)} (FORMAT JSON, ARRAY true);
        """
        subprocess.run(['duckdb', '-bail'], input=sql, text=True, check=True)
        places = json.loads(rows.read_text())
    if not places or len(set(p['id'] for p in places)) != len(places):
        raise ValueError('Expected a nonempty selection of unique GERS IDs')
    if any(not (0.70 < p['confidence'] <= 1) for p in places):
        raise ValueError('Unexpected confidence outside the requested interval')
    data = dict(release=RELEASE, places=places)
    output.write_text('const brooklynPlaces = ' + json.dumps(data, separators=(',', ':')) + ';\n')
    print(f'{len(places)} places in {output}')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('boundary', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    build(args.boundary, args.output)
