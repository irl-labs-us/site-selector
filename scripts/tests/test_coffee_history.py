"""Protect identity matching and historical-feature semantics."""
import importlib.util
import pathlib
import unittest
from unittest import mock
import tempfile
import gzip
import json
import csv
import io

path=pathlib.Path(__file__).resolve().parents[1]/'coffee_history'/'analyze.py'
spec=importlib.util.spec_from_file_location('coffee_history_analysis',path)
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
source_spec=importlib.util.spec_from_file_location('coffee_history_fetch',path.parent/'fetch_snapshots.py')
fetch=importlib.util.module_from_spec(source_spec);source_spec.loader.exec_module(fetch)


class HistoricalMatching(unittest.TestCase):
    def test_address_aliases_do_not_move_a_shop(self):
        a={'BUILDING':'383','STREET':'7TH AVE','ZIPCODE':'11215'}
        b={'BUILDING':'383','STREET':'7 AVENUE','ZIPCODE':'11215-0001'}
        self.assertEqual(module.address(a),module.address(b))
        self.assertNotEqual(module.address(a),module.address(dict(b,BUILDING='385')))

    def test_names_and_chain_groups(self):
        self.assertTrue(module.similar('Café Grumpy','CAFE GRUMPY'))
        self.assertTrue(module.similar('Variety','Variety Coffee Roasters'))
        self.assertTrue(module.similar('Wyckoff Starr','Wyckoff Starr Coffee Shop'))
        self.assertTrue(module.similar('Fare and Folk','Fare & Folk'))
        self.assertFalse(module.similar('Cafe Grumpy','New Tenant Coffee'))
        self.assertEqual(module.brand('Dunkin Donuts #123'),module.brand('Dunkin'))
        self.assertTrue(module.national('Starbucks Coffee'))
        self.assertFalse(module.national('Kos Kaffe'))

    def test_historical_classification_alias(self):
        self.assertTrue(module.is_coffee('Café/Coffee/Tea'))
        self.assertTrue(module.is_coffee('Coffee/Tea'))
        self.assertFalse(module.is_coffee('Steak'))

    def test_conflicting_identity_not_silently_selected(self):
        row={'DBA':'First Cafe','BUILDING':'1','STREET':'Graham Ave','ZIPCODE':'11211'}
        self.assertIsNotNone(module.identity({'identities':[row]}))
        self.assertIsNone(module.identity({'identities':[row,dict(row,BUILDING='2')]}))
        self.assertIsNone(module.identity({'identities':[row,dict(row,DBA='Different Cafe')]}))

    def test_nearby_counts_and_source_features_transform(self):
        row={'context':{'400':{'cafes':3,'food_businesses':9,'cuisine_entropy':1.2}},'record_age_lower_bound':4,'baseline_brand_locations':2,'national_chain':False}
        x=module.design([row],400)[0]
        self.assertAlmostEqual(x[0],module.math.log(4))
        self.assertAlmostEqual(x[1],module.math.log(10))
        self.assertAlmostEqual(x[5],1/3)
        self.assertEqual(x[2],4)


    def test_gzip_projection_deduplicates_and_drops_contacts(self):
        stream=io.StringIO();fields=fetch.FIELDS+['INSPECTION DATE','INSPECTION TYPE','RECORD DATE','PHONE']
        writer=csv.DictWriter(stream,fieldnames=fields);writer.writeheader()
        row={field:'' for field in fields};row.update(CAMIS='123',DBA='Example Cafe',BORO='Brooklyn',BUILDING='1',STREET='Main St',ZIPCODE='11211',PHONE='synthetic-contact',**{'INSPECTION DATE':'01/01/2020','RECORD DATE':'11/05/2020','INSPECTION TYPE':'Cycle Inspection / Initial Inspection'})
        writer.writerow(row);writer.writerow(row)
        with tempfile.TemporaryDirectory() as directory:
            raw=pathlib.Path(directory)/'source.csv';target=pathlib.Path(directory)/'projection.json.gz'
            raw.write_bytes(gzip.compress(stream.getvalue().encode()))
            fetch.project('fixture','20201106020601',raw,target)
            result=json.loads(gzip.decompress(target.read_bytes()))
        self.assertEqual(result['sourceRows'],2);self.assertEqual(len(result['records']),1)
        self.assertEqual(result['records'][0]['last_inspection'],'2020-01-01')
        self.assertNotIn('PHONE',result['records'][0]['identities'][0])
        self.assertNotIn('synthetic-contact',json.dumps(result))

    def test_regeneration_without_a_temporary_cache(self):
        raw=b'CAMIS,DBA,BORO,INSPECTION DATE,RECORD DATE\n123,Example Cafe,Brooklyn,01/01/2020,11/05/2020\n'
        response=io.BytesIO(raw)
        response.url='https://example.invalid/original-snapshot.csv'
        with tempfile.TemporaryDirectory() as directory:
            cache=pathlib.Path(directory)/'missing'/'cache'
            target=pathlib.Path(directory)/'projection.json.gz'
            def replace_cache(value):
                return cache if value=='/private/tmp/coffee-history-raw' else pathlib.Path(value)
            with mock.patch.object(fetch,'Path',side_effect=replace_cache), mock.patch.object(fetch.urllib.request,'urlopen',return_value=response):
                fetch.fetch('cold-cache','20201106020601',target)
            self.assertTrue((cache/'20201106020601.csv').is_file())
            projection=json.loads(gzip.decompress(target.read_bytes()))
            self.assertEqual(projection['records'][0]['camis'],'123')


if __name__=='__main__':unittest.main()
