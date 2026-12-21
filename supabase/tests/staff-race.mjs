// Run only through the disposable database runner. The fixture commits locally.
import assert from 'node:assert/strict'
export default async function race(c,connect){
 const actors=[crypto.randomUUID(),crypto.randomUUID()]
 const other=connect()
 await other.connect()
 try{
 for(const id of actors){
 await c.query('insert into auth.users(id,email) values ($1,$2)',[id,id+'@example.invalid'])
 await c.query("insert into public.staff_members(user_id,role) values($1,'admin')",[id])
 }
 const results=await Promise.allSettled([c,other].map((db,index)=>db.query(
 "select public.restgro_staff_command($1,'edit',gen_random_uuid(),$2)",
 [actors[index],{id:actors[1-index],active:false,role:'admin',revision:1}])))
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
 assert.equal(results.find(r=>r.status==='rejected').reason.code,'42501')
 assert.equal((await c.query("select * from public.staff_members where is_active and role='admin'")).rowCount,1)
 console.log('Concurrent cross-deactivation passed')
 const {user_id:admin}= (await c.query("select user_id from public.staff_members where is_active and role='admin'")).rows[0]
 const invited=crypto.randomUUID()
 const email=invited+'@example.invalid'
 await c.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())',[invited,email])
 const command=(client,actor,op,data)=>client.query("select public.restgro_staff_command($1,$2,gen_random_uuid(),$3) result",[actor,op,data])
 const proof='a'.repeat(64)
 const reservation=(await command(c,admin,'invite',{email,role:'viewer',proof})).rows[0].result
 await command(c,admin,'sent',reservation)
 const attempts=await Promise.allSettled([c,other].map(db=>command(db,invited,'accept',{...reservation,proof})))
 assert.equal(attempts.filter(r=>r.status==='fulfilled').length,1)
 assert.equal((await c.query("select * from restgro_staff.events where action='accept'")).rowCount,1)
 console.log('Concurrent invitation acceptance passed')
 }finally{await other.end()}
}
