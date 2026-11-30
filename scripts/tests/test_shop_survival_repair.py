import copy
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('repair', ROOT / 'scripts/shop_survival/check_repair.py')
repair = importlib.util.module_from_spec(spec)
spec.loader.exec_module(repair)


class RepairChecks(unittest.TestCase):
    def setUp(self):
        self.protocol = json.loads((ROOT / 'scripts/shop_survival/repair-protocol.json').read_text())
        self.baseline = json.loads((ROOT / 'docs/research/data/shop-survival/audit.json').read_text())
        self.rows = json.loads((ROOT / 'docs/research/data/shop-survival/repair-audit.json').read_text())

    def test_capture_after_opening_is_not_opening_time_knowledge(self):
        self.assertEqual(repair.capture_before_opening('20190723161204', {'earliest': None, 'latest': '2019-07-02'}), 'no')

    def test_capture_inside_opening_interval_stays_uncertain(self):
        self.assertEqual(repair.capture_before_opening('20190701161204', {'earliest': '2019-06-01', 'latest': '2019-07-02'}), 'unknown')

    def test_same_day_capture_needs_time_evidence(self):
        self.assertEqual(repair.capture_before_opening('20190702080000', {'earliest': '2019-07-02', 'latest': '2019-07-02'}), 'unknown')

    def test_unknown_case_cannot_be_replaced(self):
        self.rows['cases'][0]['id'] = '01'
        with self.assertRaises(ValueError):
            repair.validate(self.protocol, self.baseline, self.rows)

    def test_repair_does_not_accept_outcomes_for_owner(self):
        self.rows['cases'][0]['accepted_outcome'] = 'unknown'
        with self.assertRaises(ValueError):
            repair.validate(self.protocol, self.baseline, self.rows)

    def test_current_listing_alone_cannot_promote(self):
        row = self.rows['cases'][0]
        row['proposed_outcome'] = 'verified_36_month_continuity'
        row['evidence'] = [e for e in row['evidence'] if not e['kind'].startswith('explicit_relative')]
        with self.assertRaises(ValueError):
            repair.validate(self.protocol, self.baseline, self.rows)

    def test_overlay_preserves_original_records(self):
        before = copy.deepcopy(self.baseline)
        result = repair.validate(self.protocol, self.baseline, self.rows)
        self.assertEqual(self.baseline, before)
        self.assertEqual(result['human_accepted_outcomes'], 0)
        self.assertEqual(sum(result['effective_proposal_counts_all_27'].values()), 27)


if __name__ == '__main__':
    unittest.main()
