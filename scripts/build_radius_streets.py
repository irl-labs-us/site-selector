"""Convert the 2025 Kings County TIGER named-street GeoJSON used in the traffic build.

Usage: python3 build_radius_streets.py brooklyn-streets.json radius-streets.js
Source: https://www2.census.gov/geo/tiger/TIGER2025/EDGES/tl_2025_36047_edges.zip
"""
import json
from pathlib import Path
import sys

def write_streets(source, target):
    features = json.loads(Path(source).read_text())["features"]
    with Path(target).open("w") as stream:
        stream.write("// 2025 US Census TIGER/Line, Kings County named street edges.\n")
        stream.write("const radiusStreets = [\n")
        for i, feature in enumerate(features):
            street = feature["properties"]
            row = [street[key] for key in ("FULLNAME", "TNIDF", "TNIDT", "LFROMADD",
                                            "LTOADD", "RFROMADD", "RTOADD")]
            row.append([[round(lon, 6), round(lat, 6)]
                        for lon, lat in feature["geometry"]["coordinates"]])
            stream.write((",\n" if i else "") + json.dumps(row, separators=(",", ":")))
        stream.write("\n];\n")

if __name__ == "__main__":
    write_streets(*sys.argv[1:])
