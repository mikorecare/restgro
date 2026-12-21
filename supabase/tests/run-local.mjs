// node run-local.mjs <isolated npm tools directory>. Never connects to an external DB.
import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {readFileSync,readdirSync} from 'node:fs'
import race from './staff-race.mjs'
if (!process.argv[2]) throw Error('Pass the directory containing the embedded-postgres npm installation')
const require=createRequire(resolve(process.argv[2],'package.json'))
const {default:Postgres}=await import((await import('node:url')).pathToFileURL(require.resolve('embedded-postgres')).href)
const root=resolve(import.meta.dirname,'..')
const db=new Postgres({
 databaseDir:join(tmpdir(),'restgro-test-'+crypto.randomUUID()),
 user:'postgres', password:crypto.randomUUID(),port:56579,persistent:false,onLog:()=>{}
})
await db.initialise()
await db.start()
const client=db.getPgClient()
try{
 await client.connect()
 await client.query(`
 create role anon;
 create role authenticated;
 create role service_role bypassrls;
 create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz,is_sso_user boolean default false,aud text,role text);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to anon,authenticated;`)
 const files=readdirSync(join(root,'migrations')).filter(name=>name.endsWith('.sql')).sort().map(name=>'migrations/'+name)
 for(const file of [...files,'tests/restgro_rls.sql','tests/staff_lifecycle.sql']){
 await client.query(readFileSync(join(root,file),'utf8'))
 console.log('Passed',file)
 }
 await race(client,()=>db.getPgClient())
}finally{await client.end();await db.stop()}
