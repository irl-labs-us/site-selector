import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const modulePath=process.env.SITE_SELECTOR_PGLITE_MODULE;
test('confirmation migration enforces public fact reads, hidden owners and owner-only insert/undo', {skip:!modulePath},async()=>{
 const {PGlite}=await import(modulePath),db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 grant usage on schema auth to anon,authenticated;
 insert into auth.users values('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');`);
 await db.exec(readFileSync('supabase/migrations/20261129171749_profile_rent_figures.sql','utf8'));
 await db.exec("insert into public.preview_profile_invitations(email) values('one@example.invalid'),('two@example.invalid');");
 const file=readdirSync('supabase/migrations').find(x=>x.endsWith('_shared_cafe_confirmations.sql'));await db.exec(readFileSync('supabase/migrations/'+file,'utf8'));
 const {rows:[pair]}=await db.query('select block_id,cafe_key from public.cafe_confirmation_candidates limit 1');
 await db.exec('set role anon');assert((await db.query('select block_id,cafe_key,confirmed_at from public.cafe_confirmations')).rows.length===0);
 await assert.rejects(db.query('select owner_id from public.cafe_confirmations'),e=>e.code==='42501');
 await assert.rejects(db.query('insert into public.cafe_confirmations(block_id,cafe_key) values($1,$2)',[pair.block_id,pair.cafe_key]),e=>e.code==='42501');
 await db.exec("set role authenticated;select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);select set_config('request.jwt.claims','{\"email\":\"one@example.invalid\"}',false)");
 await db.query('insert into public.cafe_confirmations(block_id,cafe_key) values($1,$2)',[pair.block_id,pair.cafe_key]);
 await assert.rejects(db.query('insert into public.cafe_confirmations(block_id,cafe_key,confirmed_at) values($1,$2,now())',[pair.block_id,pair.cafe_key]),e=>e.code==='42501');
 await assert.rejects(db.query("insert into public.cafe_confirmations(block_id,cafe_key,owner_id) values($1,$2,'00000000-0000-0000-0000-000000000002')",[pair.block_id,pair.cafe_key]),e=>e.code==='42501');
 await assert.rejects(db.query('insert into public.cafe_confirmations(block_id,cafe_key) values($1,$2)',[pair.block_id,'fake']),e=>e.code==='23503');
 await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);select set_config('request.jwt.claims','{\"email\":\"two@example.invalid\"}',false)");
 await db.query('delete from public.cafe_confirmations where block_id=$1 and cafe_key=$2',[pair.block_id,pair.cafe_key]);assert.equal((await db.query('select block_id from public.cafe_confirmations')).rows.length,1);
 await db.query('insert into public.cafe_confirmations(block_id,cafe_key) values($1,$2)',[pair.block_id,pair.cafe_key]);
 await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);select set_config('request.jwt.claims','{\"email\":\"one@example.invalid\"}',false)");
 await db.query('delete from public.cafe_confirmations where block_id=$1 and cafe_key=$2',[pair.block_id,pair.cafe_key]);assert.equal((await db.query('select block_id from public.cafe_confirmations')).rows.length,1);
 await db.exec("select set_config('request.jwt.claims','{\"is_anonymous\":true}',false)");await assert.rejects(db.query('insert into public.cafe_confirmations(block_id,cafe_key) values($1,$2)',[pair.block_id,pair.cafe_key]),e=>e.code==='42501');
 await db.exec("select set_config('request.jwt.claims','{\"email\":\"uninvited@example.invalid\"}',false)");await assert.rejects(db.query('insert into public.cafe_confirmations(block_id,cafe_key) values($1,$2)',[pair.block_id,pair.cafe_key]),e=>e.code==='42501');
 await db.exec("reset role;insert into public.preview_enrollers values('00000000-0000-0000-0000-000000000001');set role authenticated;select set_config('request.jwt.claims','{\"email\":\"one@example.invalid\"}',false)");await assert.rejects(db.query('insert into public.cafe_confirmations(block_id,cafe_key) values($1,$2)',[pair.block_id,pair.cafe_key]),e=>e.code==='42501');
 await db.exec('set role anon');assert.equal((await db.query('select block_id,cafe_key,confirmed_at from public.cafe_confirmations')).rows.length,1);
 }finally{await db.close();}
});
