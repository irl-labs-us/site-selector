const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const port=18977,base='http://127.0.0.1:'+port;
async function withServer(extra,check){
  const env={...process.env,PORT:String(port)};
  delete env.MAPBOX_PUBLIC_TOKEN;delete env.MAPBOX_ACCESS_TOKEN;delete env.GOOGLE_MAPS_BROWSER_KEY;delete env.GOOGLE_MAPS_ENABLED;delete env.PROTOTYPE_ROOT;
  Object.assign(env,extra);
  const child=spawn(process.execPath,['preview/local.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  try{
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Local preview did not start')),5000);
      child.once('error',error=>{clearTimeout(timer);reject(error);});
      child.once('exit',code=>{clearTimeout(timer);reject(Error('Local preview exited '+code));});
      child.stdout.once('data',()=>{clearTimeout(timer);resolve();});
    });
    await check();
  }finally{
    if(child.pid&&child.exitCode===null&&child.signalCode===null){
      const closed=new Promise(resolve=>child.once('exit',resolve));child.kill();await closed;
    }
  }
}
(async()=>{
  await withServer({MAPBOX_PUBLIC_TOKEN:'pk.synthetic-browser-token',GOOGLE_API_KEY:'server-private-value'},async()=>{
    const response=await fetch(base),html=await response.text();
    assert.equal(response.status,200);
    for(const name of ['api.mapbox.com/mapbox-gl-js','mapbox-map-adapter.js'])assert(html.includes(name));
    assert(html.indexOf('vendor/leaflet.js')<html.indexOf('mapbox-map-adapter.js'));
    assert(html.indexOf('mapbox-map-adapter.js')<html.indexOf('radius-map.js'));
    assert(!html.includes('server-private-value'));
    assert.equal(response.headers.get('referrer-policy'),'strict-origin-when-cross-origin');
    assert.equal(response.headers.get('cache-control'),'no-store');
    assert.equal((await fetch(base+'/mapbox-map-adapter.js')).status,200);
    assert.equal((await fetch(base,{method:'POST'})).status,405);
    assert.equal((await fetch(base+'/%2e%2e%2fpreview/server.mjs')).status,404);
    assert.equal((await fetch(base+'/api/local-research')).status,404);
    assert(!html.includes('<script src="local-research.js"></script>'));
  });
  await withServer({GOOGLE_API_KEY:'server-private-value'},async()=>{
    const html=await (await fetch(base)).text();assert(!html.includes('api.mapbox.com/mapbox-gl-js'));assert(!html.includes('secret-server-token'));assert(!html.includes('maps.googleapis.com/maps/api/js'));
  });
  await withServer({MAPBOX_PUBLIC_TOKEN:'sk.secret-server-token'},async()=>{
    const html=await (await fetch(base)).text();assert(!html.includes('api.mapbox.com/mapbox-gl-js'));assert(!html.includes('secret-server-token'));assert(!html.includes('maps.googleapis.com/maps/api/js'));
  });
  const fixture=await fs.mkdtemp(path.join(os.tmpdir(),'local-preview-'));
  try{
    await assert.rejects(withServer({PROTOTYPE_ROOT:path.join(fixture,'missing')},()=>{throw Error('Unexpected startup success');}),/Local preview exited/);
    await fs.mkdir(path.join(fixture,'public'));
    await fs.writeFile(path.join(fixture,'private.js'),'private-file');
    await fs.symlink(path.join(fixture,'private.js'),path.join(fixture,'public','escape.js'));
    await withServer({PROTOTYPE_ROOT:path.join(fixture,'public')},async()=>{
      assert.equal((await fetch(base+'/escape.js')).status,404);
    });
  }finally{await fs.rm(fixture,{recursive:true,force:true});}
  console.log('PASS startup-failure rejection, local Mapbox script order, public-token separation, secret-token rejection, asset serving, request methods, traversal and symlink boundaries.');
})().catch(error=>{console.error(error);process.exitCode=1;});
