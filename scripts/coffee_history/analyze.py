"""Historical administrative location-persistence validation. See protocol.json."""
import datetime as dt
import difflib
import json
import gzip
import math
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree
from scipy.stats import spearmanr
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

ROOT = Path('docs/research/data/coffee-history')
OUT = Path('docs/coordination/evidence/coffee-history')
BASE = dt.date(2020,11,6)
END = dt.date(2025,9,13)


def normalize(text):
    text = unicodedata.normalize('NFKD', text or '').encode('ascii','ignore').decode().upper()
    return re.sub(r'[^A-Z0-9]+',' ',text).strip()


def address(row):
    street = normalize(row.get('STREET'))
    street = re.sub(r'\b(\d+)(?:ST|ND|RD|TH)\b',r'\1',street)
    aliases = {'AVE':'AVENUE','AV':'AVENUE','ST':'STREET','BLVD':'BOULEVARD','RD':'ROAD','PL':'PLACE'}
    street = ' '.join(aliases.get(word,word) for word in street.split())
    return (normalize(row.get('BUILDING')),street,(row.get('ZIPCODE') or '')[:5])


def name_core(name):
    n=normalize(name)
    return ' '.join(w for w in n.split() if w not in {'CAFE','COFFEE','ROASTER','ROASTERS','SHOP','AND','LLC','INC','CORP','CORPORATION','COMPANY'})


def brand(name):
    n = normalize(name)
    if 'DUNKIN' in n: return 'DUNKIN'
    if 'STARBUCKS' in n: return 'STARBUCKS'
    if 'TIM HORTON' in n: return 'TIM HORTONS'
    return name_core(n) or n


def is_coffee(cuisine):
    return normalize(cuisine) in {'CAFE COFFEE TEA','COFFEE TEA'}


def national(name):
    n = brand(name)
    return any(token in n for token in ['DUNKIN','STARBUCKS','TIM HORTON','MCDONALD','PANERA','PRET A MANGER','PEET S','JOE THE JUICE'])


def similar(a,b):
    a,b = normalize(a),normalize(b)
    return bool(a and b) and (a==b or (name_core(a) and name_core(a)==name_core(b)) or difflib.SequenceMatcher(None,a,b).ratio()>=.85)


def identity(record):
    rows=record['identities']
    names={normalize(row.get('DBA')) for row in rows}
    addresses={address(row) for row in rows}
    if len(addresses)!=1 or len(names)!=1:return None
    return rows[0]


def coordinates(row):
    try:
        lon,lat=float(row['Longitude']),float(row['Latitude'])
        return (lon,lat) if -74.3<lon<-73.6 and 40.45<lat<40.95 else None
    except (TypeError,ValueError,KeyError):return None


