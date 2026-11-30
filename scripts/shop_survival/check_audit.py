"""Validate the frozen feasibility ledger; never fit a survival model.

Run: python3 scripts/shop_survival/check_audit.py
"""
import calendar
import hashlib
import json
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def add_months(value, months=36):
    value = date.fromisoformat(value)
    index = value.year * 12 + value.month - 1 + months
    year, month = divmod(index, 12)
    return date(year, month + 1, min(value.day, calendar.monthrange(year, month + 1)[1]))


def date_status(opening, exit_interval=None, cutoff='2026-11-29'):
    """Date eligibility only: evidence/identity decisions remain human judgments."""
    lo = date.fromisoformat(opening['earliest']) if opening.get('earliest') else None
    hi = date.fromisoformat(opening['latest']) if opening.get('latest') else None
    if lo and hi and lo > hi:
        raise ValueError('Opening interval reversed')
    hlo = add_months(lo.isoformat()) if lo else None
    hhi = add_months(hi.isoformat()) if hi else None
    cutoff_date = date.fromisoformat(cutoff)
    maturity = 'mature' if hhi and hhi <= cutoff_date else 'immature' if hlo and hlo > cutoff_date else 'uncertain' if hlo or hhi else 'unknown'
    timing = 'unknown'
    if exit_interval and exit_interval.get('earliest') and exit_interval.get('latest'):
        elo, ehi = map(date.fromisoformat, [exit_interval['earliest'], exit_interval['latest']])
        if elo > ehi or lo and ehi < lo:
            raise ValueError('Exit interval invalid for opening')
        timing = 'by_horizon' if hlo and ehi <= hlo else 'after_horizon' if hhi and elo > hhi else 'overlaps_horizon' if hlo and hhi else 'unknown'
    return {'horizon_earliest': hlo.isoformat() if hlo else None, 'horizon_latest': hhi.isoformat() if hhi else None, 'maturity': maturity, 'exit_timing': timing}


def validate(frame, audit, protocol):
    selected = frame['selected']
    if not 0 < len(selected) <= protocol['max_audited_locations']:
        raise ValueError('Approved location cap exceeded or selection empty')
    ids = [r['id'] for r in selected]
    if len(ids) != len(set(ids)):
        raise ValueError('Duplicate selected location IDs')
    rows = audit['cases']
    if Counter(r['id'] for r in rows) != Counter(ids):
        raise ValueError('Audit must retain exactly the frozen selected cases, including unknowns')
    for row in rows:
        if row['outcome'] not in protocol['outcomes']:
            raise ValueError('Invalid outcome label')
        status = date_status(row['opening'], row.get('exit_interval'), protocol['as_of_date'])
        if row['outcome'].startswith('verified_'):
            if status['maturity'] != 'mature' or not row.get('evidence'):
                raise ValueError('Verified outcome lacks maturity or source evidence')
            relative_upper = row.get('relative_exit_age_upper_months')
            direct_relative_bound = type(relative_upper) is int and 0 < relative_upper <= protocol['horizon_calendar_months'] and any(e.get('kind') in ('permanent_closure', 'business_replacement', 'relocation') for e in row['evidence'])
            if row['outcome'] == 'verified_exit_by_36_months' and status['exit_timing'] != 'by_horizon' and not direct_relative_bound:
                raise ValueError('Verified exit has ambiguous/late timing')
            if row['outcome'] == 'verified_36_month_continuity' and row.get('current_presence_only'):
                raise ValueError('Current presence alone does not establish continuity')
        for source in row.get('evidence', []):
            if not source.get('url', '').startswith(('https://', 'http://')) or not source.get('assertion'):
                raise ValueError('Missing source URL or claim')
    return {'selected': len(selected), 'audited': len(rows), 'outcomes': dict(Counter(r['outcome'] for r in rows)), 'note': 'Structural/date validation only; source quality and continuity acceptance require independent and human review.'}


if __name__ == '__main__':
    folder = ROOT / 'docs/research/data/shop-survival'
    protocol = json.loads((ROOT / 'scripts/shop_survival/protocol.json').read_text())
    frame_path = folder / 'opening-frame.json'
    if hashlib.sha256(frame_path.read_bytes()).hexdigest() != protocol['opening_frame']['frozen_frame_sha256']:
        raise ValueError('Frozen opening frame changed after outcome audit began')
    output = validate(json.loads(frame_path.read_text()), json.loads((folder / 'audit.json').read_text()), protocol)
    print(json.dumps(output, indent=2))
