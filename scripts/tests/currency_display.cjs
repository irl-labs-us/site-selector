const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('actual monetary display functions agree on whole dollars and preserve material cents and signs',()=>{
 const cases=[[4000,'$4,000'],[4000.25,'$4,000.25'],[0,'$0'],[-50.5,'-$50.50']];
 for(const [path,name] of [['prototype/index.html','money'],['prototype/cafe-setup.js','currency'],['prototype/cafe-opportunities.js','cash']]){
  const source=fs.readFileSync(path,'utf8'),line=source.split('\n').find(s=>s.trimStart().startsWith('const '+name+'=n=>'));
  assert(line,path);const render=vm.runInNewContext(line+';'+name);
  for(const [amount,expected] of cases)assert.equal(render(amount),expected,path+' '+amount);
 }
});
test('comparison separates numeric traffic from accessible provenance without inventing a missing match',()=>{
 const html=fs.readFileSync('prototype/index.html','utf8'),money=html.split('\n').find(s=>s.startsWith('const money=n=>')),source=/function pairResults\(\)\{[\s\S]*?\n\}/.exec(html)[0];
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function render(match){return vm.runInNewContext(money+'\n'+source+';pairResults()',{s:{morning:{day:'weekday',percent:''},worksheet:{days:'20',margin:'3'}},defaultMorning:{},$:()=>({validity:{valid:true}}),pairIds:['a','b'],all:()=>[{id:'a',name:'Synthetic "A"',monthly:4000.25},{id:'b',name:'Synthetic B',monthly:4000}],rentScenarios:new Map(),base:l=>l.monthly,morningEvidence:()=>({samples:[],minutes:0,crossings:0,projected:null}),ordersTarget:()=>100,frontagePin:()=>({coords:[-73.98,40.67],label:'Synthetic entrance'}),nearestModel:()=>match,comparisonSource:'model',esc});}
 const known=render({weekday:120,id:'synthetic-segment',distance:10});assert(known.includes('<strong>120</strong> pedestrians/hour'));assert(known.includes('aria-label="Source for Synthetic &quot;A&quot; morning traffic"'));assert(known.includes('Not an entrance count.'));assert(known.includes('$4,000.25'));
 const unknown=render(null);assert(unknown.includes('No modeled match. Set or check the entrance pin.'));assert(!unknown.includes('<strong>0</strong> pedestrians/hour'));
});
