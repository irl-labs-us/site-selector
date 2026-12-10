// SS-BK-17: Blocks ranked by the café model (cafe-blocks.js) instead of the 60/20/20 area composite.
// The score says how much a block face resembles blocks with an independent café; it is not a forecast
// of how a new café would do. Sliders nudge the model's logit by each input group's share of the
// Phase 13 regression; at 1× everywhere the order is exactly the model's exported rank.
const cafeModel=(()=>{
  const meta=cafeBlocks.meta, field=Object.fromEntries(meta.row_fields.map((name,i)=>[name,i]));
  const input=Object.fromEntries(meta.inputs.map((name,i)=>[name,i]));
  const groups=meta.groups;
  const groupLabels={restaurants_bakeries:'Restaurants and bakeries nearby',income:'Household income',
    foot_traffic:'Foot traffic',density_access:'Households, jobs and subway access',retail:'Nearby retail'};
  const statusLabels={confirmed:'User-confirmed café',cafe:'Café here',listed:'Café listed',unclear:'Unclear',none:'No listed café',no_cafe:'No listed café'};
  const chips=[['all','All'],['none','No listed café'],['unclear','Unclear'],['listed','Café listed']];
  const effectiveStatus=(id,status)=>typeof window!=='undefined'&&window.cafeConfirmations?.hasBlock(id)?'confirmed':status;
  const chipStatuses={all:null,none:['none','no_cafe'],unclear:['unclear'],listed:['listed','cafe','confirmed']};
  const steps=[0,.25,.5,.75,1,1.25,1.5,1.75,2];
  const defaults=()=>Object.fromEntries(groups.map(g=>[g,1]));
  const links=typeof cafeBlockLinks==='undefined'?{}:cafeBlockLinks.links;
  const rows=cafeBlocks.rows, byId=new Map(rows.map((r,i)=>[r[field.stretch_id],i]));
  const logit=p=>Math.log(p/(1-p));
  const baseLogit=rows.map(r=>logit(r[field.score]));
  const metres=(a,b)=>Math.hypot((a[0]-b[0])*84500,(a[1]-b[1])*111100);
  let cachedKey=null,cachedOrder=null,mids=null;

  function cleanWeights(w){
    const out=defaults();
    for(const g of groups)if(steps.includes(Number(w?.[g])))out[g]=Number(w[g]);
    return out;
  }
  function adjusted(w){return groups.some(g=>cleanWeights(w)[g]!==1)}
  // Adjusted rank of every block. Ties (and the 1× case) follow the exported rank, which breaks
  // exact score ties by stretch ID; re-sorting rounded scores would reorder tied blocks.
  function order(weights){
    const w=cleanWeights(weights),key=JSON.stringify(w);
    if(key===cachedKey)return cachedOrder;
    const value=rows.map((r,i)=>{
      const c=r[field.group_contributions];
      return baseLogit[i]+groups.reduce((sum,g,j)=>sum+(w[g]-1)*c[j],0);
    });
    const moved=adjusted(w);
    const idx=rows.map((_,i)=>i).sort(moved?(a,b)=>value[b]-value[a]||rows[a][field.rank]-rows[b][field.rank]:(a,b)=>rows[a][field.rank]-rows[b][field.rank]);
    const rank=new Array(rows.length),score=new Array(rows.length);
    idx.forEach((i,k)=>{rank[i]=k+1;score[i]=1/(1+Math.exp(-value[i]));});
    cachedKey=key;cachedOrder={rank,score};
    return cachedOrder;
  }
  function band(rank){return rank<=meta.k10?1:rank<=meta.k20?2:0}
  function midpoint(line){
    if(line.length<2)return line[0];
    const seg=[];let total=0;
    for(let i=0;i+1<line.length;i++){const d=metres(line[i],line[i+1]);seg.push(d);total+=d;}
    let half=total/2;
    for(let i=0;i<seg.length;i++){
      if(half<=seg[i]){const t=seg[i]?half/seg[i]:0;return [line[i][0]+t*(line[i+1][0]-line[i][0]),line[i][1]+t*(line[i+1][1]-line[i][1])];}
      half-=seg[i];
    }
    return line[line.length-1];
  }
  mids=rows.map(r=>midpoint(r[field.line]));
  const crossLabel=list=>list.length?list.join(' / '):'end of street';
  function linked(id){
    const link=links[id];
    if(!link||typeof lookupBrooklynBlock!=='function')return null;
    const mit=lookupBrooklynBlock(link[0],{});
    return mit?{mit,metres:link[1],rule:link[2]}:null;
  }
  // A block object in the shape the existing Blocks code expects (id, name, bounds, pin, geoid,
  // values, score), with the café model's fields under `cafe`. MIT-keyed actions use cafe.link.
  function block(id,weights,day='weekday'){
    const i=byId.get(id);
    if(i===undefined)return null;
    const r=rows[i],o=order(weights),link=linked(id),x=r[field.inputs];
    const traffic=x[input[day==='weekend'?'weekendTrafficContext':'weekdayTrafficContext']];
    const income=x[input.incomeMedianD5];
    const pin=mids[i];
    return {id,name:r[field.street],bounds:[crossLabel(r[field.from]),crossLabel(r[field.to])],pin,
      geoid:link?.mit.signals.geoid??null,signals:link?.mit.signals??{geoid:null},am:link?.mit.am??x[input.weekdayTrafficContext],
      weekend:link?.mit.weekend??x[input.weekendTrafficContext],
      score:100*o.score[i],values:{traffic,wealth:income},imputed:[...(traffic==null?['traffic']:[]),...(income==null?['wealth']:[])],
      percentiles:{},
      cafe:{rank:o.rank[i],modelRank:r[field.rank],band:band(o.rank[i]),modelBand:r[field.band],modelScore:r[field.score],
        status:effectiveStatus(id,r[field.status]),catalogueStatus:r[field.status],cafes:r[field.cafes].map(c=>Object.fromEntries(meta.cafe_fields.map((f,k)=>[f,c[k]]))),
        cd:r[field.cd],lengthM:x[input.length_m],line:r[field.line],inputs:x,inputPercentiles:r[field.percentiles],
        contributions:r[field.group_contributions],link}};
  }
  // Ranked blocks within an area, in the result shape of rankRadiusBlocks. Each block face is its
  // own recommendation. `status` is one of the chip keys.
  function search({center=null,miles=.5,day='weekday',weights=defaults(),status='all'}={}){
    const o=order(weights),allowed=chipStatuses[status]||null;
    const inArea=[];
    rows.forEach((r,i)=>{
      if(allowed&&!allowed.includes(effectiveStatus(r[field.stretch_id],r[field.status])))return;
      inArea.push(i);
    });
    const limit=miles*1609.344;
    const picked=center?inArea.filter(i=>metres(mids[i],center)<=limit):inArea;
    picked.sort((a,b)=>o.rank[a]-o.rank[b]);
    const blocks=picked.map(i=>{const b=block(rows[i][field.stretch_id],weights,day);if(center)b.distanceMiles=metres(b.pin,center)/1609.344;return b;});
    return {blocks,recommendations:blocks,count:blocks.length,cafe:true,adjusted:adjusted(weights),status,
      stats:{},covered:center?coverage(center,miles):true};
  }
  // Whether any ranked commercial block face lies in the area, regardless of the chip.
  function coverage(center,miles){
    const limit=miles*1609.344;
    return mids.some(m=>metres(m,center)<=limit);
  }
  // Notice text for a changed order: name the groups that moved, never claim the model agrees.
  function adjustedSummary(weights){
    const w=cleanWeights(weights),moved=groups.filter(g=>w[g]!==1);
    if(!moved.length)return '';
    return moved.map(g=>groupLabels[g]+(w[g]>1?' counts for more':w[g]===0?' is ignored':' counts for less')).join('; ')+
      ' than in the café model, so this order is yours, not the model’s.';
  }
  // Saved search settings from before SS-BK-17 carried 60/20/20 area weights. They are reset; the
  // caller shows a one-time notice when those weights had been customised.
  function restored(saved={}){
    const current=saved.cafeWeights&&saved.compositeProfileVersion===compositeProfileVersion;
    const legacy=saved.weights&&typeof defaultCompositeWeights!=='undefined'&&
      Object.keys(defaultCompositeWeights).some(k=>Math.abs((saved.weights[k]||0)-defaultCompositeWeights[k])>1e-6);
    return {cafeWeights:current?cleanWeights(saved.cafeWeights):defaults(),
      cafeResetNotice:!current&&!(saved.compositeProfileVersion>=compositeProfileVersion)&&!!legacy};
  }
  // MIT stretch -> café block face: the highest-ranked block linked to it, else the nearest block face
  // whose midpoint is within 300 m of the stretch midpoint. Used where older views hand Blocks an MIT ID.
  let reverse=null;
  function fromMit(id){
    if(byId.has(id))return id;
    if(!reverse){
      reverse=new Map();
      for(const [cafeId,[mit]] of Object.entries(links)){
        const best=reverse.get(mit);
        if(!best||rows[byId.get(cafeId)][field.rank]<rows[byId.get(best)][field.rank])reverse.set(mit,cafeId);
      }
    }
    if(reverse.has(id))return reverse.get(id);
    const mit=typeof lookupBrooklynBlock==='function'?lookupBrooklynBlock(id,{}):null;
    return mit?.pin?nearest(mit.pin,300):null;
  }
  function nearest(pin,limit=300){
    let best=null,d=limit;
    mids.forEach((m,i)=>{const x=metres(m,pin);if(x<=d){d=x;best=rows[i][field.stretch_id];}});
    return best;
  }
  return {meta,field,input,fromMit,nearest,groups,groupLabels,statusLabels,chips,steps,defaults,cleanWeights,adjusted,order,band,
    block,search,coverage,midpoint:i=>mids[i],adjustedSummary,restored,isId:id=>byId.has(id),count:rows.length};
})();
