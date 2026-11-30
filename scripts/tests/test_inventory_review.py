import importlib.util
import json
from datetime import date
from pathlib import Path
import unittest

spec=importlib.util.spec_from_file_location('inventory_review',Path(__file__).resolve().parents[1]/'inventory_review.py')
review=importlib.util.module_from_spec(spec)
spec.loader.exec_module(review)

class InventoryReviewTests(unittest.TestCase):
    def sample(self):
        return {'schema_version':1,'sources':[{'name':'Synthetic','url':'https://example.test','use':'Research only'}],
          'records':[{'id':'synthetic','address':'<script>test</script>','unit':'A','neighborhood':'Synthetic',
          'checkedOn':'2026-11-29','confirmedOn':None,'displayPermission':'not-established',
          'sources':[{'label':'Synthetic source','url':'https://example.test/source'}],'facts':[]}]}

    def test_dates_and_failed_source(self):
        data=self.sample()
        row=review.queue(data,date(2026,12,12))[0]
        self.assertEqual(row['reviewState'],'research only')
        self.assertEqual(row['nextCheckOn'],'2026-12-06')
        self.assertEqual(review.queue(data,date(2026,12,13))[0]['reviewState'],'needs recheck')
        data['records'][0]['lastAttempt']={'on':'2026-12-01','outcome':'source-unavailable'}
        row=review.queue(data,date(2026,12,2))[0]
        self.assertEqual(row['reviewState'],'source unavailable')
        self.assertEqual(row['checkedOn'],'2026-11-29')
        self.assertIsNone(row['confirmedOn'])

    def test_safe_local_output(self):
        data=self.sample();review.validate(data)
        html=review.render(data,review.queue(data,date(2026,11,29)),date(2026,11,29))
        self.assertIn('&lt;script&gt;test&lt;/script&gt;',html)
        self.assertNotIn('<script>test</script>',html)
        self.assertNotIn('fetch(',html)
        self.assertIn('0 cleared for shared display',html)

    def test_reject_invalid_sources_dates_and_duplicate_ids(self):
        data=self.sample();data['records'][0]['sources'][0]['url']='javascript:alert(1)'
        with self.assertRaises(ValueError):review.validate(data)
        data=self.sample();data['records'][0]['displayPermission']='granted'
        with self.assertRaises(ValueError):review.validate(data)
        data=self.sample();data['records'].append(data['records'][0])
        with self.assertRaises(ValueError):review.queue(data,date(2026,11,29))
        data=self.sample()
        with self.assertRaises(ValueError):review.queue(data,date(2026,11,28))

if __name__=='__main__':unittest.main()
