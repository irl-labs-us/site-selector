// Loaded only by the authenticated phone preview. Local prototypes keep their offline save behavior.
(() => {
  const status = document.createElement('div');
  status.setAttribute('role','status');
  const refresh = document.createElement('button');
  refresh.textContent = 'Refresh saved blocks';
  const footer = document.querySelector('footer');
  const syncTools=document.createElement('section');syncTools.className='saved-block-sync';syncTools.append(status,refresh);
  (document.querySelector('.app-tools>div')||footer).append(syncTools);
  const canSaveFigures = document.documentElement.dataset.profileFigures === 'enabled'
    && document.documentElement.dataset.owner !== 'guest';
  $('storage').textContent = 'Saved blocks sync across your devices. Leads and backups stay in this browser. ' +
    (canSaveFigures ? 'Current-shop figures can be saved to your profile.' : 'Calculator figures stay in this tab for this session.');
  const imported = 'site-selector-preview-blocks-imported-v1'+(document.documentElement.dataset.owner==='guest'?'':'-'+document.documentElement.dataset.owner);
  let queue = Promise.resolve();
  function schedule(fn) {
    queue = queue.then(fn).catch(error => {
      status.textContent = error.message;
    });
  }
  async function request(method, id) {
    let response;
    try {
      response = await fetch('/api/blocks',{method,body:id,cache:'no-store',headers:{'X-Preview-Scope':document.documentElement.dataset.scope}});
    } catch {
      throw new Error('Offline. Reconnect and retry your saved-block action.');
    }
    if (response.status === 401) throw new Error('Your preview session ended. Reload and sign in to sync.');
    if (!response.ok) throw new Error('Saved-block sync failed. Refresh and retry your action.');
    return response;
  }
  async function pull() {
    const ids = await (await request('GET')).json();
    if (!Array.isArray(ids)) throw new Error('Could not read your saved blocks.');
    const changed = JSON.stringify(ids) !== JSON.stringify(s.watchedBlocks || []);
    s.watchedBlocks = ids;
    if (changed) {persist();render();}
    status.textContent = 'Saved blocks are up to date.';
  }
  async function initialize() {
    if (!localStorage.getItem(imported)) {
      for (const id of new Set(s.watchedBlocks || [])) {
        if (lookupBrooklynBlock(id,journeyOptions())) await request('PUT',id);
      }
      localStorage.setItem(imported,'1');
    }
    await pull();
  }
  window.changeSyncedBlock = (id,save,button) => {
    if (button.disabled) return;
    button.disabled = true;
    schedule(async () => {
      try {await request(save?'PUT':'DELETE',id);await pull();}
      finally {button.disabled = false;}
    });
  };
  window.importSavedBlockSelections = () => {
    localStorage.removeItem(imported);
    schedule(initialize);
  };
  refresh.onclick = () => schedule(initialize);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) schedule(initialize);});
  window.addEventListener('online',()=>schedule(initialize));
  schedule(initialize);
})();
