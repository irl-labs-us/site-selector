"""Meaningful calendar/uncertainty boundaries for the feasibility protocol."""
import importlib.util
import json
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('check_audit', Path(__file__).parents[1] / 'shop_survival/check_audit.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class CalendarBoundaries(unittest.TestCase):
    def test_calendar_months_leap_day(self):
        self.assertEqual(module.add_months('2020-02-29').isoformat(), '2023-02-28')

    def test_exit_interval_crossing_uncertain_horizon(self):
        result = module.date_status({'earliest': '2018-01-01', 'latest': '2018-01-31'}, {'earliest': '2021-01-10', 'latest': '2021-02-02'})
        self.assertEqual(result['exit_timing'], 'overlaps_horizon')

    def test_exit_on_earliest_horizon(self):
        result = module.date_status({'earliest': '2018-01-01', 'latest': '2018-01-31'}, {'earliest': '2020-12-30', 'latest': '2021-01-01'})
        self.assertEqual(result['exit_timing'], 'by_horizon')

    def test_unknown_opening_does_not_become_mature(self):
        self.assertEqual(module.date_status({'earliest': None, 'latest': None})['maturity'], 'unknown')

    def test_maturity_requires_whole_interval(self):
        self.assertEqual(module.date_status({'earliest': '2023-11-01', 'latest': '2023-12-01'})['maturity'], 'uncertain')

    def test_open_by_bound_alone_proves_followup_maturity(self):
        result = module.date_status({'earliest': None, 'latest': '2018-01-31'})
        self.assertEqual(result['maturity'], 'mature')
        self.assertIsNone(result['horizon_earliest'])
        self.assertEqual(result['horizon_latest'], '2021-01-31')

    def test_missing_lower_bound_cannot_prove_early_exit(self):
        result = module.date_status({'earliest': None, 'latest': '2018-01-31'}, {'earliest': '2018-02-01', 'latest': '2018-03-01'})
        self.assertEqual(result['exit_timing'], 'unknown')

    def test_reversed_interval_rejected(self):
        with self.assertRaises(ValueError):
            module.date_status({'earliest': '2018-02-01', 'latest': '2018-01-01'})


    def test_full_ledger_cannot_drop_unknown_case(self):
        folder = Path(__file__).resolve().parents[2]
        frame = json.loads((folder / 'docs/research/data/shop-survival/opening-frame.json').read_text())
        audit = json.loads((folder / 'docs/research/data/shop-survival/audit.json').read_text())
        protocol = json.loads((folder / 'scripts/shop_survival/protocol.json').read_text())
        audit['cases'].pop()
        with self.assertRaises(ValueError):
            module.validate(frame, audit, protocol)

    def test_current_listing_cannot_be_promoted_to_continuity(self):
        folder = Path(__file__).resolve().parents[2]
        frame = json.loads((folder / 'docs/research/data/shop-survival/opening-frame.json').read_text())
        audit = json.loads((folder / 'docs/research/data/shop-survival/audit.json').read_text())
        protocol = json.loads((folder / 'scripts/shop_survival/protocol.json').read_text())
        row = next(r for r in audit['cases'] if r['id'] == '05')
        row['outcome'] = 'verified_36_month_continuity'
        with self.assertRaises(ValueError):
            module.validate(frame, audit, protocol)


if __name__ == '__main__':
    unittest.main()
