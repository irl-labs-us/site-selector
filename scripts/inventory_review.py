#!/usr/bin/env python3
"""Build a local curator review page; research records never enter public assets."""
from __future__ import annotations
import argparse
from datetime import date, datetime, timedelta
from html import escape
import json
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
DEFAULT = ROOT / '.inventory-local/storefront-inventory.json'

def day(value):
    return date.fromisoformat(value)

def queue(data, today):
    rows = []
    ids = set()
    for entry in data['records']:
        if not entry.get('id') or entry['id'] in ids:
            raise ValueError('Each research record needs a unique ID')
        ids.add(entry['id'])
        checked = day(entry['checkedOn'])
        if checked > today:
            raise ValueError('A successful check cannot be in the future')
        due = checked + timedelta(days=14)
        attempt = entry.get('lastAttempt', {})
        failed = attempt.get('outcome') == 'source-unavailable' and checked <= day(attempt['on']) <= today
        # Confirmation does not arise from inspecting an advertisement.
        state = 'source unavailable' if failed else 'needs recheck' if today >= due else 'research only'
        reasons = ['Shared-display permission not established', *entry.get('notes',[])]
        if entry.get('confirmedOn'):
            reasons.append('Review direct confirmation evidence before publishing')
        else:
            reasons.append('Direct availability confirmation not recorded')
        rows.append({**entry, 'reviewState':state, 'recheckOn':due.isoformat(),
                     'nextCheckOn':min(checked+timedelta(days=7),due).isoformat(), 'reasons':reasons})
    return sorted(rows, key=lambda row:(row['recheckOn'], row['address'], row['unit']))

def render(data, rows, today, map_url=None):
    e=lambda v:escape(str(v), quote=True)
    cards=[]
    for row in rows:
        primary=row.get('facts',[])[:2]
        extra=row.get('facts',[])[2:]
        facts=''
        for fact in primary:
            cue=''
            if fact['label']=='Advertised rent' and 'not established' in fact.get('scope','') and fact['value'] not in ['Unknown','Upon request','Call for Price']:
                cue=' · period unverified'
            if fact['label']=='Advertised area':
                cue=' · '+fact.get('scope','Unit scope unverified')
            facts+='<p class="fact"><strong>'+e(fact['label'])+': '+e(fact['value'])+'</strong><small>'+e(cue)+'</small></p>'
        scope=''.join('<li>'+e(fact['label'])+': '+e(fact.get('scope','Unit scope needs review'))+'</li>' for fact in primary)
        extra_facts=''.join('<li>'+e(fact['label'])+': '+e(fact['value'])+' · '+e(fact.get('scope',''))+'</li>' for fact in extra)
        links=''.join('<li><a href="'+e(link['url'])+'" target="_blank" rel="noreferrer">'+e(link['label'])+'</a></li>' for link in row['sources'])
        from urllib.parse import quote
        directions='https://www.google.com/maps/dir/?api=1&destination='+quote(row['address']+', Brooklyn, NY')
        location=row.get('location',{})
        location_label='Approximate parcel point; entrance unverified' if location.get('status')=='matched' else 'Address not mapped'
        cards.append('<article data-state="'+e(row['reviewState'])+'"><h2>'+e(row['address'])+'<span>'+e(row['unit'])+'</span></h2><p class="meta">'+e(row['neighborhood'])+
          '</p><p class="status">'+e(row['reviewState'].capitalize())+(' · Held for review' if row.get('holdReason') else '')+'</p>'+facts+
          '<p class="meta">Checked '+e(row['checkedOn'])+' · Confirmed '+e(row.get('confirmedOn') or 'not recorded')+
          '</p><p class="meta">Next check '+e(row['nextCheckOn'])+' · Expires '+e(row['recheckOn'])+
          '</p><p class="meta">'+e(location_label)+' · <a href="'+e(directions)+'" target="_blank" rel="noreferrer">Directions by address</a></p><details><summary>Evidence, limitations and next action</summary><ul>'+scope+extra_facts+links+
          '</ul><p>'+e('; '.join(row['reasons']))+'</p><p>'+e(row.get('nextAction','Reopen the original source; verify the specific unit and quoted terms.'))+'</p></details></article>')
    sources=''.join('<li><strong>'+e(source['name'])+'</strong>: '+e(source['use'])+' <a href="'+e(source['url'])+'">Source</a></li>' for source in data['sources'])
    template='''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Site Selector · Curator review</title>
<style>body{font:16px/1.5 system-ui,sans-serif;color:#153d39;background:#faf9f5;margin:0}main{max-width:980px;margin:auto;padding:24px}h1{font-size:1.7rem}h2{font-size:1.2rem;margin:0}article,header,aside{background:white;border:1px solid #d9ded4;border-radius:12px;padding:20px;margin-bottom:16px}p{margin:10px 0}a{color:#225849}h2{font-family:Georgia,serif}h2 span{display:block;font:600 1rem/1.4 system-ui,sans-serif;margin-top:6px}.meta{color:#50635d;font-size:.875rem}.status{font-weight:600;color:#225849}.fact{margin:8px 0}.fact small{display:block;color:#50635d}input,select{display:block;width:100%;border:1px solid #aebcb2;border-radius:8px;background:white;color:#153d39;margin-top:6px}input:focus-visible,select:focus-visible,a:focus-visible,summary:focus-visible{outline:3px solid #cb9233;outline-offset:2px}button,input,select{font:inherit;padding:10px;max-width:100%;box-sizing:border-box}label{display:block;margin:10px 0}#records{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:16px}article{margin:0;overflow-wrap:anywhere}summary{cursor:pointer}small{font-size:.875rem}.notice{border-left:4px solid #29717b;padding-left:12px}li{margin:8px 0}@media(max-width:500px){main{padding:14px}header,aside,article{padding:16px}}</style>
<main><header><p>Site Selector · Curator workspace</p><h1>Weekly storefront review</h1><p>Prepared ASOF · COUNT researched unit leads · 0 cleared for shared display</p><p class="notice">Private research · no confirmed offers or shared-display grants. Research stays separate from shared listings.</p><p>Weekly manual review · renew evidence before day 14 in New York.</p><label>Find an address or neighborhood<input id="search" type="search" placeholder="Search research leads"></label><label>Review state<select id="state"><option value="">All research leads</option><option>research only</option><option>needs recheck</option><option>source unavailable</option></select></label><p id="count" role="status"></p></header>
MAPLINK<section id="records">CARDS</section><aside><h2>Source register</h2><ul>SOURCES</ul><p>Public visibility does not establish a shared-display grant. Grants and private confirmations stay outside distributed assets. City records add parcel context; they cannot establish current unit availability.</p><p>To record a review, edit the source register JSON and rebuild this page. Advance checkedOn only after inspecting the relevant offer. Record failed attempts separately. Do not manufacture a confirmedOn date from a page check.</p></aside></main>
<script>const cards=[...document.querySelectorAll('article')];function filter(){let n=0;for(const card of cards){card.hidden=!(card.textContent.toLowerCase().includes(document.getElementById('search').value.toLowerCase())&&(!document.getElementById('state').value||card.dataset.state===document.getElementById('state').value));if(!card.hidden)n++;}document.getElementById('count').textContent=n+' leads shown';}document.getElementById('search').oninput=filter;document.getElementById('state').onchange=filter;filter();</script></html>'''
    maplink='<aside><a href="'+e(map_url)+'">Open research locations on the Site Selector map</a><p>Local preview must be running with research enabled. Research pins remain unconfirmed and separate from shared listings.</p></aside>' if map_url else ''
    return template.replace('ASOF',e(today)).replace('COUNT',str(len(rows))).replace('CARDS',''.join(cards)).replace('SOURCES',sources).replace('MAPLINK',maplink)

