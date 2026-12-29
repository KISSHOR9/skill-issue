import {catalog} from './catalog.mjs'
import {digest} from './d1.mjs'
export const tables=[
 'CREATE TABLE IF NOT EXISTS bans(owner TEXT PRIMARY KEY)',
 'CREATE TABLE IF NOT EXISTS ledger(ref TEXT PRIMARY KEY,owner TEXT,delta INTEGER,created INTEGER DEFAULT(unixepoch()))',
 'CREATE INDEX IF NOT EXISTS ledger_user ON ledger(owner)',
 'CREATE TABLE IF NOT EXISTS drops(id TEXT PRIMARY KEY,name TEXT,price INTEGER,credits INTEGER,items TEXT,active INTEGER DEFAULT 1)',
 'CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY,owner TEXT,offer TEXT,buyer TEXT,charge TEXT UNIQUE,code TEXT UNIQUE,claim TEXT UNIQUE)',
 'CREATE TABLE IF NOT EXISTS daily_runs(day TEXT,owner TEXT,alias TEXT,nonce TEXT,started INTEGER,best INTEGER,finished INTEGER,PRIMARY KEY(day,owner))'
]
export const balance='SELECT coalesce(sum(delta),0) credits FROM ledger WHERE owner=?'
const valid=id=>typeof id==='string'&&Object.hasOwn(catalog,id)
const amount=(n,min=1)=>Number.isInteger(n)&&n>=min&&n<=100000
export async function store(db,path,b,u,json,ready){
 const fail=(error,status=400)=>json({error},status)
 const q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
 const rows=async(...args)=>(await q(...args).all()).results
 const list=async()=>({ready,offers:(await rows('SELECT * FROM drops WHERE active=1 ORDER BY rowid DESC')).map(d=>({...d,items:JSON.parse(d.items)}))})
 if(path==='shop')return json(await list())
 if(!u)return fail('Sign in with Google',401)
 if(path.startsWith('admin-')){
  if(!await q('SELECT 1 FROM league WHERE owner=? AND admin_session=?',u.owner,u.session).first())return fail('Owner only',403)
  if(path==='admin-connect')return ready()
  if(path==='admin-list')return json({...await list(),users:await rows(`SELECT l.id+10000000 uid,p.name,l.deaths,
  (SELECT count(*) FROM wins WHERE owner=p.owner) clears,
  (SELECT coalesce(sum(delta),0) FROM ledger WHERE owner=p.owner) credits,
  EXISTS(SELECT 1 FROM bans WHERE owner=p.owner) banned FROM players p JOIN league l USING(owner)
  WHERE l.id>? ORDER BY l.id LIMIT 100`,Math.max(0,(Number(b.after)||0)-10000000))})
  if(path==='admin-drop'){
   if(typeof b.name!=='string'||!/^[-a-zA-Z0-9 ]{2,32}$/.test(b.name.trim())||!amount(b.price)||!amount(b.credits,0)||!Array.isArray(b.items)||b.items.length>79||!b.items.every(valid)||(!b.credits&&!b.items.length))return fail('Check price, contents and name')
   await q('INSERT INTO drops(id,name,price,credits,items) VALUES(?,?,?,?,?)',crypto.randomUUID(),b.name.trim(),b.price,b.credits,JSON.stringify([...new Set(b.items)])).run()
  }else if(path==='admin-retire')await q('UPDATE drops SET active=0 WHERE id=?',b.id).run()
  else{
   if(!Number.isSafeInteger(b.uid))return fail('Invalid UID')
   const t=await q('SELECT owner,admin_session FROM league WHERE id=?',b.uid-10000000).first()
   if(!t)return fail('Unknown UID',404)
   const id=t.owner
   if(path==='admin-grant'){
    if(!valid(b.item))return fail('Invalid skin')
    const r=await q('INSERT OR IGNORE INTO gifts(owner,item,issuer,receipt) VALUES(?,?,?,?)',id,b.item,u.owner,crypto.randomUUID()).run()
    if(!r.meta.changes)return fail('Already delivered',409)
   }else if(path==='admin-credit'){
    if(!amount(b.amount)||typeof b.request!=='string'||!/^[a-f0-9-]{36}$/.test(b.request))return fail('Check amount')
    const key='grant:'+b.request
    const [insert,entry,total]=await db.batch([
     q('INSERT OR IGNORE INTO ledger(ref,owner,delta) VALUES(?,?,?)',key,id,b.amount),
     q('SELECT delta FROM ledger WHERE ref=? AND owner=?',key,id),
     q(balance,id)
    ])
    if(entry.results[0]?.delta!==b.amount)return fail('Grant request conflict',409)
    return json({ok:true,uid:b.uid,credits:total.results[0].credits,added:!!insert.meta.changes})
   }else{
    if(id===u.owner||t.admin_session)return fail('Owner protected',403)
    if(path==='admin-ban')await q('INSERT OR IGNORE INTO bans VALUES(?)',id).run()
    else if(path==='admin-unban')await q('DELETE FROM bans WHERE owner=?',id).run()
    else if(path==='admin-delete'){
     if(b.confirm!==String(b.uid))return fail('Confirm UID')
     if(await q('SELECT 1 FROM tickets WHERE owner=? AND buyer IS NOT NULL AND claim IS NULL',id).first())return fail('Resolve outstanding invoices first',409)
     await db.batch(['daily_runs','wins','gifts','ledger','bans','league','players'].map(table=>q('DELETE FROM '+table+' WHERE owner=?',id)).concat(q('UPDATE tickets SET owner=NULL WHERE owner=?',id)))
    }else return fail('Unknown action')
   }
  }
  return json({ok:true})
 }
 if(!u.name)return fail('Save your nickname first',403)
 const ref=crypto.randomUUID()
 if(path==='shop-buy'){
  const price=valid(b.item)&&catalog[b.item].cost
  if(!price||b.price!==price)return fail('Refresh the store')
  const [r]=await db.batch([
   q('INSERT OR IGNORE INTO gifts(owner,item,issuer,receipt) SELECT ?,?,?,? WHERE ('+balance+')>=?',u.owner,b.item,'shop',ref,u.owner,price),
   q('INSERT INTO ledger(ref,owner,delta) SELECT receipt,owner,? FROM gifts WHERE receipt=?',-price,ref)])
  if(!r.meta.changes)return fail('Already owned or insufficient account credits',409)
 }else if(path==='ticket'){
  if(!ready)return fail('Checkout unavailable',503)
  const r=await q('INSERT INTO tickets(id,owner,offer) SELECT ?,?,id FROM drops WHERE active=1 AND id=?',ref,u.owner,b.id).run()
  if(!r.meta.changes)return fail('Expired offer')
  return json({url:'https://t.me/skillissuegamebot?start='+ref})
 }else if(path==='redeem'){
  if(typeof b.code!=='string'||b.code.length>140)return fail('Check code')
  const [r]=await db.batch([
   q('UPDATE tickets SET claim=? WHERE owner=? AND code=? AND charge IS NOT NULL AND claim IS NULL',ref,u.owner,await digest(b.code.trim().toLowerCase().replace(/\s+/g,'-'))),
   q('INSERT INTO ledger(ref,owner,delta) SELECT claim,owner,credits FROM tickets JOIN drops ON drops.id=offer WHERE claim=?',ref),
   q("INSERT OR IGNORE INTO gifts(owner,item,issuer,receipt) SELECT owner,j.value,'drop',claim||':'||j.value FROM tickets JOIN drops ON drops.id=offer,json_each(drops.items) j WHERE claim=?",ref)])
  if(!r.meta.changes)return fail('Invalid, used or wrong UID',409)
 }else return fail('Unknown action')
 return json({ok:true})
}
