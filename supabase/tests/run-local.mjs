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
 const brandsOnly=process.argv.includes('--brands')
 const tests=brandsOnly?['tests/brand_logo.sql']:['tests/restgro_rls.sql','tests/staff_lifecycle.sql','tests/content_management.sql','tests/brand_logo.sql']
 for(const file of [...files,...tests]){
   const sql=readFileSync(join(root,file),'utf8')
   if(file==='migrations/20261222000500_brand_logo.sql'){
     await client.query(readFileSync(join(root,'tests/brand_storage_fixture.sql'),'utf8'))
     if(brandsOnly){
       await client.query("delete from storage.objects where name='brands/first.webp'")
       try{
         await client.query(sql)
         throw Error('Migration accepted a missing primary object')
       }catch(error){
         await client.query('rollback')
         if(!error.message.includes('Resolve invalid or missing brand logo objects'))throw error
       }
       const before=await client.query("select count(*) from public.brand_placements where fallback_src is not null")
       if(before.rows[0].count!=='3')throw Error('Preflight changed existing data')
       await client.query("insert into storage.objects values ('catalog-media','brands/first.webp')")
       console.log('Passed brand preflight rollback')
     }
   }
   await client.query(sql)
   console.log('Passed',file)
 }
 if(!brandsOnly)await race(client,()=>db.getPgClient())
}finally{await client.end();await db.stop()}
