import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const modulePath=process.env.SITE_SELECTOR_PGLITE_MODULE;
test('registrar RPC admits profiles idempotently without exposing invitation rows or elevating callers',{skip:!modulePath},async()=>{
 const {PGlite}=await import(modulePath),db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 grant usage on schema auth to anon,authenticated;insert into auth.users values('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');`);
 await db.exec(readFileSync('supabase/migrations/20261129171749_profile_rent_figures.sql','utf8'));
 await db.exec(readFileSync('supabase/migrations/20261210162834_preview_profile_registration_rpc.sql','utf8'));
 await db.exec("insert into public.preview_enrollers values('00000000-0000-0000-0000-000000000001');set role authenticated;select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);select set_config('request.jwt.claims','{\"email\":\"registrar@example.invalid\"}',false)");
 await assert.rejects(db.query("insert into public.preview_profile_invitations(email) values('returning@example.invalid') on conflict do nothing returning email"),e=>e.code==='42501');
 await assert.rejects(db.query("insert into public.preview_profile_invitations(email) values('target@example.invalid') on conflict(email) do nothing"),e=>e.code==='42501');
 await db.query('select public.register_preview_profile($1)',['  NewProfile@Example.Invalid ']);await db.query('select public.register_preview_profile($1)',['newprofile@example.invalid']);
 assert.equal((await db.query('select email from public.preview_profile_invitations')).rows.length,0);
 await db.exec('reset role');assert.equal((await db.query('select email from public.preview_profile_invitations')).rows.length,1);assert.equal((await db.query('select email from public.preview_profile_invitations')).rows[0].email,'newprofile@example.invalid');
 await db.exec("set role authenticated;select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);select set_config('request.jwt.claims','{\"email\":\"newprofile@example.invalid\"}',false)");
 assert.equal((await db.query('select email from public.preview_profile_invitations')).rows.length,1);
 await assert.rejects(db.query('select public.register_preview_profile($1)',['intruder@example.invalid']),e=>e.code==='42501');
 await db.exec('set role anon');await assert.rejects(db.query('select public.register_preview_profile($1)',['intruder@example.invalid']),e=>e.code==='42501');
 }finally{await db.close();}
});
