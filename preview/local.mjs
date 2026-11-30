// Local prototype entry point. Browser credentials come from the environment, never source.
import http from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { googleMapsScripts } from './google-maps.mjs';

const root = await realpath(resolve(process.env.PROTOTYPE_ROOT || fileURLToPath(new URL('../prototype/', import.meta.url))));
const integrationRoot = await realpath(fileURLToPath(new URL('../prototype/', import.meta.url)));
const googleAssets = new Set(['/google-map-adapter.js','/google-locations.js']);
const port = Number(process.env.PORT || 8977);
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.txt':'text/plain','.md':'text/plain','.wasm':'application/wasm','.gz':'application/gzip'};
const server = http.createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname.split('/').some(part => part.startsWith('.'))) throw Error('Invalid path');
    const assetRoot = googleAssets.has(pathname) ? integrationRoot : root;
    const file = await realpath(resolve(assetRoot, '.' + (pathname === '/' ? '/index.html' : pathname)));
    if (!file.startsWith(assetRoot + sep) || !types[extname(file)]) throw Error('Invalid path');
    let body = await readFile(file);
    if (file === resolve(root, 'index.html')) {
      body = Buffer.from(body.toString().replace('<script src="vendor/leaflet.js"></script>', '<script src="vendor/leaflet.js"></script>' + googleMapsScripts()));
    }
    res.writeHead(200, {'Content-Type':types[extname(file)]});
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404); res.end('Not found'); }
});
server.listen(port, '127.0.0.1', () => console.log('Site Selector local prototype: http://127.0.0.1:' + port + ' · ' + (googleMapsScripts() ? 'Google Maps enabled' : 'Google key not configured; local map fallback')));
