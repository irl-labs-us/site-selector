const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(){
 let inputs=[],details=[],listeners=[];const status={textContent:''};let previousEnds=0;
 const elements={fields:{querySelectorAll:selector=>selector==='details'?details:inputs},dlg:{open:true,addEventListener:(event,handler)=>{assert.equal(event,'close');listeners.push(handler);}}};
 const window={endCafeSetupSession:()=>{++previousEnds;}};
 const context=vm.createContext({window,document:{getElementById:()=>status},$:id=>elements[id]});
 vm.runInContext(fs.readFileSync('prototype/journeys.js','utf8')+';this.drafts=workspaceDialogDrafts;',context);
 return {window,status,drafts:context.drafts,fields(values){inputs=values.map(x=>({type:'text',value:'',checked:false,...x}));details=[{open:false}];elements.dlg.open=true;return {inputs,details};},queuedClose(){for(const listener of listeners)listener();},close(){elements.dlg.open=false;for(const listener of listeners)listener();},previousEnds:()=>previousEnds};
}
test('closing and reopening a dialog preserves text, unchecked choice, disclosure and optional photo draft',()=>{
 const f=fixture(),first=f.fields([{id:'description',value:'Synthetic walking lead'},{id:'choice',type:'checkbox',checked:false}]);
 first.details[0].open=true;f.drafts.begin('capture:new',{extra:()=>({photo:'synthetic-image'})});f.close();
 const next=f.fields([{id:'description'},{id:'choice',type:'checkbox',checked:true}]);let extra;
 f.drafts.begin('capture:new',{restoreExtra:value=>extra=value});
 assert.equal(next.inputs[0].value,'Synthetic walking lead');assert.equal(next.inputs[1].checked,false);assert.equal(next.details[0].open,true);assert.equal(extra.photo,'synthetic-image');
});
test('successful save clears only that dialog draft and does not reuse another lead draft',()=>{
 const f=fixture();f.fields([{id:'description',value:'First'}]);f.drafts.begin('capture:one');f.close();
 const other=f.fields([{id:'description',value:'Second'}]);const saved=f.drafts.begin('capture:two');assert.equal(other.inputs[0].value,'Second');saved.saved();f.close();
 const blank=f.fields([{id:'description'}]);f.drafts.begin('capture:two');assert.equal(blank.inputs[0].value,'');f.close();
 const first=f.fields([{id:'description'}]);f.drafts.begin('capture:one');assert.equal(first.inputs[0].value,'First');
});
test('session end clears saved and still-open drafts, including a later queued close event',()=>{
 const f=fixture();f.fields([{id:'description',value:'Private synthetic draft'}]);f.drafts.begin('capture:new');f.close();
 f.fields([{id:'description'}]);f.drafts.begin('capture:new');f.window.endCafeSetupSession();f.close();
 const next=f.fields([{id:'description'}]);f.drafts.begin('capture:new');assert.equal(next.inputs[0].value,'');assert.equal(f.previousEnds(),1);
});

test('a queued close cannot capture replacement fields as the earlier dialog draft',()=>{
 const f=fixture();f.fields([{id:'description',value:'First form'}]);f.drafts.begin('first');
 f.fields([{id:'description',value:'Replacement form'}]);f.drafts.begin('second');f.queuedClose();f.close();
 const first=f.fields([{id:'description'}]);f.drafts.begin('first');assert.equal(first.inputs[0].value,'First form');f.close();
 const second=f.fields([{id:'description'}]);f.drafts.begin('second');assert.equal(second.inputs[0].value,'Replacement form');
});
