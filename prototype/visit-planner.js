// Private visit plans share the local workspace and its existing backup format.
window.visitPlanner = (() => {
  const checks = [
    ['rent', 'Confirm asking rent and additional charges'],
    ['space', 'Check usable indoor area and permitted use'],
    ['door', 'Observe the entrance during your operating hours']
  ];
  let savedFilter = 'all';

  function nextStep(id, hint) {
    return '<label>Your next step<input data-note="'+esc(id)+'" maxlength="400" value="'+
      esc(s.notes[id])+'" placeholder="'+esc(hint)+'"></label>';
  }

  function blockStep(block) {
    return (s.watchedBlocks || []).includes(block.id) ?
      nextStep(block.id, 'Walk this stretch during the morning rush') : '';
  }

  function evidenceKey(item) {
    // Only reconcile explicitly identified units. Floors and nearby pins can contain several units.
    const lead = item.lead || {}, record = item.record || {};
    const match = String(item.name || '').split(' · ');
    const address = String(record.address || lead.address || lead.capture?.address || match[0])
      .toLowerCase().replace(/\bfourth\b/g,'4th').replace(/\bfifth\b/g,'5th')
      .replace(/\bavenue\b/g,'ave').replace(/\bstreet\b/g,'st').trim();
    const unit = String(record.unit || lead.leaseDetails?.unit || lead.unit || match[1] || '').trim()
      .match(/^(?:space|suite|unit)\s+#?([a-z0-9-]+)(?:\s*\([^)]*\))?$/i);
    return /^\d+[-\d]*\s+/.test(address) && unit ? address+'|'+unit[1].toLowerCase() : null;
  }

  function related(item, inventory) {
    const unit = evidenceKey(item);
    const others = unit && inventory.filter(row => row.id !== item.id && evidenceKey(row) === unit);
    if (!others?.length) return '';
    return '<details><summary>Other records for this unit ('+others.length+')</summary>'+
      '<p>Compare the sources before relying on the asking terms.</p>'+
      others.map(row => '<article><strong>'+esc(row.name)+'</strong><p>'+esc(row.evidence)+
        ' · '+(row.monthly == null ? 'Rent unknown' : money(row.monthly)+'/month base')+
        ' · '+(row.sf == null ? 'Area unknown' : num(row.sf)+' sq ft')+'</p>'+
        '<button data-explorer-listing="'+esc(row.id)+'">Open this record</button></article>').join('')+'</details>';
  }

  function checkRow(id, code, label) {
    const key = 'visit-check:'+id+':'+code+':';
    const checked = s.notes[key+'checked'] === 'yes';
    return '<details><summary>'+esc(label)+' · '+(checked?'Checked':'To check')+
      '</summary><form data-visit-key="'+esc(key)+'"><label>Source or observation<input name="source" maxlength="300" value="'+
      esc(s.notes[key+'source'])+'"></label><label>Date checked<input name="date" type="date" value="'+esc(s.notes[key+'date'])+
      '"></label><label><input style="width:auto" name="checked" type="checkbox" '+(checked?'checked':'')+
      '> I checked this</label><button>Save check</button><p role="status"></p></form></details>';
  }

  function detail(item, inventory) {
    return '<section class="card"><h3>Before you visit</h3>'+checks.map(([code,label])=>checkRow(item.id,code,label)).join('')+
      related(item,inventory)+nextStep(item.id,'Ask about the rent before scheduling a visit')+'</section>';
  }

  document.addEventListener('submit', event => {
    const form = event.target;
    if (!form.matches('form[data-visit-key]')) return;
    event.preventDefault();
    const keyPrefix = form.dataset.visitKey;
    const checked = form.elements.namedItem('checked').checked;
    const source = form.elements.namedItem('source').value.trim();
    const date = form.elements.namedItem('date').value;
    const status = form.querySelector('[role=status]');
    if (checked && (!date || !source)) {
      status.textContent = 'Add the source and date before marking this check complete.';
      return;
    }
    const notes = {...s.notes, [keyPrefix+'source']:source, [keyPrefix+'date']:date, [keyPrefix+'checked']:checked?'yes':''};
    const next = {...s, notes};
    try {localStorage.setItem(key,JSON.stringify(deviceWorkspace(next)));}
    catch {status.textContent = 'Could not save this check. Try again.'; return;}
    s = next;
    const summary = form.parentElement.querySelector('summary');
    summary.textContent = summary.textContent.replace(/ · (To check|Checked)$/, checked?' · Checked':' · To check');
    status.textContent = 'Saved on this device.';
  });

  function decorateSaved() {
    const host = $('cards'), cards = [...host.querySelectorAll('article.card')];
    if (!cards.length) return;
    for (const card of cards) {
      const id = card.querySelector('[data-save-listing]')?.dataset.saveListing ||
        card.querySelector('[data-save]')?.dataset.save || card.querySelector('[data-watch]')?.dataset.watch;
      const block = (s.watchedBlocks || []).includes(id) || [...scoutBlocks,...s.leads].some(row =>
        row.id===id && (row.kind==='Blocks' || scoutBlocks.includes(row)));
      card.dataset.savedKind = block?'blocks':'storefronts';
      if (id && !card.querySelector('[data-note]')) card.insertAdjacentHTML('beforeend',
        nextStep(id,block?'Walk the block at opening time':'Confirm terms before touring'));
    }
    host.insertAdjacentHTML('afterbegin','<div class="actions" role="group" aria-label="Filter saved places">'+
      [['all','All places'],['blocks','Blocks'],['storefronts','Storefronts']].map(([kind,label]) =>
        '<button type="button" data-saved-filter="'+kind+'">'+label+'</button>').join('')+
      '</div><p data-saved-empty hidden></p>');
    const update = () => {
      host.querySelectorAll('[data-saved-filter]').forEach(button =>
        button.setAttribute('aria-pressed',String(button.dataset.savedFilter===savedFilter)));
      cards.forEach(card => {card.hidden=savedFilter!=='all' && card.dataset.savedKind!==savedFilter;});
      const extras = host.querySelector('.saved-listing-places');
      if (extras) extras.hidden = !extras.querySelector('article:not([hidden])');
      const empty = host.querySelector('[data-saved-empty]');
      empty.hidden = cards.some(card=>!card.hidden);
      empty.textContent = 'No saved '+savedFilter+'.';
    };
    host.querySelectorAll('[data-saved-filter]').forEach(button=>{button.onclick=()=>{savedFilter=button.dataset.savedFilter;update();};});
    update();
  }
  return {blockStep, detail, decorateSaved};
})();
