// Loaded only after the preview login. Keep the private code in this tab's memory.
(() => {
  const panel = $('rent-panel');
  const form = $('worksheet');
  $('rent-help').textContent = 'Try a scenario here. Choose Save figures to keep a private copy for another visit.';
  const controls = document.createElement('section');
  controls.innerHTML = `
    <p id="baseline-save-help">Save your starting figures now to reuse them for other blocks. Open saved figures with your private code.</p>
    <div class="workspace-actions">
      <button type="button" id="save-figures">Save figures</button>
      <button type="button" id="lock-figures" hidden>Lock and clear</button>
    </div>
    <div id="saved-key-box" hidden>
      <label for="saved-key">Your private recovery code</label>
      <input id="saved-key" form="open-figures" type="text" readonly autocomplete="off" spellcheck="false">
      <small>Keep this code in your password manager. Anyone with the code and preview access can open your figures.</small>
    </div>
    <details id="recover-figures"><summary>Open saved figures</summary>
      <label for="worksheet-key">Private recovery code</label>
        <input id="worksheet-key" form="open-figures" type="password" required autocomplete="off" autocapitalize="none" spellcheck="false">
        <button type="submit" form="open-figures">Open figures</button>
    </details>
    <p id="worksheet-status" role="status"></p>`;
  const recoveryForm = document.createElement('form');
  recoveryForm.id = 'open-figures';
  panel.append(recoveryForm);
  window.positionWorksheetControls = () => {
    const onHome = view==='Home';
    const slot = onHome ? $('starting-save') : panel;
    if (controls.parentElement!==slot) slot.append(controls);
    $('save-figures').textContent = onHome ? 'Save my figures' : 'Save figures';
    $('baseline-save-help').hidden = !onHome;
  };
  window.positionWorksheetControls();

  let activeKey = '';
  let pendingKey = '';
  let revision = 0;
  let busy = false;
  const message = text => { $('worksheet-status').textContent = text; };
  const inputs = Array.from(form.elements);
  const scenarioForm = $('scenario-form');
  const scenarioInputs = Array.from(scenarioForm.querySelectorAll('input,select'));
  const setBusy = value => {
    busy = value;
    for (const el of [...inputs, ...scenarioInputs, ...controls.querySelectorAll('button,input')]) el.disabled = value;
  };
  function displayKey(key) {
    activeKey = key;
    $('saved-key').value = key;
    $('saved-key-box').hidden = !key;
    $('lock-figures').hidden = !key;
    $('recover-figures').hidden = Boolean(key);
    $('recover-figures').open = false;
    $('worksheet-key').value = '';
  }
  window.resetRentAccess = () => {
    revision++;
    rentScenario.restore();
    pendingKey = '';
    displayKey('');
    setBusy(false);
    message('');
  };
  $('lock-figures').onclick = () => {
    window.resetRentAccess();
    s.worksheet = {};
    sync();
    message('Worksheet locked. Use your recovery code to reopen it.');
  };
  window.addEventListener('pagehide', () => {
    window.resetRentAccess();
    s.worksheet = {...previousDeviceWorksheet};
    for (const input of inputs) input.value = s.worksheet[input.id] ?? '';
    calc();
    render();
  });
  $('saved-key').onclick = e => e.target.select();
  async function perform(method, key, figures) {
    if (busy) return;
    const current = ++revision;
    setBusy(true);
    message(method === 'GET' ? 'Opening…' : 'Saving…');
    try {
      const response = await fetch('/api/worksheet',{method,cache:'no-store',
        headers:{'Content-Type':'application/json','x-worksheet-key':key},
        body:figures && JSON.stringify(figures)});
      if (response.status === 401) throw Error('Your preview session expired. Sign in again.');
      if (response.status === 404) throw Error('No worksheet found. Check your recovery code.');
      if (!response.ok) throw Error('The worksheet request failed. Please retry.');
      const row = method === 'GET' ? await response.json() : null;
      if (current !== revision) return;
      if (row) {
        s.worksheet = Object.fromEntries(inputs.map(input=>[input.id,String(row[input.id] ?? '')]));
        rentScenario.restoreSaved(row.scenario ?? (row.rent!=null ? {rent:row.rent} : {}));
        sync();
      }
      pendingKey = '';
      displayKey(key);
      message(row && view==='Home' && !row.scenario ? 'Earlier worksheet opened. Add your business and location details to compare rents.' :
        row ? 'Saved figures opened.' : 'Figures saved. Keep your recovery code.');
    } catch (error) {
      if (current === revision) message(error instanceof TypeError ? 'Connection unavailable. Reconnect and retry.' : error.message);
    } finally {
      if (current === revision) setBusy(false);
    }
  }
  $('save-figures').onclick = () => {
    const scenario = view==='Home';
    if (!(scenario ? scenarioForm : form).reportValidity()) return;
    if (scenario ? !rentScenario.hasFigures() : inputs.every(input=>input.value === '')) return message('Enter at least one figure to save.');
    if (!activeKey && !pendingKey) {
      pendingKey = Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
    }
    const figures = scenario ? {scenario:rentScenario.values()} : Object.fromEntries(inputs.map(input=>[input.id,input.value === '' ? null : input.valueAsNumber]));
    perform('PUT',activeKey || pendingKey,figures);
  };
  $('open-figures').onsubmit = event => {
    event.preventDefault();
    const key = $('worksheet-key').value.trim().toLowerCase();
    if (!/^[0-9a-f]{32}$/.test(key)) return message('Enter the full 32-character recovery code.');
    if ((rentScenario.hasFigures() || inputs.some(input=>input.value !== '')) && !confirm('Replace the current figures with your saved worksheet?')) return;
    perform('GET',key);
  };
  for (const editor of [form,scenarioForm]) editor.addEventListener('input',()=>message(''));
})();
