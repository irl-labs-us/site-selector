#!/usr/bin/env python3
"""Stream fresh official NYCWalks GeoJSON and compare audited overlap candidates.
This script makes no product changes; geometry overlap is not a facility-identity rule.
"""
import argparse,hashlib,json,platform
from pathlib import Path
import pyproj,shapely
from shapely.geometry import shape, LineString
from shapely import affinity
from shapely.ops import transform
EPS=1e-6

def digest(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for chunk in iter(lambda:f.read(1024*1024),b''):h.update(chunk)
 return h.hexdigest()

def features(path):
 decoder=json.JSONDecoder(); buf=''; start=False
 with path.open() as f:
  while True:
   chunk=f.read(1024*1024)
   if not chunk and not buf:break
   buf+=chunk
   if not start:
    marker='"features":['; pos=buf.find(marker)
    if pos<0:
     if not chunk:raise ValueError('features array not found')
     continue
    buf=buf[pos+len(marker):];start=True
   while True:
    buf=buf.lstrip(' \r\n\t,')
    if buf.startswith(']'):return
    try:value,n=decoder.raw_decode(buf)
    except json.JSONDecodeError:
     if not chunk:raise
     break
    yield value;buf=buf[n:]

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--source',type=Path,required=True);ap.add_argument('--audit',type=Path,required=True);ap.add_argument('--network',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args()
 audit=json.loads(a.audit.read_text()); pairs=audit['overlap_pairs'];targets={p[k] for p in pairs for k in ['sid_a','sid_b']}
 exported=json.loads(a.network.read_text().split('const morningSegments = ',1)[1].strip().rstrip(';'))
 # Fresh official download declares EPSG6538. Inspect header rather than assuming WGS84.
 with a.source.open() as f:header=f.read(500)
 assert 'EPSG:6538' in header, 'Unexpected source CRS'
 project=pyproj.Transformer.from_crs('EPSG:6538','EPSG:4326',always_xy=True)
 found={};counts={};n=0
 for f in features(a.source):
  n+=1;sid=f['properties']['id']
  if sid in targets:found[sid]=f;counts[sid]=counts.get(sid,0)+1
 print('Streamed',n,'features; retained',len(found),'candidate IDs',flush=True)
 checks=[];geoms={};rounded_geoms={}
 for i in sorted({p[k] for p in pairs for k in ['row_a','row_b']}):
  row=exported[i];sid=row[0];f=found.get(sid)
  if not f:checks.append({'row':i,'sid':sid,'source_found':False});continue
  g=shape(f['geometry']);geoms[sid]=g;wgs=transform(project.transform,g)
  flat=[round(v*1e6) for xy in wgs.coords for v in xy]
  reverse=[v for xy in reversed(list(zip(flat[::2],flat[1::2]))) for v in xy]
  props=f['properties']; coords_match=row[3] in [flat,reverse]
  coordinate_count_match=len(flat)==len(row[3])
  max_delta=min(max(abs(x-y) for x,y in zip(option,row[3])) for option in [flat,reverse]) if coordinate_count_match else None
  rounded_geoms[sid]=affinity.affine_transform(LineString([(flat[k]/1e6,flat[k+1]/1e6) for k in range(0,len(flat),2)]),[84500,0,0,111100,74*84500,-40.6*111100])
  checks.append({'row':i,'sid':sid,'source_found':True,'source_id_occurrences':counts[sid],'export_coordinate_match_after_transform_and_quantization':coords_match,'coordinate_count_match':coordinate_count_match,'max_quantized_coordinate_delta_millionths_of_degree':max_delta,'weekday_value_match':props.get('predwkdyAM')==row[1],'weekend_value_match':props.get('predwkndAM')==row[2],'properties':props,'source_geometry':f['geometry']})
 outcomes=[]
 for p in pairs:
  sa,sb=p['sid_a'],p['sid_b'];rec=dict(p)
  if sa not in geoms or sb not in geoms:rec['source_status']='missing';outcomes.append(rec);continue
  ga,gb=geoms[sa],geoms[sb];length=ga.intersection(gb).length
  round_overlap=rounded_geoms[sa].intersection(rounded_geoms[sb]).length
  checks_by_row={r['row']:r for r in checks}
  correspondence=all(checks_by_row[p[k]]['export_coordinate_match_after_transform_and_quantization'] and checks_by_row[p[k]]['weekday_value_match'] and checks_by_row[p[k]]['weekend_value_match'] for k in ['row_a','row_b'])
  rec.update(both_rows_exactly_correspond_to_export=correspondence,reconstructed_quantized_source_overlap_meters=round_overlap,reconstructed_quantized_source_positive_overlap=round_overlap>EPS,source_overlap_meters=length,source_geometries_equal=ga.equals(gb),source_distance_meters=ga.distance(gb),source_positive_length_overlap=length>EPS)
  pa,pb=found[sa]['properties'],found[sb]['properties'];rec['equal_source_attribute_keys']=[k for k in sorted(set(pa)&set(pb)) if pa[k]==pb[k]];rec['different_source_attributes']={k:[pa.get(k),pb.get(k)] for k in sorted(set(pa)|set(pb)) if pa.get(k)!=pb.get(k)}
  outcomes.append(rec)
 result={'schema_version':1,'source_url':'https://www.dropbox.com/scl/fi/08is52ow5mowh8ieali8n/NYC_pednetwork_estimates_counts_2018-2019.geojson?dl=1&rlkey=vdgyuvyzzkgovg1ygnfib1afp','source_project':'https://cityform.mit.edu/projects/nycwalks','source_crs':'EPSG:6538','source_unit':'metre','runtime':{'python':platform.python_version(),'shapely':shapely.__version__,'pyproj':pyproj.__version__},'sha256':{'source':digest(a.source),'network':digest(a.network),'audit':digest(a.audit),'script':digest(Path(__file__))},'counts':{'source_features':n,'target_source_ids':len(targets),'found_source_ids':len(found),'candidate_rows':len(checks),'candidate_rows_matching_export_coordinates_and_period_values':sum(c.get('export_coordinate_match_after_transform_and_quantization',False) and c.get('weekday_value_match',False) and c.get('weekend_value_match',False) for c in checks),'candidate_pairs':len(pairs),'pairs_with_both_rows_exactly_corresponding':sum(r.get('both_rows_exactly_correspond_to_export',False) for r in outcomes),'exactly_corresponding_pairs_with_quantization_created_overlap':sum(r.get('both_rows_exactly_correspond_to_export',False) and r.get('reconstructed_quantized_source_positive_overlap',False) and not r.get('source_positive_length_overlap',False) for r in outcomes),'source_quantized_reconstruction_positive_overlap_pairs':sum(r.get('reconstructed_quantized_source_positive_overlap',False) for r in outcomes),'positive_length_source_overlap_pairs':sum(r.get('source_positive_length_overlap',False) for r in outcomes),'equal_source_geometry_pairs':sum(r.get('source_geometries_equal',False) for r in outcomes)},'candidate_source_checks':checks,'pairs':outcomes,'limitations':['Fresh source download is not attested byte-identical to the historical build input.','ID correspondence is tested using transformed quantized coordinates and both morning-period values; failed correspondence must not be treated as exact historical identity.','Topology and coincidence do not establish same facility or direction. No deduplication performed.','No near-overlap snapping; results compare exact source geometry at numerical tolerance 0.000001 metre.']}
 a.out.write_text(json.dumps(result,indent=2,sort_keys=True)+'\n');print(json.dumps(result['counts'],sort_keys=True))
if __name__=='__main__':main()
