const {test}=require('node:test'),assert=require('node:assert/strict');
const M=require('../../prototype/cafe-setup-model.js');
const R=require('../../prototype/map-recommendations-model.js');
const profile=()=>{const p=M.blank();p.goals=['sales','profit'];p.order=['profit','sales','risk','customers','staffing','space'];p.hours=p.hours.map((r,i)=>i<5?[true,420,900]:[false,null,null]);return p;};
const candidates=[{id:'a',modelRank:9,weekday:200,weekend:20},{id:'b',modelRank:1,weekday:100,weekend:50},{id:'c',modelRank:2,weekday:null,weekend:10}];
test('worksheet recommendations follow assessed goals rather than café-model rank',()=>{
 const p=profile(),result=M.rankOpportunities(p,candidates),out=R.project(result,candidates,'top10');
 assert.deepEqual(out.rows.map(r=>r.candidate.id),['a']);assert.equal(out.unassessed,1);
 assert.equal(out.rows[0].states.profit,'not assessed');
});
test('filters are applied before selecting a share, and never manufacture evidence',()=>{
 const result=M.rankOpportunities(profile(),candidates);
 assert.deepEqual(R.project(result,[{id:'b'},{id:'c'}],'top10').rows.map(r=>r.candidate.id),['b']);
 assert.equal(R.project(result,[{id:'c'}],'all').rows.length,0);
 assert.equal(R.project(result,[],'all').rows.length,0);
});
test('different evidence groups retain separate recommendations, not a global rank',()=>{
 const row=(id,sig,n)=>({candidate:{id},assessed:['sales'],signature:sig,score:n});
 const result={groups:[[row('a','sales',90),row('b','sales',80)],[row('c','sales+profit',20)]],rows:[]};
 const out=R.project(result,candidates,'top10');assert.equal(out.groups.length,2);
 assert.deepEqual(out.rows.map(r=>r.candidate.id),['a','c']);
});
test('explanation shows actual assessed shares and preserves missing selected goals',()=>{
 const p=profile(),result=M.rankOpportunities(p,candidates),row=result.rows[0],before=JSON.stringify(row);
 const x=R.explain(row,p,M.goals);assert.equal(x.drivers[0].goal,'sales');assert.equal(x.drivers[0].share,1);
 assert.equal(x.unknown[0].goal,'profit');assert.equal(JSON.stringify(row),before);
});
test('catalogue absence and unclear records never become verified café absence',()=>{
 assert.match(R.cafeStatus({cafe:{status:'none',cafes:[]}}).detail,/does not confirm/);
 assert.equal(R.cafeStatus({cafe:{status:'unclear',cafes:[{name:'Corner Coffee'}]}}).label,'Café status unclear');
 assert.equal(R.cafeStatus({cafe:{status:'listed',cafes:[{name:'Coffee',kind:'assigned'},{name:'Coffee',kind:'assigned'},{name:'Corner',kind:'ambiguous'},{name:'Chain',kind:'assigned',class:'chain'}]}}).detail,'Coffee');
});
test('shared café confirmation reaches recommendation status without becoming absence or verified operation',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),ctx=vm.createContext({window:{cafeConfirmations:{hasBlock:()=>true}}});
 for(const name of ['cafe-blocks','cafe-model'])vm.runInContext(fs.readFileSync('prototype/'+name+'.js','utf8'),ctx);
 const block=vm.runInContext('cafeModel.block(cafeBlocks.rows[0][cafeModel.field.stretch_id])',ctx);
 assert.equal(block.cafe.status,'confirmed');
 const before=JSON.stringify(block),status=R.cafeStatus(block);
 assert.equal(status.label,'User-confirmed café');assert.match(status.detail,/app user/);assert.match(status.detail,/Check current opening status/);
 assert(!status.label.includes('No café'));assert.equal(JSON.stringify(block),before);
});
test('empty worksheet goals produce no invented recommendations',()=>{
 const p=M.blank(),out=R.project(M.rankOpportunities(p,candidates),candidates,'all');
 assert.equal(out.rows.length,0);assert.equal(out.unassessed,3);
 assert.deepEqual(out.contextGroups[0].map(r=>r.candidate.id),['b','c','a']);
});
test('goal-based map and worksheet share assessed membership while no-evidence rows remain separate context',()=>{
 const result=M.rankOpportunities(profile(),candidates),p=R.project(result,candidates,'top10');
 const worksheetGroups=[...p.groups.map(g=>g.rows),...p.contextGroups];
 assert.deepEqual(worksheetGroups.filter(g=>g[0].assessed.length).flat().map(r=>r.candidate.id),p.rows.map(r=>r.candidate.id));
 assert.deepEqual(p.contextGroups.flat().map(r=>r.candidate.id),['c']);
 assert(!p.rows.some(r=>r.candidate.id==='c'));
});
test('native app includes recommendation assets once and host scripts compile without response rewriting',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),html=fs.readFileSync('prototype/index.html','utf8');
 for(const name of ['map-recommendations-model.js','map-recommendations.js','map-recommendations.css'])assert.equal(html.split(name).length-1,1);
 assert(html.indexOf('src="cafe-opportunities.js"')<html.indexOf('src="map-recommendations.js"'));
 for(const file of ['cafe-setup.js','cafe-opportunities.js','map-experience.js','map-recommendations.js'])new vm.Script(fs.readFileSync('prototype/'+file,'utf8'));
 const preview=fs.readFileSync('preview/recommendations-review.mjs','utf8');
 assert(!preview.includes("if(path==='/cafe-setup.js')"));
 assert(!preview.includes("if(path==='/map-experience.js')"));
});
test('review loads the configured basemap before the provider adapter',async()=>{
 const {preparePreviewHTML}=await import('../../preview/recommendations-review.mjs');
 const fs=require('node:fs'),html=fs.readFileSync('prototype/index.html','utf8');
 const prior=process.env.MAPBOX_PUBLIC_TOKEN;
 try{
  process.env.MAPBOX_PUBLIC_TOKEN='pk.synthetic-test';
  const out=preparePreviewHTML(html);
  assert(out.indexOf('mapbox-gl.js')<out.indexOf('src="/mapbox-map-adapter.js"'));
  assert(out.indexOf('window.siteMapboxToken=')<out.indexOf('src="/mapbox-map-adapter.js"'));
  assert.equal((out.match(/src="\/?mapbox-map-adapter.js"/g)||[]).length,1);
 }finally{if(prior===undefined)delete process.env.MAPBOX_PUBLIC_TOKEN;else process.env.MAPBOX_PUBLIC_TOKEN=prior;}
});
