// Run on the private preview host; never expose this command as a browser endpoint.
import {readFile} from 'node:fs/promises';
import {openResearchStore} from '../preview/listing-research.mjs';
const [command,id,status,evidenceFile]=process.argv.slice(2);
try{
  const store=await openResearchStore(process.env.LISTING_RESEARCH_DIR);
  if(command==='list')console.log(JSON.stringify(await store.operatorList(),null,2));
  else if(command==='prune')await store.prune();
  else if(command==='status'){
    const evidence=evidenceFile?JSON.parse(await readFile(evidenceFile,'utf8')):undefined;
    console.log(JSON.stringify(await store.operate({id,status,evidence}),null,2));
  }else throw new Error('Usage: node scripts/manage_listing_research.mjs list | prune | status ID STATUS [EVIDENCE.json]');
}catch(error){console.error(error.message);process.exitCode=1;}
