// Map projections of the existing worksheet comparison, not a second scoring model.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.mapRecommendationsModel=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  // The model's filtered top band is the candidate pool. Priorities only
  // reorder that pool; missing evidence never silently removes a candidate.
  function shortlist(result,blocks){
    const ids=new Set(blocks.map(b=>b.id)),order=new Map(blocks.map((b,i)=>[b.id,i]));
    const groups=result.groups.map(g=>g.filter(r=>ids.has(r.candidate.id)).sort((a,b)=>
      (b.score??0)-(a.score??0)||order.get(a.candidate.id)-order.get(b.candidate.id)))
      .filter(g=>g.length);
    return {groups:groups.filter(g=>g[0].assessed.length).map(g=>({signature:g[0].signature,total:g.length,rows:g})),
      contextGroups:groups.filter(g=>!g[0].assessed.length),rows:groups.flat(),eligibleCount:blocks.length,
      unassessed:groups.flat().filter(r=>!r.assessed.length).length};
  }
  function explain(row,profile,labels){
    const ordered=profile.order.filter(g=>profile.goals.includes(g));
    const drivers=row.assessed.map(goal=>({goal,label:labels[goal][0],
      share:row.shares[goal],value:row.raw[goal]??null,contribution:row.shares[goal]*row.components[goal]}))
      .sort((a,b)=>b.contribution-a.contribution||ordered.indexOf(a.goal)-ordered.indexOf(b.goal));
    const unknown=ordered.filter(g=>row.states[g]!=='assessed').map(g=>({goal:g,label:labels[g][0],state:row.states[g]}));
    return {drivers,unknown,partial:row.partial,hasEvidence:row.assessed.length>0};
  }
  function cafeStatus(block){
    const c=block.cafe, names=[...new Set(c.cafes.filter(p=>p.kind==='assigned'&&p.class!=='chain').map(p=>p.name))];
    if(c.status==='confirmed')return {label:'User-confirmed café',detail:'An app user confirmed a café on this block. Check current opening status before visiting.'};
    if(c.status==='cafe')return {label:'Independent café recorded',detail:names.join(', ')||'Recorded during model labelling. Check whether it is open today.'};
    if(c.status==='listed')return {label:'Café listed',detail:names.join(', ')||'A source lists a café.'};
    if(c.status==='unclear')return {label:'Café status unclear',detail:names.join(', ')||'Records need checking.'};
    return {label:c.status==='no_cafe'?'No café found in model labelling':'No café listed',detail:'This does not confirm that no café operates here.'};
  }
  return {shortlist,explain,cafeStatus};
});