def prepare():
    before=json.loads(gzip.decompress((ROOT/'baseline-locations.json.gz').read_bytes()))
    after=json.loads(gzip.decompress((ROOT/'followup-locations.json.gz').read_bytes()))
    endpoints={r['camis']:r for r in after['records']}
    by_address=defaultdict(list)
    by_number_street=defaultdict(list)
    for rec in after['records']:
        row=identity(rec)
        if row:
            key=address(row)
            by_address[key].append((rec['camis'],row))
            by_number_street[(re.sub(r'(?<=\d)[A-Z]$','',key[0]),*key[1:])].append((rec['camis'],row))
    all_baseline=[]
    for rec in before['records']:
        row=identity(rec)
        if not row:continue
        pin=coordinates(row)
        if pin:all_baseline.append(dict(camis=rec['camis'],row=row,pin=pin))
    counts=Counter(brand(row['row']['DBA']) for row in all_baseline)
    cafes=[r for r in all_baseline if is_coffee(r['row']['CUISINE DESCRIPTION'])]
    # Geometric context is fixed at baseline. Unique permits, no violation-level expansion.
    food_tree=cKDTree([(r['pin'][0]*84500,r['pin'][1]*111100) for r in all_baseline])
    cafe_tree=cKDTree([(r['pin'][0]*84500,r['pin'][1]*111100) for r in cafes])
    cohort=[]; exclusions=Counter()
    history=json.loads((ROOT/'permit-history.json').read_text())
    first_seen={camis:dt.date.fromisoformat(date) for camis,date in history['firstSnapshot'].items()}
    for rec in before['records']:
        row=identity(rec)
        if not row:
            if any(r.get('BORO','').lower()=='brooklyn' and is_coffee(r.get('CUISINE DESCRIPTION')) for r in rec['identities']):exclusions['ambiguous_baseline_identity']+=1
            continue
        if row.get('BORO','').lower()!='brooklyn' or not is_coffee(row.get('CUISINE DESCRIPTION')):continue
        pin=coordinates(row)
        if not pin:exclusions['missing_coordinates']+=1;continue
        if not rec['last_inspection'] or rec['last_inspection']>BASE.isoformat():exclusions['no_valid_baseline_inspection']+=1;continue
        endrec=endpoints.get(rec['camis']);endrow=identity(endrec) if endrec else None
        sameaddr=endrow and address(row)==address(endrow)
        samename=endrow and similar(row.get('DBA'),endrow.get('DBA'))
        candidates=by_address.get(address(row),[])
        key=address(row)
        possible=by_number_street.get((re.sub(r'(?<=\d)[A-Z]$','',key[0]),*key[1:]),[])
        successor=[cid for cid,other in possible if cid!=rec['camis'] and similar(row.get('DBA'),other.get('DBA'))]
        if sameaddr and samename:status='retained'
        elif endrec and not endrow:status='ambiguous_followup_identity'
        elif endrow and not sameaddr:status='permit_moved'
        elif endrow and sameaddr:status='same_permit_name_changed'
        elif successor:status='possible_new_permit_continuation'
        elif candidates:status='different_business_registered_at_address'
        else:status='absent_no_address_evidence'
        seen=first_seen.get(rec['camis'])
        if seen is None or seen>BASE:seen=BASE
        history_years=(BASE-seen).days/365.2425
        point=(pin[0]*84500,pin[1]*111100)
        context={}
        for radius in (200,400,800):
            food_ids=food_tree.query_ball_point(point,radius)
            cafe_ids=cafe_tree.query_ball_point(point,radius)
            foods=[all_baseline[j] for j in food_ids if all_baseline[j]['camis']!=rec['camis']]
            nearcafes=[cafes[j] for j in cafe_ids if cafes[j]['camis']!=rec['camis']]
            cuisines=Counter(r['row']['CUISINE DESCRIPTION'] for r in foods)
            entropy=-sum((n/len(foods))*math.log(n/len(foods)) for n in cuisines.values()) if foods else 0
            context[str(radius)]={'cafes':len(nearcafes),'food_businesses':len(foods),'cuisine_entropy':entropy}
        cohort.append(dict(camis=rec['camis'],name=row['DBA'],brand=brand(row['DBA']),address=list(address(row)),pin=list(pin),nta=row.get('NTA'),national_chain=national(row['DBA']),baseline_brand_locations=counts[brand(row['DBA'])],record_age_lower_bound=history_years,baseline_last_inspection=rec['last_inspection'],permit_history_missing=rec['camis'] not in first_seen,status=status,retained=int(status=='retained'),endpoint_name=endrow.get('DBA') if endrow else None,endpoint_address=list(address(endrow)) if endrow else None,address_successor_camises=successor,other_registered_names=[other['DBA'] for cid,other in candidates if cid!=rec['camis']],context=context))
    OUT.mkdir(exist_ok=True,parents=True)
    (OUT/'cohort.json').write_text(json.dumps({'baseline':BASE.isoformat(),'followup':END.isoformat(),'followupDays':(END-BASE).days,'exclusions':dict(exclusions),'records':cohort},separators=(',',':'))+'\n')
    return cohort,dict(exclusions)


FEATURES=['log_cafes','log_food','record_age','log_brand_locations','cuisine_entropy','cafe_share','national_chain']
MODELS={'intercept':[], 'nearby_activity':[0,1], 'activity_plus_permit_history':[0,1,2],
        'activity_plus_business_context':[0,1,3,4,5,6], 'full_available':list(range(7))}


def design(rows,radius):
    values=[]
    for r in rows:
        c=r['context'][str(radius)]
        values.append([math.log1p(c['cafes']),math.log1p(c['food_businesses']),r['record_age_lower_bound'],math.log1p(r['baseline_brand_locations']),c['cuisine_entropy'],c['cafes']/max(c['food_businesses'],1),int(r['national_chain'])])
    return np.asarray(values,dtype=float)


