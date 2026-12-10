// Keep the workspace intact until the preview server confirms sign-out.
(function(root,factory){
  const createHandler=factory();
  if(typeof module==='object'&&module.exports){module.exports=createHandler;return;}
  if(!root.document.documentElement.dataset.scope)return;
  const menu=root.document.querySelector('.app-tools>div');
  if(!menu)return;
  const form=root.document.createElement('form');form.method='post';form.action='/logout';form.className='session-signout';
  form.innerHTML='<button type="submit">Sign out</button><p role="status"></p>';
  const button=form.querySelector('button'),status=form.querySelector('[role="status"]');
  form.addEventListener('click',event=>event.stopPropagation());
  form.onsubmit=createHandler({fetcher:(...args)=>root.fetch(...args),
    onBusy:busy=>{button.disabled=busy;button.textContent=busy?'Signing out…':'Sign out';},
    onStatus:text=>{status.textContent=text;if(text)menu.parentElement.open=true;},
    onConfirmed:()=>{try{root.endPreviewSession?.();}catch{}try{root.localStorage.removeItem('site-selector-active-preview-session');}catch{}root.location.replace('/');}});
  menu.append(form);
})(typeof globalThis==='object'?globalThis:this,()=>function createHandler({fetcher,onBusy,onStatus,onConfirmed,timeout=8000}){
  let busy=false;
  return async function(event){
    event.preventDefault();if(busy)return;busy=true;onBusy(true);onStatus('Signing out…');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
    try{
      const response=await fetcher('/logout',{method:'POST',headers:{Accept:'application/json'},credentials:'same-origin',cache:'no-store',redirect:'error',signal:controller.signal});
      if(response.status!==204)throw Error('Sign-out not confirmed');
      onConfirmed();
    }catch{onStatus('Could not sign out. Your entries are still here. Try again.');}
    finally{clearTimeout(timer);busy=false;onBusy(false);}
  };
});
