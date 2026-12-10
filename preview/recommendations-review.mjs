// Loopback review server for native Plan A integration and labelled sample data.
import http from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,sep,extname} from 'node:path';
import {createRequire} from 'node:module';
import {mapboxScripts} from './mapbox.mjs';
const require=createRequire(import.meta.url),setupModel=require('../prototype/cafe-setup-model.js');
const root=await realpath(fileURLToPath(new URL('../prototype/',import.meta.url)));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.ttf':'font/ttf','.svg':'image/svg+xml','.txt':'text/plain','.md':'text/plain'};
// Product scripts and styles are included by index.html, exactly as in Plan A.
// The review server only supplies public map configuration and an optional sample.
export function preparePreviewHTML(body){
  return body.replace('<script src="mapbox-map-adapter.js"></script>',mapboxScripts());
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
    try{
      const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname),name=path==='/'?'/index.html':path;
      const file=await realpath(resolve(root,'.'+name));
      if(!file.startsWith(root+sep)||!mime[extname(file)]||name.split('/').some(x=>x.startsWith('.')))throw Error();
      let body=await readFile(file);
      if(name==='/index.html')body=Buffer.from(preparePreviewHTML(body.toString()));
      if(name==='/index.html'&&new URL(req.url,'http://localhost').searchParams.has('sample')){
        const data=setupModel.blank();data.address='Synthetic review café';data.goals=['sales','customers','profit'];data.order=['sales','customers','profit','risk','staffing','space'];data.customers=['residents'];data.hours=data.hours.map((r,i)=>i<5?[true,420,900]:[false,null,null]);
        const stored=JSON.stringify({scope:'offline',data,entrySeen:true});
        const fixture='<script>if(!sessionStorage.getItem("site-selector-cafe-setup-session-v1"))sessionStorage.setItem("site-selector-cafe-setup-session-v1",'+JSON.stringify(stored)+');</script>';
        body=Buffer.from(body.toString().replace('<head>','<head>'+fixture).replace('<body>','<body><div style="position:fixed;bottom:0;left:0;right:0;z-index:9999;background:#fff3cd;text-align:center;font:11px Arial;padding:3px;pointer-events:none">Synthetic review · sample café goals and hours</div>'));
      }
      res.writeHead(200,{'Content-Type':mime[extname(file)]});res.end(req.method==='HEAD'?undefined:body);
    }catch{res.writeHead(404);res.end('Not found');}
  }).listen(Number(process.env.PORT||8998),'127.0.0.1',()=>console.log('Map recommendations review: http://127.0.0.1:'+(process.env.PORT||8998)));
}
