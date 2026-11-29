// Browser-only credential: provision a website/API-restricted key under this explicit name.
// Never fall back to a generic server key.
export function googleMapsScripts(env = process.env) {
  const key = env.GOOGLE_MAPS_BROWSER_KEY;
  if (!key || !/^[\w-]+$/.test(key) || env.GOOGLE_MAPS_ENABLED === 'false') return '';
  return '<script>window.siteGoogleMapsKey=' + JSON.stringify(key) + ';</script>' +
    '<script src="https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) +
    '&amp;v=weekly&amp;libraries=places"></script>' +
    '<script src="/google-map-adapter.js"></script><script src="/google-locations.js"></script>';
}
