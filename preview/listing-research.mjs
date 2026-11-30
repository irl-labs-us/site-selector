import {mkdir,readFile,writeFile,rename,rm,realpath,readdir} from 'node:fs/promises';
import {resolve,relative,isAbsolute} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';

const publicRoot=fileURLToPath(new URL('../prototype/',import.meta.url));
const model=runInNewContext(await readFile(new URL('../prototype/curated-storefronts.js',import.meta.url),'utf8')+'\nlistingSearch',{URL});
const ttl=30*86400000;
const statuses=['queued','researching','completed','partial','source-unavailable','cancelled','failed'];
const within=(parent,child)=>{const p=relative(parent,child);return p===''||(!p.startsWith('..')&&!isAbsolute(p));};
const ownerFile=owner=>createHash('sha256').update(owner).digest('hex')+'.json';
export async function openResearchStore(directory,assets=publicRoot){
  if(!directory)throw new Error('Research receiving is not configured. Download your request for handoff.');
  const dir=resolve(directory),publicPath=await realpath(assets);
  // Check before creating, then resolve symlinks and check again before any data write.
  if(within(publicPath,dir))throw new Error('Research storage must be outside public assets.');
  await mkdir(dir,{recursive:true,mode:0o700});
  const path=await realpath(dir);
  if(within(publicPath,path))throw new Error('Research storage must be outside public assets.');
  async function read(name){
    try{return JSON.parse(await readFile(resolve(path,name),'utf8'));}
    catch(error){if(error.code==='ENOENT')return [];throw error;}
  }
  async function lock(fn){
    const marker=resolve(path,'.lock'),until=Date.now()+3000;
    while(true){
      try{await mkdir(marker,{mode:0o700});break;}
      catch(error){if(error.code!=='EEXIST'||Date.now()>=until)throw new Error('Research queue is busy. Try again.');
        await new Promise(done=>setTimeout(done,30));}
    }
    try{return await fn();}finally{await rm(marker,{recursive:true,force:true});}
  }
  async function replace(name,rows){
    const tmp=resolve(path,'.'+randomUUID()+'.tmp');
    try{await writeFile(tmp,JSON.stringify(rows),{mode:0o600,flag:'wx'});await rename(tmp,resolve(path,name));}
    finally{await rm(tmp,{force:true});}
  }
  const fresh=rows=>rows.filter(row=>Date.parse(row.createdAt)>Date.now()-ttl);
  const publicRow=({owner,...row})=>row;
  return {
    async list(owner){return fresh(await read(ownerFile(owner))).map(publicRow);},
    async submit(owner,query){
      const normalized=JSON.parse(JSON.stringify(model.normalize(query))),fingerprint=model.fingerprint(normalized);
      return lock(async()=>{
        const name=ownerFile(owner),rows=fresh(await read(name));
        const existing=rows.find(row=>['queued','researching'].includes(row.status)&&row.fingerprint===fingerprint);
        if(existing)return {request:publicRow(existing),duplicate:true};
        if(rows.length>=50)throw new Error('Request limit reached. Ask the pilot operator to review your pending requests.');
        const request={id:randomUUID(),owner,createdAt:new Date().toISOString(),status:'queued',query:normalized,fingerprint};
        rows.push(request);await replace(name,rows);return {request:publicRow(request),duplicate:false};
      });
    },
    async operate({id,status,evidence}){
      if(!statuses.includes(status)||status==='queued')throw new Error('Choose an operator status.');
      if(['completed','partial','source-unavailable'].includes(status)){
        if(!evidence||!/^\d{4}-\d{2}-\d{2}$/.test(evidence.checkedOn)||
          !Number.isFinite(Date.parse(evidence.checkedOn+'T00:00:00Z'))||
          new Date(evidence.checkedOn+'T00:00:00Z').toISOString().slice(0,10)!==evidence.checkedOn||
          Date.parse(evidence.checkedOn+'T00:00:00Z')>Date.now()||
          !['streets','sources','outcome'].every(key=>typeof evidence[key]==='string'&&evidence[key].trim()&&evidence[key].length<=1000))
          throw new Error('Record check date, streets, sources and outcome; omit private terms and contact details.');
      }
      return lock(async()=>{
        for(const name of (await readdir(path)).filter(name=>/^[a-f0-9]{64}\.json$/.test(name))){
          const rows=fresh(await read(name)),row=rows.find(row=>row.id===id);
          if(!row)continue;
          row.status=status;row.updatedAt=new Date().toISOString();
          if(evidence)row.evidence={checkedOn:evidence.checkedOn,streets:evidence.streets,sources:evidence.sources,outcome:evidence.outcome};
          await replace(name,rows);return publicRow(row);
        }
        throw new Error('Request not found or older than 30 days.');
      });
    },
    async operatorList(){
      const output=[];
      for(const name of (await readdir(path)).filter(name=>/^[a-f0-9]{64}\.json$/.test(name)))output.push(...fresh(await read(name)).map(publicRow));
      return output;
    },
    async prune(){return lock(async()=>{
      for(const name of (await readdir(path)).filter(name=>/^[a-f0-9]{64}\.json$/.test(name))){
        const rows=fresh(await read(name));
        if(rows.length)await replace(name,rows);else await rm(resolve(path,name));
      }
    });}
  };
}
export async function researchRequest({req,res,body,reply,session,directory=process.env.LISTING_RESEARCH_DIR}){
  if(!session?.personal)return reply(res,403,'Sign in to your own profile to send and track research requests. You can download a request for handoff.');
  if(!['GET','POST'].includes(req.method))return reply(res,405);
  let query;
  if(req.method==='POST'){
    try{query=model.normalize(JSON.parse(await body(req)));}
    catch(error){return reply(res,400,error.message);}
  }
  try{
    const store=await openResearchStore(directory);
    if(req.method==='GET')return reply(res,200,JSON.stringify(await store.list(session.owner)),'application/json');
    const result=await store.submit(session.owner,query);
    return reply(res,result.duplicate?200:201,JSON.stringify(result),'application/json');
  }catch{return reply(res,503,'Research receiving is unavailable. Your request has not been sent. Download it for handoff, or try again later.');}
}
