"""Refresh Brooklyn's official NTA snapshot without replacing boundary matching with radii."""
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen
from datetime import datetime, timezone

URL = 'https://data.cityofnewyork.us/resource/9nt8-h7nd.json?$where=borocode%3D3&$limit=200'

def coordinates(value):
    return [coordinates(x) for x in value] if isinstance(value, list) else round(value, 7)

def build(rows, retrieved):
    if len(rows) >= 200 or not rows or any(str(r['borocode']) != '3' for r in rows):
        raise ValueError('Incomplete or non-Brooklyn boundary response')
    if len({r['nta2020'] for r in rows}) != len(rows):
        raise ValueError('Duplicate neighborhood IDs')
    return {'meta': {
        'source': 'https://data.cityofnewyork.us/d/9nt8-h7nd',
        'dataset': 'NYC DCP 2020 Neighborhood Tabulation Areas',
        'retrieved': retrieved,
        'normalizedRecordsSha256': hashlib.sha256(json.dumps(rows).encode()).hexdigest(),
        'rule': 'Block-face midpoint in polygon; shared boundaries included in both. NTAs approximate recognized neighborhoods.'
    }, 'features': [{'id': r['nta2020'], 'name': r['ntaname'], 'type': r['ntatype'],
        'geometry': {'type': r['the_geom']['type'], 'coordinates': coordinates(r['the_geom']['coordinates'])}}
        for r in rows]}

if __name__ == '__main__':
    with urlopen(URL, timeout=30) as response:
        rows = json.load(response)
    data = build(rows, datetime.now(timezone.utc).date().isoformat())
    output = Path(__file__).resolve().parents[1] / 'prototype/neighborhood-boundaries.js'
    output.write_text('// Official NYC DCP 2020 NTA polygons, Brooklyn. See meta for provenance.\nconst neighborhoodBoundaries = '+json.dumps(data,separators=(',', ':'))+';\n')
    print(f'Wrote {len(rows)} official Brooklyn areas to {output.name}')
