"""Read historical public inspection exports, retaining only business-location fields.

Does not execute archive code or retain contact/violation narratives. The source
URLs and SHA-256 of complete downloaded responses are retained for provenance.
"""
import csv
import datetime
import hashlib
import io
import json
import urllib.request
import gzip
from pathlib import Path

SNAPSHOTS = {'baseline': '20201106020601', 'followup': '20250913150157'}
FIELDS = ['CAMIS', 'DBA', 'BORO', 'BUILDING', 'STREET', 'ZIPCODE', 'CUISINE DESCRIPTION',
          'Latitude', 'Longitude', 'NTA', 'Census Tract', 'BBL']


def fetch(label, timestamp, destination):
    url = f'https://web.archive.org/web/{timestamp}id_/https://data.cityofnewyork.us/api/views/43nn-pn8j/rows.csv?accessType=DOWNLOAD'
    # Store the complete public response temporarily for a reproducible hash;
    # only the minimized projection is retained in the repository.
    temporary = Path('/private/tmp/coffee-history-raw') / (timestamp+'.csv')
    temporary.parent.mkdir(parents=True, exist_ok=True)
    hasher = hashlib.sha256()
    with urllib.request.urlopen(url, timeout=60) as source, temporary.open('wb') as target:
        final_url = source.url
        while chunk := source.read(1024*1024):
            hasher.update(chunk)
            target.write(chunk)
    return project(label,timestamp,temporary,destination,final_url)


def project(label,timestamp,temporary,destination,final_url=None):
    url = f'https://web.archive.org/web/{timestamp}id_/https://data.cityofnewyork.us/api/views/43nn-pn8j/rows.csv?accessType=DOWNLOAD'
    hasher=hashlib.sha256()
    with temporary.open('rb') as source:
        while chunk:=source.read(1024*1024):hasher.update(chunk)
    with temporary.open('rb') as source:is_gzip=source.read(2)==b'\x1f\x8b'
    opener=gzip.open if is_gzip else open
    records = {}
    count = 0
    record_dates = set()
    with opener(temporary, mode='rt', newline='', encoding='utf-8-sig') as stream:
        for row in csv.DictReader(stream):
            count += 1
            camis = row.get('CAMIS', '')
            if not camis.isdigit():
                continue
            item = records.setdefault(camis, dict(attributes=set(), first_inspection=None,
                                                   last_inspection=None, first_operational_prepermit=None))
            item['attributes'].add(tuple(row.get(field, '') for field in FIELDS))
            date = row.get('INSPECTION DATE', '')
            try:
                date = datetime.datetime.strptime(date, '%m/%d/%Y').date().isoformat()
            except ValueError:
                try:
                    date = datetime.datetime.fromisoformat(date[:10]).date().isoformat()
                except ValueError:
                    date = None
            if date and date >= '2000-01-01':
                item['first_inspection'] = min(item['first_inspection'] or date, date)
                item['last_inspection'] = max(item['last_inspection'] or date, date)
                if row.get('INSPECTION TYPE', '').startswith('Pre-permit (Operational)'):
                    item['first_operational_prepermit'] = min(item['first_operational_prepermit'] or date, date)
            record_dates.add(row.get('RECORD DATE', ''))
    output = []
    for camis, item in sorted(records.items()):
        attrs = sorted(item.pop('attributes'))
        # Retain ambiguity rather than picking a future/latest business identity.
        item['identities'] = [dict(zip(FIELDS, values)) for values in attrs]
        output.append(dict(camis=camis, **item))
    payload = dict(snapshot=timestamp, url=url, finalUrl=final_url, responseSha256=hasher.hexdigest(),
                   retrievedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),
                   sourceRows=count, sourceRecordDates=sorted(record_dates), records=output)
    destination.write_bytes(gzip.compress((json.dumps(payload, separators=(',', ':'))+'\n').encode(),mtime=0))
    print(label, count, 'source rows;', len(output), 'permits;', 'record dates', sorted(record_dates), flush=True)


if __name__ == '__main__':
    for label, timestamp in SNAPSHOTS.items():
        path = Path('docs/research/data/coffee-history') / (label+'-locations.json.gz')
        if not path.exists():
            fetch(label, timestamp, path)
    history_path=Path('docs/research/data/coffee-history/permit-history.json')
    if not history_path.exists():
        import pandas as pd
        url='https://raw.githubusercontent.com/CharlesFainLehman/nyc-cuisine-atlas/20db98e6d2a1b2699b7a42c2e90df2edaed154e5/data/restaurants_raw.parquet'
        raw=urllib.request.urlopen(url,timeout=60).read()
        expected='296143a070f5dffce509d8219031c3b55b9dc0ea66c96a9d7b5a502268c4c14a'
        if hashlib.sha256(raw).hexdigest()!=expected:raise ValueError('Historical permit table hash changed')
        table=pd.read_parquet(io.BytesIO(raw),columns=['camis','first_snapshot'])
        payload={'repository':'CharlesFainLehman/nyc-cuisine-atlas','commit':'20db98e6d2a1b2699b7a42c2e90df2edaed154e5','commitDate':'2026-10-04T13:56:35Z','sourceFile':'data/restaurants_raw.parquet','sourceSha256':expected,'meaning':'First archived listing date of permit, not an opening date or same-address tenure','firstSnapshot':{str(int(r.camis)):r.first_snapshot.date().isoformat() for r in table.itertuples() if r.first_snapshot.date().isoformat()<='2020-11-06'}}
        baseline=json.loads(gzip.decompress(Path('docs/research/data/coffee-history/baseline-locations.json.gz').read_bytes()))
        ids={r['camis'] for r in baseline['records'] if any(i.get('BORO')=='Brooklyn' and 'Coffee' in i.get('CUISINE DESCRIPTION','') for i in r['identities'])}
        payload['firstSnapshot']={k:v for k,v in payload['firstSnapshot'].items() if k in ids}
        payload['retainedScope']='Brooklyn baseline coffee-classified permits only'
        history_path.write_text(json.dumps(payload,separators=(',',':'))+'\n')