def validate(data):
    from urllib.parse import urlsplit
    if data.get('schema_version') != 1 or not isinstance(data.get('records'),list):
        raise ValueError('Unsupported research register')
    for entry in data['records']:
        if entry.get('displayPermission') != 'not-established':
            raise ValueError('This tool is research-only; approved publication needs a separate curated record')
        for name in ('address','unit','neighborhood','checkedOn'):
            if not isinstance(entry.get(name),str) or not entry[name].strip():
                raise ValueError('Missing research field: '+name)
        for link in entry['sources']:
            url=urlsplit(link['url'])
            if url.scheme!='https' or not url.netloc or url.username or url.password:
                raise ValueError('Research links must use HTTPS without credentials')
    for source in data['sources']:
        url=urlsplit(source['url'])
        if url.scheme!='https' or not url.netloc or url.username or url.password:
            raise ValueError('Invalid source register link')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',type=Path,default=DEFAULT)
    parser.add_argument('--as-of',type=day,default=datetime.now(ZoneInfo('America/New_York')).date())
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--map-url',help='Optional running local research preview URL')
    args=parser.parse_args()
    if args.output.resolve().is_relative_to((ROOT/'prototype').resolve()):
        parser.error('Curator output must stay outside the served prototype directory')
    data=json.loads(args.source.read_text())
    validate(data)
    rows=queue(data,args.as_of)
    if args.map_url:
        from urllib.parse import urlsplit
        url=urlsplit(args.map_url)
        if url.scheme!='http' or url.hostname not in ['127.0.0.1','localhost'] or url.username or url.password:
            parser.error('Map link must target the local preview')
    args.output.write_text(render(data,rows,args.as_of,args.map_url))
    print(f'{len(rows)} research leads; 0 shared listings published. Review: {args.output}')

if __name__=='__main__':
    main()
