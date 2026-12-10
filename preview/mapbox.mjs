// Explicit browser credential only. Never expose a generic or secret Mapbox token.
export function mapboxScripts(env = process.env) {
  const token = env.MAPBOX_PUBLIC_TOKEN;
  const valid = typeof token === 'string' && /^pk\.[A-Za-z0-9._-]+$/.test(token);
  const config = valid ? '<script>window.siteMapboxToken='+JSON.stringify(token)+';</script>' : '';
  const library = valid ? '<link rel="stylesheet" href="https://api.mapbox.com/mapbox-gl-js/v3.36.0/mapbox-gl.css">'+
    '<script src="https://api.mapbox.com/mapbox-gl-js/v3.36.0/mapbox-gl.js"></script>' : '';
  return config + library + '<script src="/mapbox-map-adapter.js"></script>';
}
