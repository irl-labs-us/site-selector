const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function app({leads=[]}={}){
 const nodes=new Map(),listeners=[],submit={textContent:'Save'},storage=new Map();let fieldNodes=[];
 const node=(id,value='')=>({id,value,type:'text',checked:false,hidden:false,textContent:'',get valueAsNumber(){return this.value===''?NaN:Number(this.value)},removeAttribute(name){delete this[name];},click(){}});
 const get=id=>{if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id);};
 const fields={set innerHTML(html){fieldNodes=[];for(const match of html.matchAll(/<(input|textarea|select|details)[^>]*id="([^"]+)"[^>]*>/g)){const el=node(match[2],/value="([^"]*)"/.exec(match[0])?.[1]||'');el.type=/type="([^"]*)"/.exec(match[0])?.[1]||match[1];if(el.type==='select')el.value='monthly';nodes.set(el.id,el);fieldNodes.push(el);}},querySelectorAll:selector=>fieldNodes.filter(n=>selector==='details'?n.type==='details':['text','number','tel','checkbox','select','textarea'].includes(n.type))};nodes.set('fields',fields);
 const dlg={open:false,showModal(){this.open=true;},close(){this.open=false;for(const item of [...listeners])item.fn();for(let i=listeners.length-1;i>=0;i--)if(listeners[i].once)listeners.splice(i,1);},addEventListener:(event,fn,options)=>listeners.push({fn,once:options?.once})};nodes.set('dlg',dlg);nodes.set('form',{querySelector:()=>submit});
 const context=vm.createContext({window:{},document:{getElementById:get},$:get,s:{leads},key:'synthetic',navigator:{},esc:s=>String(s??''),rentOptions:()=>'',rentQuote:()=>({monthly:null,text:'Unknown rent'}),crypto:{randomUUID:()=>String(storage.size)},localStorage:{setItem:(k,v)=>storage.set(k,v)},deviceWorkspace:x=>x,render(){}});
 vm.runInContext(fs.readFileSync('prototype/journeys.js','utf8')+'\n'+fs.readFileSync('prototype/lead-capture.js','utf8')+';afterStorefrontLeadSaved=()=>{};',context);
 return {get,dlg,open:args=>{context.args=args;vm.runInContext('openStorefrontLead(args)',context)},save:()=>get('form').onsubmit({preventDefault(){}}),leads:()=>context.s.leads};
}
test('real capture controller isolates canceled drafts by incoming block context and saves the matching corridor',()=>{
 const a=app();a.open({area:'Area A',corridor:'Block A'});a.get('lead-description').value='Synthetic lead for A';a.dlg.close();
 a.open({area:'Area B',corridor:'Block B'});assert.equal(a.get('lead-description').value,'');assert.equal(a.get('lead-area').value,'Area B');a.get('lead-description').value='Synthetic lead for B';a.save();
 assert.equal(a.leads()[0].capture.corridor,'Block B');assert.equal(a.leads()[0].capture.description,'Synthetic lead for B');
 a.open({area:'Area A',corridor:'Block A'});assert.equal(a.get('lead-description').value,'Synthetic lead for A');a.save();
 assert.equal(a.leads()[1].capture.corridor,'Block A');assert.equal(a.leads()[1].capture.description,'Synthetic lead for A');
 a.open({area:'Area A',corridor:'Block A'});assert.equal(a.get('lead-description').value,'');
});
test('coordinate dialogs key duplicate display names by actual lead identity',()=>{
 const html=fs.readFileSync('prototype/index.html','utf8'),keys=[];
 const source=html.slice(html.indexOf('function setFrontagePin('),html.indexOf('const mapImages='));
 const context=vm.createContext({all:()=>[{id:'one',name:'Same storefront name'},{id:'two',name:'Same storefront name'}],frontagePin:()=>({coords:null}),dialog:(title,fields,save,key)=>keys.push(key)});
 vm.runInContext(source+";setFrontagePin('one');setFrontagePin('two');",context);
 assert.deepEqual(keys,['pin:one','pin:two']);
});

test('removing an existing photo remains visually removed after closing and reopening, then saves consistently',()=>{
 const prior={id:'existing',kind:'Storefronts',name:'Synthetic existing lead',area:'Brooklyn',sf:null,askValue:null,askUnit:'monthly',monthly:null,capture:{description:'Existing synthetic lead',address:'',phone:'',signText:'',addressConfirmed:false,pin:null,corridor:'Block A',photo:'data:image/jpeg;base64,QUJD'}};
 const a=app({leads:[prior]});a.open({leadId:'existing'});assert.equal(a.get('lead-preview').hidden,false);
 a.get('lead-remove').onclick();a.dlg.close();a.open({leadId:'existing'});
 assert.equal(a.get('lead-preview').hidden,true);assert.equal(a.get('lead-preview').src,undefined);assert.equal(a.get('lead-remove').hidden,true);
 a.save();assert.equal(a.leads()[0].capture.photo,'');
});
