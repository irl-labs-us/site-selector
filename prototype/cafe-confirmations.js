// Shared, source-linked observations. Never silently treat a failed lookup as no cafés.
window.cafeConfirmations=(()=>{
 const model=cafeConfirmationModel,root=document.documentElement.dataset,scope=root.scope||'';
 const personal=!!scope&&root.owner!=='guest',records=new Map(),blocks=new Set(),messages=new Map(),pending=new Set(),controllers=new Set();
 let ready=false,stale=false,ended=false,loadGeneration=0;
 const pair=(id,c)=>JSON.stringify([id,model.key(c)]);
 async function request(method,payload){
  if(ended)throw Error('Session ended. Reload to sign in.');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);controllers.add(controller);
  try{const response=await fetch('/api/cafe-confirmations',{method,cache:'no-store',signal:controller.signal,headers:{'X-Preview-Scope':scope,'Content-Type':'application/json'},...(payload?{body:JSON.stringify(payload)}:{})});
   if(!response.ok)throw Error(response.status===401?'Your session changed. Reload and sign in.':response.status===409?'No confirmation from your profile to undo.':response.status===403?'Sign in with your own profile to confirm.':'Shared confirmations unavailable. Try again.');
   return method==='GET'?await response.json():null;
  }finally{clearTimeout(timer);controllers.delete(controller);}
 }
 async function load(){
  const generation=++loadGeneration;let rows;
  try{rows=await request('GET');}catch(error){if(!ended&&generation===loadGeneration)stale=true;throw error;}
  if(ended||generation!==loadGeneration)return;
  if(!Array.isArray(rows))throw Error('Shared confirmations unavailable. Try again.');
  const next=new Map();for(const row of rows){if(typeof row.block_id!=='string'||typeof row.cafe_key!=='string'||!Number.isFinite(Date.parse(row.confirmed_at)))continue;next.set(JSON.stringify([row.block_id,row.cafe_key]),row);}
  records.clear();blocks.clear();for(const [k,v] of next){records.set(k,v);blocks.add(v.block_id);}ready=true;stale=false;
  for(const [k,text] of messages)if(text.startsWith('Saved, but status'))messages.set(k,'Shared status refreshed.');
 }
 function refresh(){if(ended)return;window.areaExplorer?.captureViewport();window.areaExplorer?.refresh();}
 function controls(b,c){
  if(!model.eligible(b.cafe.catalogueStatus||b.cafe.status,c))return '';
  const k=pair(b.id,c),saved=records.get(k),disabled=pending.has(k),attrs=' data-cafe-block="'+esc(b.id)+'" data-cafe-key="'+esc(model.key(c))+'"';
  return '<div class="cafe-confirmation">'+(saved?'<small>User-confirmed café on this block · '+esc(new Date(saved.confirmed_at).toLocaleDateString('en-US',{timeZone:'America/New_York'}))+'</small>':'')+
   (personal?'<button type="button" data-cafe-confirm'+attrs+(disabled?' disabled':'')+'>'+(disabled?'Saving…':saved?'Confirm this café too':'Confirm café on this block')+'</button>'+(saved?'<button type="button" data-cafe-undo'+attrs+(disabled?' disabled':'')+'>Undo my confirmation</button>':''):'<small>'+(scope?'<a href="/profile">Sign in with your own profile</a> to confirm.':'Use the signed-in preview to share a confirmation.')+'</small>')+
   (!ready||stale?'<button type="button" data-cafe-reload>Retry shared status</button>':'')+'<small role="status">'+esc(messages.get(k)||(!ready?'Shared confirmation status unavailable.':''))+'</small></div>';
 }
 async function act(button,undo){
  const id=button.dataset.cafeBlock,key=button.dataset.cafeKey,b=cafeModel.block(id),c=b?.cafe.cafes.find(c=>model.key(c)===key);
  if(!b||!c||!model.eligible(b.cafe.catalogueStatus||b.cafe.status,c)||!personal||ended)return;
  const k=pair(id,c);if(pending.has(k))return;
  if(!confirm(undo?'Remove your confirmation for '+c.name+'? Other people’s confirmations will remain.':'Confirm '+c.name+' is a café on '+b.name+' ('+b.bounds.join(' to ')+')? Your dated observation will be shared with all users.'))return;
  pending.add(k);messages.set(k,'Saving…');refresh();let saved=false;
  try{await request(undo?'DELETE':'PUT',{block_id:id,cafe_key:key});saved=true;await load();messages.set(k,undo?'Your confirmation removed. Other confirmations remain.':'Confirmed and shared with all users.');}
  catch(error){messages.set(k,saved?'Saved, but status could not refresh. Retry shared status.':error.message);}
  finally{pending.delete(k);if(!ended){refresh();const status=document.getElementById('status');if(status)status.textContent=messages.get(k);}}
 }
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-cafe-confirm')||b.hasAttribute('data-cafe-undo')){act(b,b.hasAttribute('data-cafe-undo'));}else if(b.hasAttribute('data-cafe-reload'))load().then(refresh).catch(()=>{const n=document.getElementById('status');if(n)n.textContent='Shared café status unavailable. Try again.';});});
 const previous=window.endCafeSetupSession;window.endCafeSetupSession=()=>{ended=true;for(const c of controllers)c.abort();records.clear();blocks.clear();messages.clear();previous?.();};
 load().then(refresh).catch(()=>{});
 return {controls,hasBlock:id=>blocks.has(id)};
})();
