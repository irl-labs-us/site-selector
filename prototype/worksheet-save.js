(() => {
  const root=document.documentElement.dataset;
  const hosted=Boolean(root.scope);
  const profileEnabled=root.profileFigures==='enabled';
  const personal=profileEnabled && hosted && root.owner!=='guest';
  const scope=root.scope || 'offline';
  const draftKey='site-selector-rent-session-v1';
  const activeKey='site-selector-active-preview-session';
  const form=$('worksheet');
  const inputs=Array.from(form.elements);
  const controls=document.createElement('section');
  controls.innerHTML='<p>Figures stay in this tab for this session. '+(personal?'Save to your profile to use them next time.':'')+'</p>'+
    '<div class="workspace-actions">'+(personal?'<button type="button" id="save-figures">Save to my profile</button><button type="button" id="load-figures">Open saved figures</button><button type="button" id="delete-figures">Delete saved figures</button>':
    hosted && profileEnabled?'<a href="/account" id="profile-signin">Sign in to save to a profile</a>':'')+'</div><p id="worksheet-status" role="status"></p>';
  $('rent-help').textContent='Enter your own figures or try a scenario.';
  window.positionWorksheetControls=()=>{
    const slot=isScoutView()?$('starting-save'):$('rent-panel');
    if(controls.parentElement!==slot)slot.append(controls);
    if(personal)$('save-figures').hidden=!isScoutView();
  };
  window.positionWorksheetControls();
  const message=text=>{$('worksheet-status').textContent=text;};
  let lastSnapshot='',revision=0,busy=false,restoring=false,ended=false;
  const snapshot=()=>({worksheet:{...s.worksheet},scenario:rentScenario.values(),sites:rentScenario.siteDrafts(),activeSite:rentScenario.activeSite(),projection:rentScenario.projectionState()});
  function remember(){
    if(restoring || ended)return;
    const value=snapshot(),serialized=JSON.stringify(value);
    if(serialized===lastSnapshot)return;
    lastSnapshot=serialized;
    revision++;
    try{sessionStorage.setItem(draftKey,JSON.stringify({scope,...value}));}catch{}
  }
  function restore(worksheet,scenario,keepCandidate=false,sites={},activeSite='',projection={}){
    restoring=true;
    try{
      s.worksheet=worksheet || {};
      if(keepCandidate)rentScenario.restoreSaved(scenario || {});
      else rentScenario.restore(scenario || {},sites,activeSite,projection);
      sync();
    }finally{restoring=false;}
  }
  let existing=null;
  try{
    const draft=JSON.parse(sessionStorage.getItem(draftKey));
    if(draft && (draft.scope===scope || (draft.carry && draft.scope===root.carry)))existing=draft;
    else sessionStorage.removeItem(draftKey);
  }catch{}
  if(existing)restore(existing.worksheet,existing.scenario,false,existing.sites,existing.activeSite,existing.projection);
  lastSnapshot=JSON.stringify(snapshot());
  if(existing && existing.scope!==scope){lastSnapshot='';remember();}
  window.storeRentDraft=remember;
  window.resetRentAccess=()=>{revision++;rentScenario.restore();message('');};
  function endSession(){
    ended=true;
    try{sessionStorage.removeItem(draftKey);}catch{}
    document.body.hidden=true;
  }
  if(hosted){
    const signout=document.createElement('form');
    signout.method='post';signout.action='/logout';
    signout.innerHTML='<button type="submit">Sign out</button>';
    document.querySelector('footer').append(signout);
    signout.onsubmit=()=>{endSession();try{localStorage.removeItem(activeKey);}catch{}};
    try{localStorage.setItem(activeKey,scope);}catch{}
    window.addEventListener('storage',e=>{
      if(e.key===activeKey && e.newValue!==scope){endSession();location.replace('/');}
    });
    setTimeout(()=>{endSession();location.replace('/');},Math.max(0,Number(root.until)-Date.now()));
    window.addEventListener('pageshow',e=>{if(e.persisted){document.body.hidden=true;location.reload();}});
  }
  if(!personal){
    const signIn=$('profile-signin');
    if(signIn)signIn.onclick=event=>{
      if ($('shop-setup').open) {
        if (!$('shop-form').reportValidity() || !rentScenario.canSaveShop()) {event.preventDefault();return;}
        rentScenario.closeSetup(true);
      }
      try{sessionStorage.setItem(draftKey,JSON.stringify({scope,...snapshot(),carry:true}));}catch{}
    };
    return;
  }
  let editRevision=0;
  $('shop-form').addEventListener('input',()=>editRevision++);
  $('edit-shop').addEventListener('click',()=>editRevision++);
  $('shop-setup').addEventListener('close',()=>editRevision++);
  async function request(method,figures,automatic=false){
    if(busy)return;
    busy=true;
    const start=revision, editStart=editRevision;
    $('delete-figures').disabled=$('save-figures').disabled=$('load-figures').disabled=true;
    try{
      const headers={'Content-Type':'application/json','X-Preview-Scope':scope};
      const response=await fetch('/api/worksheet',{method,cache:'no-store',headers,
        body:figures && JSON.stringify(figures)});
      if(response.status===401){endSession();location.replace('/');return;}
      if(!response.ok)throw Error('Could not '+(method==='GET'?'open':method==='DELETE'?'delete':'save')+' your figures. Please retry.');
      if(ended)return;
      if(method==='GET'){
        if(response.status===204){if(!automatic)message('Your profile has no saved figures yet.');return;}
        const row=await response.json();
        if(ended || revision!==start || editStart!==editRevision){if(!ended)message('Your edits are still here. Choose Open saved figures to load your profile copy.');return;}
        restore(Object.fromEntries(inputs.map(input=>[input.id,String(row[input.id]??'')])),row.scenario,true);
        remember();
        message('Saved profile figures opened.');
      }else if(method==='DELETE'){
        message('Your profile copy was deleted. This tab still has its current figures.');
      }else if(figures.scenario && $('shop-setup').open && editStart===editRevision){
        if(rentScenario.closeSetup(true)===false) message('Previous figures saved. Confirm or cancel your latest location search.');
        else message('Figures saved to your profile.');
      }else message(revision===start?'Figures saved to your profile.':'Figures saved. Your latest edits are still in this tab.');
    }catch(error){if(!ended)message(error instanceof TypeError?'Connection unavailable. Your session figures are still here.':error.message);}
    finally{busy=false;$('delete-figures').disabled=$('save-figures').disabled=$('load-figures').disabled=false;}
  }
  $('save-figures').onclick=()=>{
    if(!$('shop-form').reportValidity() || !rentScenario.canSaveShop())return;
    const scenario=rentScenario.shopValues();
    if(!Object.keys(scenario).length)return message('Enter current-shop figures before saving.');
    if(confirm('Save these current-shop inputs to your private profile?\n'+Object.keys(scenario).map(name=>{
      if(name==='origin')return 'Current shop: '+$('shop-form').elements.origin.selectedOptions[0].textContent;
      const labels={ticket:'Average sale',transactions:'Monthly transactions',labor:'Monthly labor',costs:'Other monthly costs',rent:'Monthly rent'};
      return labels[name]+': '+scenario[name];
    }).join('\n')))request('PUT',{scenario});
  };
  $('delete-figures').onclick=()=>{
    if(confirm('Delete all saved calculator figures from your profile? Your current tab will keep its figures.'))request('DELETE');
  };
  $('load-figures').onclick=()=>{
    if((rentScenario.hasFigures() || inputs.some(el=>el.value)) && !confirm('Open your saved profile figures in this tab?'))return;
    request('GET');
  };
  if(!existing)request('GET',undefined,true);
})();