def evaluate(rows,radius,secondary=False):
    x=design(rows,radius);y=np.array([r['retained'] for r in rows]);brands=np.array([r['brand'] for r in rows])
    spatial=np.array([r['nta'] or f'{math.floor(r["pin"][0]*84500/1000)}:{math.floor(r["pin"][1]*111100/1000)}' for r in rows])
    groups=brands if secondary else spatial
    predictions={name:np.full(len(rows),np.nan) for name in MODELS}
    fold_records=[]
    for fold,(train,test) in enumerate(GroupKFold(5).split(x,y,groups)):
        if not secondary:
            # No training observation shares a test brand, including small local chains.
            held=set(brands[test]);train=np.array([j for j in train if brands[j] not in held])
        assert not (set(groups[train]) & set(groups[test])), 'Geography/brand fold leakage'
        if not secondary:assert not (set(brands[train]) & set(brands[test])), 'Shared brand leakage'
        if len(set(y[train]))<2:raise ValueError('Training fold lacks both outcomes')
        fold_records.append(dict(fold=fold,train=len(train),test=len(test),train_positive=int(y[train].sum()),test_positive=int(y[test].sum())))
        for name,cols in MODELS.items():
            if not cols:predictions[name][test]=y[train].mean();continue
            model=make_pipeline(StandardScaler(),LogisticRegression(C=1,max_iter=2000,random_state=42))
            model.fit(x[train][:,cols],y[train]);predictions[name][test]=model.predict_proba(x[test][:,cols])[:,1]
    metrics={}
    for name,p in predictions.items():
        assert np.isfinite(p).all()
        metrics[name]=dict(auc=roc_auc_score(y,p),brier=brier_score_loss(y,p),log_loss=log_loss(y,p))
    # Paired out-of-fold loss changes resampled by baseline neighborhood, never by row.
    rng=np.random.default_rng(42);unique=np.unique(spatial);indices={g:np.flatnonzero(spatial==g) for g in unique}
    comparisons={}
    for name in MODELS:
        if name=='intercept':continue
        changes=[]
        base_error=(predictions['nearby_activity']-y)**2
        error=(predictions[name]-y)**2
        for _ in range(1000):
            sample=np.concatenate([indices[g] for g in rng.choice(unique,len(unique),replace=True)])
            changes.append(float(np.mean(error[sample]-base_error[sample])))
        comparisons[name]=dict(delta_brier_vs_activity=float(np.mean(error-base_error)),ci95=np.quantile(changes,[.025,.975]).tolist())
        reference=(predictions['intercept']-y)**2
        against_intercept=[]
        rng2=np.random.default_rng(142)
        for _ in range(1000):
            sample=np.concatenate([indices[g] for g in rng2.choice(unique,len(unique),replace=True)])
            against_intercept.append(float(np.mean(error[sample]-reference[sample])))
        comparisons[name]['delta_brier_vs_intercept']=float(np.mean(error-reference))
        comparisons[name]['ci95_vs_intercept']=np.quantile(against_intercept,[.025,.975]).tolist()
    effects={}
    for col,key in enumerate(FEATURES):
        v=x[:,col];qs=np.unique(np.quantile(v,[0,.25,.5,.75,1]));strata=[]
        for j,(lo,hi) in enumerate(zip(qs[:-1],qs[1:])):
            mask=(v>=lo)&((v<=hi) if j==len(qs)-2 else (v<hi))
            if mask.any():strata.append(dict(low=float(lo),high=float(hi),n=int(mask.sum()),retained=int(y[mask].sum()),rate=float(y[mask].mean())))
        effects[key]=strata
    pairs=[dict(a=FEATURES[a],b=FEATURES[b],spearman=float(spearmanr(x[:,a],x[:,b]).correlation)) for a in range(x.shape[1]) for b in range(a+1,x.shape[1]) if np.std(x[:,a])>0 and np.std(x[:,b])>0]
    pairs.sort(key=lambda p:abs(p['spearman']),reverse=True)
    return dict(n=len(rows),retained=int(y.sum()),retention_rate=float(y.mean()),radius=radius,validation='brand-held-out' if secondary else 'baseline-neighborhood-held-out-with-brand-purge',geographic_groups=len(unique),brands=len(set(brands)),folds=fold_records,models=metrics,comparisons=comparisons,feature_strata=effects,correlations=pairs),predictions


def main():
    cohort,exclusions=prepare()
    print('Cohort',len(cohort),'statuses',dict(Counter(r['status'] for r in cohort)),flush=True)
    variants={
        'all_permits':cohort,
        'excluding_national_chains':[r for r in cohort if not r['national_chain']],
        'identity_unambiguous':[r for r in cohort if r['status'] not in ['possible_new_permit_continuation','same_permit_name_changed','ambiguous_followup_identity']],
        'address_evidenced_only':[r for r in cohort if r['status'] in ['retained','different_business_registered_at_address','permit_moved']],
        'recent_baseline_inspection':[r for r in cohort if r['baseline_last_inspection']>='2018-11-06' and not r['national_chain']],
    }
    result=dict(protocol=json.loads(Path('scripts/coffee_history/protocol.json').read_text()),exclusions=exclusions,status_counts=dict(Counter(r['status'] for r in cohort)),national_chain_statuses=dict(Counter(r['status'] for r in cohort if r['national_chain'])),runs={})
    oof=[]
    for name,rows in variants.items():
        if len(rows)<30 or len(set(r['retained'] for r in rows))<2:continue
        result['runs'][name],predictions=evaluate(rows,400)
        if name=='excluding_national_chains':
            for rowindex,row in enumerate(rows):oof.append(dict(camis=row['camis'],**{name:float(p[rowindex]) for name,p in predictions.items()}))
            for radius in (200,800):result['runs'][name+'_radius_'+str(radius)],_=evaluate(rows,radius)
            result['runs'][name+'_brand_holdout'],_=evaluate(rows,400,True)
        print(name,result['runs'][name]['models'],flush=True)
    (OUT/'results.json').write_text(json.dumps(result,indent=2,allow_nan=False)+'\n')
    (OUT/'held-out-predictions.json').write_text(json.dumps(oof,separators=(',',':'))+'\n')


if __name__=='__main__':main()
