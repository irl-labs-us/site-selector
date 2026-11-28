// Centers and saved catalog pins use [longitude, latitude]. Radius is straight-line miles.
function rankRadiusBlocks(center, radiusMiles, day = 'weekday', weights = {traffic:1, households:1, jobs:1}, cafePreference = 'fewer') {
  const metrics = ['traffic', 'households', 'jobs', 'cafes'];
  const stats = Object.fromEntries(metrics.map(metric => [metric, {median:null, count:0}]));
  const blocks = [];
  if (!Array.isArray(center) || center.length !== 2 || !center.every(Number.isFinite) ||
      Math.abs(center[0]) > 180 || Math.abs(center[1]) > 90 ||
      !Number.isFinite(radiusMiles) || radiusMiles <= 0) return {blocks, stats, count:0};

  const radians = Math.PI / 180;
  const centerCos = Math.cos(center[1] * radians);
  for (const row of discoveryCorridors) {
    const [name, start, end, lon, lat, weekday, weekend, , households, jobs] = row;
    const haversine = Math.sin((lat-center[1])*radians/2)**2 +
      centerCos * Math.cos(lat*radians) * Math.sin((lon-center[0])*radians/2)**2;
    const distanceMiles = 2 * 3958.7613 * Math.asin(Math.min(1, Math.sqrt(haversine)));
    if (distanceMiles > radiusMiles) continue;
    // A finite zero means the loaded place source recorded no matching cafés.
    const count = typeof radiusCafeCount === 'function' ? radiusCafeCount([lon,lat]) : null;
    const cafes = Number.isInteger(count) && count >= 0 ? count : null;
    blocks.push({
      id:row.slice(0,5).join('|'), name, bounds:[start,end], pin:[lon,lat], distanceMiles,
      values:{traffic:day === 'weekend' ? weekend : weekday, households, jobs, cafes},
      percentiles:{traffic:null, households:null, jobs:null, cafes:null}, score:null
    });
  }

  for (const metric of metrics) {
    const measured = blocks.filter(block => Number.isFinite(block.values[metric]))
      .sort((a,b) => a.values[metric] - b.values[metric]);
    const count = measured.length;
    if (!count) continue;
    const middle = Math.floor(count / 2);
    const median = (measured[middle].values[metric] + measured[Math.floor((count-1)/2)].values[metric]) / 2;
    stats[metric] = {count, median};
    // Use medians and distance only until at least five stretches have a measurement.
    if (count < 5) continue;
    for (let start = 0; start < count;) {
      let end = start + 1;
      while (end < count && measured[end].values[metric] === measured[start].values[metric]) end++;
      const rawPercentile = 100 * ((start + end - 1) / 2) / (count - 1);
      // Percentiles express fit to the chosen direction; values and medians remain raw counts.
      const percentile = metric === 'cafes' && cafePreference === 'fewer' ? 100 - rawPercentile : rawPercentile;
      for (let index = start; index < end; index++) measured[index].percentiles[metric] = percentile;
      start = end;
    }
  }

  const active = metrics.filter(metric => Number.isFinite(weights?.[metric]) && weights[metric] > 0);
  const sum = active.reduce((total, metric) => total + weights[metric], 0);
  for (const block of blocks) {
    // Assign a score only where all requested metrics support a local comparison.
    if (sum && active.every(metric => Number.isFinite(block.percentiles[metric]))) {
      block.score = active.reduce((total, metric) =>
        total + block.percentiles[metric] * weights[metric] / sum, 0);
    }
  }
  blocks.sort((a,b) => (b.score ?? -1) - (a.score ?? -1) ||
    a.distanceMiles - b.distanceMiles || a.id.localeCompare(b.id));
  return {blocks, stats, count:blocks.length};
}
