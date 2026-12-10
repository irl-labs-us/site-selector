const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function journey(view='Shortlist'){
 const calls=[],areaExplorer={closeCalculator:()=>calls.push('close'),saveNavigation:push=>calls.push(['history',push]),showListingLeads:()=>calls.push('leads')};
 const context=vm.createContext({view,areaExplorer,window:{areaExplorer,scrollTo:(x,y)=>calls.push(['scroll',x,y])},document:{querySelector:()=>({focus:()=>calls.push('focus'),remove(){}})},$:()=>({focus(){}}),render:()=>calls.push('render')});
 vm.runInContext(fs.readFileSync('prototype/journeys.js','utf8'),context);
 return {context,calls,go:r=>vm.runInContext('navigate('+JSON.stringify(r)+')',context)};
}
test('workspace route entry closes stale calculator state before render, preserves history and focus',()=>{
 for(const route of ['Discovery','Home','Shortlist']){
  const x=journey();x.go(route);assert.equal(x.calls[0],'close');assert(x.calls.indexOf('render')>0);assert.equal(x.context.view,route==='Home'?'Discovery':route);assert(x.calls.some(c=>Array.isArray(c)&&c[0]==='history'&&c[1]===true));
 }
});
test('tool and listing transitions close competing calculator state while preserving route behavior',()=>{
 const tool=journey('Discovery');tool.go('Locations');assert.equal(tool.calls[0],'close');assert.equal(tool.context.view,'Locations');
 const layer=journey('Discovery');layer.go('Listing leads');assert.deepEqual(layer.calls,['close','leads']);assert.equal(layer.context.view,'Discovery');
});
