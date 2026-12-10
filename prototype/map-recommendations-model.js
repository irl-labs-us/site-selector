// Map projections of the existing worksheet comparison, not a second scoring model.
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.mapRecommendationsModel=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const fractions={top10:.1,top20:.2,top50:.5,all:1};
  function project(result,eligible,band='top10'){
    const ids=new Set(eligible.map(b=>b.id)), fraction=fractions[band]??.1;
    // Filter before taking the requested fraction, separately within each evidence group.
    // Keep the worksheet's full-universe percentiles and group order intact.
    const eligibleGroups=result.groups.map(group=>group.filter(r=>ids.has(r.candidate.id))).filter(group=>group.length);
    const groups=eligibleGroups
      .filter(group=>group.length&&group[0].assessed.length)
      .map(group=>({signature:group[0].signature,total:group.length,
        rows:group.slice(0,Math.max(1,Math.ceil(group.length*fraction)))}));
    // Keep the worksheet's no-evidence alternate path, explicitly as context.
    // These rows never become blue recommendations or mix with assessed groups.
    const contextGroups=eligibleGroups.filter(group=>!group[0].assessed.length)
      .map(group=>group.slice(0,Math.max(1,Math.ceil(group.length*fraction))));
    return {groups,contextGroups,rows:groups.flatMap(g=>g.rows),eligibleCount:eligible.length,
      unassessed:result.rows.filter(r=>ids.has(r.candidate.id)&&!r.assessed.length).length};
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
  function compare(blocks,personalRows,modelBlocks,{personal=true,model=true}={}){
    const yours=new Set(personalRows.map(r=>r.candidate.id)),generic=new Set(modelBlocks.map(b=>b.id)),seen=new Set();
    return blocks.flatMap(block=>{
      if(seen.has(block.id))return [];seen.add(block.id);
      const p=personal&&yours.has(block.id),m=model&&generic.has(block.id);
      return p||m?[{block,kind:p&&m?'both':p?'personal':'model'}]:[];
    });
  }
  return {project,explain,cafeStatus,compare};
});
