"""Commercial context checks: distinct properties, dates, missing coordinates and cross-boundary proximity."""
import json
import tempfile
import unittest
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build_commercial_sites import inventory, build, assignment


def point(x):
    return dict(longitude=str(-74+x/84500), latitude='40.6')


class CommercialSites(unittest.TestCase):
    def test_property_deduplication_and_vacancy_not_units(self):
        pluto = [dict(bbl='3000000001.00000000', retailarea='200', address='A', **point(90))]
        rows = [dict(reporting_year='2025', borough_block_lot='3000000001', vacant_on_12_31=v) for v in ['NO', 'YES', 'YES']]
        sites, missing = inventory(pluto, rows)
        self.assertEqual(len(sites), 1)
        self.assertTrue(sites[0]['vacant'])
        self.assertEqual(missing, 0)
        self.assertEqual(inventory([], rows)[1], 1)
        with self.assertRaises(ValueError):
            inventory(pluto, [dict(rows[0], reporting_year='2026')])

    def test_nearby_supply_crosses_group_boundaries_and_filter_uses_100m(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory)
            geoids = ['360470001001', '360470001002']
            features = [dict(type='Feature', properties=dict(geoid=g), geometry=dict(type='Polygon', coordinates=[[[-74,40.6],[-73.99,40.6],[-73.99,40.61],[-74,40.61],[-74,40.6]]])) for g in geoids]
            (path/'census.js').write_text('const censusHeatmap = '+json.dumps(dict(type='FeatureCollection', features=features))+';')
            corridors = [[g,'a','b',float(point(x)['longitude']),40.6,0,0,0,0,0,g] for g,x in zip(geoids,[0,500])]
            (path/'discovery.js').write_text('const discoveryCorridors = '+json.dumps(corridors)+';')
            (path/'eligible.js').write_text('const eligibleCorridors=[true,true];')
            (path/'pluto.json').write_text(json.dumps([dict(bbl='300000000'+str(i+1), retailarea='200', **point(x)) for i,x in enumerate([90,110])]))
            row=dict(reporting_year='2025', borough_block_lot='3000000003', vacant_on_12_31='YES', **point(390))
            (path/'registered.json').write_text(json.dumps([row,row]))
            build(path/'census.js',path/'discovery.js',path/'eligible.js',path/'pluto.json',path/'registered.json',path/'context.js')
            context=assignment(path/'context.js','commercialSiteData')
            self.assertEqual(context['metrics'], [[1,3,1],[0,2,1]])
            groups=assignment(path/'census.js','censusHeatmap')['features']
            self.assertEqual([f['properties']['retailSites400m'] for f in groups],[3,2])
            self.assertEqual([f['properties']['commercialCandidateCount'] for f in groups],[1,0])


if __name__=='__main__':
    unittest.main()
