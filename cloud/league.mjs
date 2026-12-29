import {digest} from './d1.mjs'
let ready
export async function setupLeague(db){
 if(ready===db)return
 await db.batch([
 'CREATE TABLE IF NOT EXISTS league(id INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT UNIQUE NOT NULL REFERENCES players(owner),deaths INTEGER NOT NULL DEFAULT 0,nonce TEXT,stage INTEGER,started INTEGER,admin_session TEXT)',
 'CREATE TABLE IF NOT EXISTS wins(owner TEXT NOT NULL,level INTEGER NOT NULL,PRIMARY KEY(owner,level))',
 'CREATE TABLE IF NOT EXISTS gifts(owner TEXT NOT NULL,item TEXT NOT NULL,issuer TEXT NOT NULL,receipt TEXT UNIQUE NOT NULL,created INTEGER DEFAULT(unixepoch()),PRIMARY KEY(owner,item))',
 'INSERT OR IGNORE INTO league(owner) SELECT owner FROM players'
 ].map(q=>db.prepare(q)))
 ready=db
}
export async function identity(db,user,session){
 const row=await db.prepare('SELECT id+10000000 uid,admin_session=? admin FROM league WHERE owner=?').bind(session,user.owner).first()
 const {results}=await db.prepare('SELECT item FROM gifts WHERE owner=?').bind(user.owner).all()
 return {name:user.name,avatar:user.avatar,uid:row.uid,admin:!!row.admin,items:results.map(x=>x.item)}
}
export async function league(db,path,b,user,json){
 const fail=(error,status=400)=>json({error},status)
 if(path==='/api/league'){
  const {results}=await db.prepare(`SELECT l.id+10000000 uid,p.name,p.avatar,count(*) clears,l.deaths
   FROM wins w JOIN league l USING(owner) JOIN players p USING(owner)
   WHERE p.name IS NOT NULL GROUP BY l.id ORDER BY clears DESC,l.deaths ASC,l.id ASC LIMIT 100`).all()
  return json({results})
 }
 if(!user?.name)return fail('Save your Google profile first',403)
 if(path.startsWith('/api/admin-')){
  if(!(await db.prepare('SELECT 1 FROM league WHERE owner=? AND admin_session=?').bind(user.owner,user.session).first()))return fail('Owner only',403)
  if(!Number.isSafeInteger(b.uid))return fail('Enter a numeric UID')
  const target=await db.prepare('SELECT name,avatar,owner FROM league JOIN players USING(owner) WHERE id=? AND name IS NOT NULL').bind(b.uid-10000000).first()
  if(!target)return fail('Profile not found',404)
  if(path==='/api/admin-grant'){
   if(typeof b.item!=='string'||!/^studio-(?:[5-9]|1[0-6])$/.test(b.item)||typeof b.receipt!=='string'||!/^\d{12}$/.test(b.receipt))return fail('Choose a skin and enter the 12-digit reference')
   const result=await db.prepare('INSERT OR IGNORE INTO gifts(owner,item,issuer,receipt) VALUES(?,?,?,?)').bind(target.owner,b.item,user.owner,await digest('manual:'+b.receipt)).run()
   if(!result.meta.changes)return fail('Reference already used or skin already sent',409)
  }
  const {items}=await identity(db,target,'')
  return json({items,uid:b.uid,name:target.name})
 }
 if(path==='/api/run-start'){
  if(!Number.isInteger(b.level)||b.level<1||b.level>100)return fail('Invalid level')
  const nonce=crypto.randomUUID()
  await db.prepare('UPDATE league SET nonce=?,stage=?,started=unixepoch() WHERE owner=?').bind(nonce,b.level,user.owner).run()
  return json({nonce})
 }
 if(typeof b.nonce!=='string'||!['clear','death'].includes(b.event))return fail('Invalid result')
 const match='owner=? AND nonce=? AND started>=unixepoch()-7200'
 if(b.event==='death'){
  const row=await db.prepare('UPDATE league SET deaths=deaths+1,nonce=NULL WHERE '+match+' RETURNING id').bind(user.owner,b.nonce).first()
  return row?json({ok:true}):fail('Expired run',409)
 }
 const cond=match+' AND started<=unixepoch()-8'
 const queries=['INSERT OR IGNORE INTO wins(owner,level) SELECT owner,stage FROM league WHERE ','UPDATE league SET nonce=NULL WHERE ']
 const [,end]=await db.batch(queries.map(q=>db.prepare(q+cond).bind(user.owner,b.nonce)))
 return end.meta.changes?json({ok:true}):fail('Expired run',409)
}
