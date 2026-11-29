// Include only public-safe fields cleared by the contributor for shared pilot display.
// Remove withdrawn or revoked entries from distributed assets. Keep private grants off-client.
// permission.reference is a nonsecret reference to the curator's evidence of the grant.
const curatedStorefronts = (() => {
  const records = [];
  const dayMs = 86400000;
  const nyDate = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
  });

  function dayNumber(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const millis = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(millis) && new Date(millis).toISOString().startsWith(value)
      ? millis / dayMs : NaN;
  }

  function todayNumber(now) {
    const parts = Object.fromEntries(nyDate.formatToParts(now).map(part => [part.type, part.value]));
    return dayNumber(parts.year + '-' + parts.month + '-' + parts.day);
  }

  function text(value) {
    return typeof value === 'string' && value.trim().length > 0;
  }

  function sourceLink(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password;
    } catch {
      return false;
    }
  }

  function review(entry, today) {
    if (!entry || entry.status !== 'active' || entry.permission?.status !== 'granted' ||
        entry.permission.scope !== 'shared-pilot' || !text(entry.permission.reference)) return null;
    const { id, address, unit, areaId, pin, precision, evidenceType, sourceUrl, observedOn, checkedOn } = entry;
    if (![id, address, unit].every(text) || !/^36047\d{7}$/.test(areaId) ||
        !Array.isArray(pin) || pin.length !== 2 || !pin.every(Number.isFinite) ||
        pin[0] < -74.06 || pin[0] > -73.83 || pin[1] < 40.54 || pin[1] > 40.75 ||
        !['address', 'entrance'].includes(precision) || !['advertised','sign','firsthand'].includes(evidenceType) ||
        !sourceLink(sourceUrl)) return null;
    const observed = dayNumber(observedOn), checked = dayNumber(checkedOn);
    if (!(observed <= checked && checked <= today)) return null;
    // Checking a web link cannot renew a sign sighting. A sign requires a new observation.
    const due = (evidenceType === 'advertised' ? checked : observed) + 14;
    if (today >= due) return null;
    const recheckOn = new Date(due * dayMs).toISOString().slice(0, 10);
    // Explicitly project only the unit terms cleared for pilot display.
    const amount=value=>Number.isFinite(value) && value>=0 ? value : null;
    return { id, address, unit, areaId, pin: pin.slice(), precision, evidenceType, sourceUrl,
      observedOn, checkedOn, recheckOn, monthly:amount(entry.monthly), sf:amount(entry.sf),
      terms:text(entry.terms)?entry.terms:'', cafeUse:text(entry.cafeUse)?entry.cafeUse:'' };
  }

  function active(inventory = records, now = new Date()) {
    const today = todayNumber(now);
    const counts = new Map();
    for (const entry of inventory) counts.set(entry?.id, (counts.get(entry?.id) || 0) + 1);
    return inventory.filter(entry => counts.get(entry?.id) === 1)
      .map(entry => review(entry, today)).filter(Boolean);
  }
  return { active };
})();
