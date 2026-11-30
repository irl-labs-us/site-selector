#!/usr/bin/env python3
"""Read-only network-overlap audit. No deduplication or product changes.

python3 audit.py --repo REPO --out OUT [--blockgroups ORIGINAL_GEOJSON]
Metric transform matches build_census_heatmap.py. Tolerance is numerical only;
nearby/parallel facilities are never snapped together. Row indices are zero-based.
"""
import argparse, collections, hashlib, json, math, platform, subprocess, sys
from pathlib import Path
import shapely
from shapely import affinity, make_valid
from shapely.geometry import LineString, shape
from shapely.ops import unary_union
from shapely.strtree import STRtree
EPS = 1e-6

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def metric(g): return affinity.affine_transform(g,[84500,0,0,111100,74*84500,-40.6*111100])
def valid(v): return isinstance(v,(int,float)) and math.isfinite(v) and v>=0

def main():
 ap=argparse.ArgumentParser(); ap.add_argument('--repo',required=True,type=Path); ap.add_argument('--out',required=True,type=Path); ap.add_argument('--blockgroups',type=Path); a=ap.parse_args(); a.out.mkdir(parents=True,exist_ok=True)
 source=a.repo/'prototype/brooklyn-morning.js'; census=a.repo/'prototype/census-data.js'
 rows=json.loads(source.read_text().split('const morningSegments = ',1)[1].strip().rstrip(';'))
 lines=[metric(LineString([(c[i]/1e6,c[i+1]/1e6) for i in range(0,len(c),2)])) for _,_,_,c in rows]
 ids=collections.defaultdict(list); hashes=collections.defaultdict(list); geometry=collections.defaultdict(list)
 self_rows=[]
 for i,(r,line) in enumerate(zip(rows,lines)):
  ids[r[0]].append(i); hashes[json.dumps(r,separators=(',',':'))].append(i)
  coords=tuple(zip(r[3][::2],r[3][1::2])); geometry[min(coords,coords[::-1])].append(i)
  portions=[] if line.is_simple else [LineString([x,y]) for x,y in zip(line.coords,list(line.coords)[1:]) if x!=y]
  if portions:
   delta=line.length-unary_union(portions).length
   if delta>EPS: self_rows.append({'row':i,'sid':r[0],'retrace_meters':delta})
 print('Loaded rows and checked self retracing',flush=True)
 tree=STRtree(lines); overlaps=[]; overlap_rows=set(); exact_pairs=0; same_id_overlaps=[]
 for i,line in enumerate(lines):
  for j in tree.query(line,predicate='intersects'):
   j=int(j)
   if j<=i: continue
   length=line.intersection(lines[j]).length
   if length<=EPS: continue
   equal=line.equals(lines[j]); same=rows[i][0]==rows[j][0]
   record={'row_a':i,'row_b':j,'sid_a':rows[i][0],'sid_b':rows[j][0],'overlap_meters':length,'same_source_id':same,'topologically_equal_geometry':equal,'same_weekday_value':rows[i][1]==rows[j][1],'same_weekend_value':rows[i][2]==rows[j][2]}
   overlaps.append(record); overlap_rows.update((i,j)); exact_pairs+=equal
   if same: same_id_overlaps.append(record)
 print('Pair intersections complete:',len(overlaps),flush=True)
 repeated=[]
 for sid,indexes in sorted(ids.items()):
  if len(indexes)>1:
   covered=unary_union([lines[i] for i in indexes]).length
   repeated.append({'sid':sid,'rows':indexes,'summed_length_meters':sum(lines[i].length for i in indexes),'union_length_meters':covered,'excess_length_meters':sum(lines[i].length for i in indexes)-covered})
 # Global union answers geometric coverage, not whether coincident modeled facilities are duplicates.
 total_length=sum(x.length for x in lines); union_length=unary_union(lines).length
 snapshot=json.loads(census.read_text().split('const censusHeatmap = ',1)[1].strip().rstrip(';'))
 if a.blockgroups:
  features=json.loads(a.blockgroups.read_text())['features']; features=sorted(features,key=lambda f:f['properties']['GEOID']); label='Fresh official TIGER2024 polygons, same vintage; not attested byte-identical to historical build input'
 else:
  features=snapshot['features']; label='DISPLAY polygons: clipped, simplified, rounded; NOT original aggregation boundaries'
 geoids=[]; polygons=[]; invalid=[]
 for f in features:
  if f['geometry'] is None: continue
  g=metric(shape(f['geometry'])); code=f['properties'].get('GEOID',f['properties'].get('geoid'))
  if not g.is_valid: invalid.append(code); g=make_valid(g)
  if g.geom_type=='GeometryCollection': g=unary_union([part for part in g.geoms if part.geom_type in ['Polygon','MultiPolygon']])
  if g.is_empty: continue
  polygons.append(g); geoids.append(code)
 ptree=STRtree(polygons); polygon_pairs=[]; boundaries=[]
 for i,p in enumerate(polygons):
  for j in ptree.query(p,predicate='intersects'):
   j=int(j)
   if j<=i: continue
   intersection=p.intersection(polygons[j]); area=intersection.area
   if area>EPS: polygon_pairs.append({'group_a':geoids[i],'group_b':geoids[j],'overlap_sq_meters':area})
   border=p.boundary.intersection(polygons[j].boundary)
   if border.length>EPS: boundaries.append((i,j,border))
 print('Polygon topology complete',flush=True)
 # Match each row to groups once, mirroring current product loop. Track source rows with positive-length overlaps.
 totals=[{'geoid':g,'network_meters':0.,'weekday_meters':0.,'weekend_meters':0.,'weekday_numerator':0.,'weekend_numerator':0.,'source_ids':set(),'overlap_candidate_rows':set(),'overlap_candidate_network_meters':0.,'self_retrace_rows':set()} for g in geoids]
 row_group_portions=collections.defaultdict(list); self_ids={r['row'] for r in self_rows}
 for i,line in enumerate(lines):
  for j in ptree.query(line,predicate='intersects'):
   j=int(j); portion=line.intersection(polygons[j]); length=portion.length
   if length<=0: continue
   t=totals[j]; t['network_meters']+=length; t['source_ids'].add(rows[i][0]); row_group_portions[i].append((j,portion))
   for period,k in [('weekday',1),('weekend',2)]:
    if valid(rows[i][k]): t[period+'_meters']+=length; t[period+'_numerator']+=length*rows[i][k]
   if i in overlap_rows: t['overlap_candidate_rows'].add(i); t['overlap_candidate_network_meters']+=length
   if i in self_ids: t['self_retrace_rows'].add(i)
 print('Row/group coverage complete',flush=True)
 # Explicit network lying along actual shared polygon boundaries.
 shared=[]
 for i,j,border in boundaries:
  parts=[]; source_rows=[]
  for k in tree.query(border,predicate='intersects'):
   k=int(k); portion=lines[k].intersection(border)
   if portion.length>EPS: parts.append(portion); source_rows.append(k)
  if parts: shared.append({'group_a':geoids[i],'group_b':geoids[j],'shared_boundary_length_meters':border.length,'network_summed_meters':sum(x.length for x in parts),'network_union_meters':unary_union(parts).length,'rows':source_rows})
 # Within-group overlap of candidate pairs, separate from shared-boundary allocation.
 pair_group_records=[]
 for pair in overlaps:
  i,j=pair['row_a'],pair['row_b']; overlap=lines[i].intersection(lines[j])
  for k in ptree.query(overlap,predicate='intersects'):
   k=int(k); length=overlap.intersection(polygons[k]).length
   if length>EPS: pair_group_records.append({'geoid':geoids[k],'row_a':i,'row_b':j,'overlap_meters':length,'same_source_id':pair['same_source_id']})
 for t in totals:
  for key in ['source_ids','overlap_candidate_rows','self_retrace_rows']: t[key]=sorted(t[key])
  for period in ['weekday','weekend']: t[period+'_weighted_mean']=t[period+'_numerator']/t[period+'_meters'] if t[period+'_meters'] else None
 measured=sum(t['network_meters'] for t in totals)
 inside_union=sum(unary_union([portion for _,portion in entries]).length for entries in row_group_portions.values())
 coverage={
  'sum_group_network_meters':measured,'sum_row_lengths_inside_polygon_union_meters':inside_union,
  'cross_group_excess_meters':measured-inside_union,
  'groups_containing_positive_length_candidate_pair_overlap':len({r['geoid'] for r in pair_group_records}),
  'groups_with_shared_boundary_network':len({r[k] for r in shared for k in ['group_a','group_b']}),
  'overlap_candidate_row_coverage_meters':sum(t['overlap_candidate_network_meters'] for t in totals),
 }
 sources={'network':{'path':str(source),'sha256':sha(source)},'census_snapshot':{'path':str(census),'sha256':sha(census)},'audit_script':{'path':str(Path(__file__).resolve()),'sha256':sha(Path(__file__))}}
 if a.blockgroups: sources['original_blockgroups']={'path':str(a.blockgroups),'sha256':sha(a.blockgroups)}
 result={'schema_version':1,'baseline_sha':subprocess.check_output(['git','-C',str(a.repo),'rev-parse','HEAD'],text=True).strip(),'runtime':{'python':platform.python_version(),'shapely':shapely.__version__,'geos':shapely.geos_version_string},'sources':sources,'numerical_tolerance_meters':EPS,'scope':{'polygon_basis':label,'polygon_invalid_repaired_for_audit':invalid,'no_coordinate_snapping':True,'positive_length_overlap_does_not_establish_duplicate_facility':True},'counts':{'rows':len(rows),'unique_source_ids':len(ids),'multiple_row_source_ids':len(repeated),'exact_repeated_rows_beyond_first':sum(len(v)-1 for v in hashes.values()),'exact_or_reversed_coordinate_geometry_clusters':sum(len(v)>1 for v in geometry.values()),'positive_length_overlap_pairs':len(overlaps),'topologically_equal_pairs':exact_pairs,'same_source_id_positive_length_overlap_pairs':len(same_id_overlaps),'self_retracing_rows':len(self_rows),'polygon_overlap_pairs':len(polygon_pairs),'shared_boundary_network_pairs':len(shared),'polygons':len(polygons)},'lengths':{'summed_row_meters':total_length,'geometric_union_meters':union_length,'summed_minus_union_meters':total_length-union_length},'coverage':coverage,'repeated_ids':repeated,'self_retracing_rows':self_rows,'overlap_pairs':overlaps,'polygon_overlap_pairs':polygon_pairs,'shared_boundary_network':shared,'within_group_overlap_pairs':pair_group_records,'group_coverage':totals,'limitations':['Geometric overlap alone cannot distinguish duplicate observations from legitimate coincident facilities, directions or sides.','No near-overlap snapping or proximity deduplication performed.','No product aggregation rule, source data or displayed estimate changed.','Original source NYCWalks facility/direction semantics and unclipped source records not independently verified.']}
 if not a.blockgroups: result['limitations'].append('Boundary and affected-group counts use display geometry, not original aggregation polygons; they cannot certify the checked-in traffic aggregates.')
 (a.out/'audit.json').write_text(json.dumps(result,indent=2,sort_keys=True)+'\n')
 (a.out/'summary.json').write_text(json.dumps({k:result[k] for k in ['baseline_sha','runtime','sources','scope','counts','lengths','coverage','limitations']},indent=2,sort_keys=True)+'\n')
 print(json.dumps(result['counts'],sort_keys=True),flush=True); print(json.dumps(coverage,sort_keys=True),flush=True)
if __name__=='__main__':main()
