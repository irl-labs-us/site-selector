// Local prototype entry point. Browser credentials come from the environment, never source.
import http from 'node:http';
import {runInNewContext} from 'node:vm';
import {confirmationCandidates,confirmationRequest} from './cafe-confirmations.mjs';
import { readFile, realpath } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mapboxScripts } from './mapbox.mjs';
import { projectResearch } from './local-research.mjs';

const root = await realpath(resolve(process.env.PROTOTYPE_ROOT || fileURLToPath(new URL('../prototype/', import.meta.url))));
const integrationRoot = await realpath(fileURLToPath(new URL('../prototype/', import.meta.url)));
const mapAssets = new Set(['/mapbox-map-adapter.js']);
const port = Number(process.env.PORT || 8977);
const researchEnabled=process.env.LOCAL_RESEARCH_ENABLED==='true' && root===integrationRoot;
const researchPath=fileURLToPath(new URL('../.inventory-local/storefront-inventory.json',import.meta.url));
const types = {'.ttf':'font/ttf','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.txt':'text/plain','.md':'text/plain','.wasm':'application/wasm','.gz':'application/gzip'};
const cafeCandidates=confirmationCandidates(runInNewContext(await readFile(resolve(integrationRoot,'cafe-blocks.js'),'utf8')+';cafeBlocks'));
const server = http.createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if(pathname==='/api/cafe-confirmations'){return await confirmationRequest({req,res,reply:(r,status,value='',type='text/plain')=>{r.writeHead(status,{'Content-Type':type});r.end(value)},candidates:cafeCandidates});}
    if(pathname==='/api/local-research'){
      if(!researchEnabled){res.writeHead(404);return res.end('Not found');}
      const host=req.headers.host;
      if(!['127.0.0.1:'+port,'localhost:'+port].includes(host) ||
        req.headers['sec-fetch-site']==='cross-site' ||
        (req.headers.origin && req.headers.origin!=='http://'+host)){
        res.writeHead(403);return res.end('Not allowed');
      }
      const raw=await readFile(researchPath,'utf8');
      if(Buffer.byteLength(raw)>2*1024*1024)throw Error('Register too large');
      const records=projectResearch(JSON.parse(raw));
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'});
      return res.end(JSON.stringify({records}));
    }
    if (pathname.split('/').some(part => part.startsWith('.'))) throw Error('Invalid path');
    const assetRoot = mapAssets.has(pathname) ? integrationRoot : root;
    const file = await realpath(resolve(assetRoot, '.' + (pathname === '/' ? '/index.html' : pathname)));
    if (!file.startsWith(assetRoot + sep) || !types[extname(file)]) throw Error('Invalid path');
    let body = await readFile(file);
    if (file === resolve(root, 'index.html')) {
      body = Buffer.from(body.toString().replace('<script src="vendor/leaflet.js"></script>', '<script src="vendor/leaflet.js"></script>' + mapboxScripts().replace('<script src="/mapbox-map-adapter.js"></script>', '')));
      if(researchEnabled)body=Buffer.from(body.toString().replace('</body>','<script src="local-research.js"></script></body>'));
    }
    res.writeHead(200, {'Content-Type':types[extname(file)]});
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404); res.end('Not found'); }
});
server.listen(port, '127.0.0.1', () => console.log('Next Block local prototype: http://127.0.0.1:' + port + ' · ' + (process.env.MAPBOX_PUBLIC_TOKEN?.startsWith('pk.') ? 'Mapbox configured' : 'Mapbox needs MAPBOX_PUBLIC_TOKEN')));
