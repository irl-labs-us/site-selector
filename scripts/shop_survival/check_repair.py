"""Check the ten-case repair overlay without rewriting the frozen pilot."""
import hashlib
import importlib.util
import json
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('initial_audit', Path(__file__).with_name('check_audit.py'))
initial = importlib.util.module_from_spec(spec)
spec.loader.exec_module(initial)


def capture_before_opening(timestamp, opening):
    """Capture availability only; a website capture never proves actual trading."""
    captured = date(int(timestamp[:4]), int(timestamp[4:6]), int(timestamp[6:8]))
    lo = date.fromisoformat(opening['earliest']) if opening.get('earliest') else None
    hi = date.fromisoformat(opening['latest']) if opening.get('latest') else None
    if lo and captured < lo:
        return 'yes'
    if hi and captured > hi:
        return 'no'
    return 'unknown'


def validate(protocol, baseline, repair):
    ids = [r['id'] for r in protocol['selected']]
    if len(ids) != 10 or len(set(ids)) != 10:
        raise ValueError('Repair requires exactly the frozen ten distinct cases')
    if Counter(r['id'] for r in repair['cases']) != Counter(ids):
        raise ValueError('Repair dropped or replaced a selected case')
    originals = {r['id']: r for r in baseline['cases']}
    effective = json.loads(json.dumps(baseline))
    effective_by_id = {r['id']: r for r in effective['cases']}
    upgrades = []
    for row in repair['cases']:
        original = originals[row['id']]
        if original['outcome'] != 'unknown' or row['before_outcome'] != original['outcome']:
            raise ValueError('Selection must be from original unknown cases')
        if row['accepted_outcome'] is not None:
            raise ValueError('Technical repair does not constitute human outcome acceptance')
        if not 1 <= len(row['new_source_paths']) <= 2:
            raise ValueError('Source path bound exceeded or undocumented')
        if set(row['operator_format']) != {'prior_experience', 'format', 'hours', 'venue_dependence'}:
            raise ValueError('Four feature groups must remain explicit, including unknowns')
        for field in row['operator_format'].values():
            if any(i < 0 or i >= len(row['evidence']) for i in field['source_indexes']):
                raise ValueError('Feature cites missing evidence')
            if field['value'] is not None and not field['source_indexes']:
                raise ValueError('Feature fact lacks provenance')
        target = effective_by_id[row['id']]
        target['outcome'] = row['proposed_outcome']
        target['evidence'] += row['evidence']
        if row.get('opening_patch'):
            target['opening'] = row['opening_patch']
        if target['outcome'] != 'unknown':
            if not any(e['kind'].startswith('explicit_relative') for e in row['evidence']):
                raise ValueError('Promotion lacks explicit relative-history source')
            upgrades.append(row['id'])
    # Reuse original date/outcome checks; this does not authenticate evidence quality.
    base_protocol = json.loads((ROOT / 'scripts/shop_survival/protocol.json').read_text())
    frame = json.loads((ROOT / 'docs/research/data/shop-survival/opening-frame.json').read_text())
    totals = initial.validate(frame, effective, base_protocol)
    return {'revisited': len(ids), 'upgraded_proposals': upgrades, 'remaining_unknown_in_repair': sum(r['proposed_outcome'] == 'unknown' for r in repair['cases']), 'effective_proposal_counts_all_27': totals['outcomes'], 'human_accepted_outcomes': 0, 'confirmed_opening_time_feature_fields': sum(f['opening_time_public_availability'] == 'confirmed' for r in repair['cases'] for f in r['operator_format'].values()), 'note': 'Counts describe audit recoverability, not survival prevalence or predictive accuracy. Structural/date checks do not authenticate sources.'}


if __name__ == '__main__':
    protocol = json.loads((ROOT / 'scripts/shop_survival/repair-protocol.json').read_text())
    folder = ROOT / 'docs/research/data/shop-survival'
    for name, expected in [('audit.json', protocol['original_audit_sha256']), ('opening-frame.json', protocol['original_frame_sha256'])]:
        if hashlib.sha256((folder / name).read_bytes()).hexdigest() != expected:
            raise ValueError('Frozen original evidence changed: ' + name)
    result = validate(protocol, json.loads((folder / 'audit.json').read_text()), json.loads((folder / 'repair-audit.json').read_text()))
    print(json.dumps(result, indent=2))
