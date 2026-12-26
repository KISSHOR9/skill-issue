const schemas=[
 'CREATE TABLE IF NOT EXISTS wallets (owner TEXT PRIMARY KEY, session TEXT UNIQUE, expires INTEGER)',
 'CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES wallets(owner), amount INTEGER NOT NULL, credits INTEGER NOT NULL, payment TEXT UNIQUE, created INTEGER DEFAULT (unixepoch()), captured INTEGER)',
 'CREATE INDEX IF NOT EXISTS by_owner ON orders(owner)',
 'CREATE TABLE IF NOT EXISTS unlocks (owner TEXT NOT NULL REFERENCES wallets(owner), item TEXT NOT NULL, cost INTEGER NOT NULL, PRIMARY KEY(owner,item))'
]
let initialized
export async function init(db){
 if(initialized!==db){
  await db.batch(schemas.map(q=>db.prepare(q)))
  initialized=db
 }
}
export const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')
const balance='(SELECT coalesce(sum(credits),0) FROM orders WHERE owner=?1 AND payment IS NOT NULL)-(SELECT coalesce(sum(cost),0) FROM unlocks WHERE owner=?1)'
export async function readWallet(db,uid){
 return db.prepare('SELECT '+balance+' AS balance,(SELECT json_group_array(item) FROM unlocks WHERE owner=?1) AS items').bind(uid).first().then(w=>({...w,items:JSON.parse(w.items)}))
}
export async function spend(db,uid,item){
 const cost=new Map([['robot',40],['goblin',40],['alien',65],['royal',110],['skull',85]]).get(item) || (/^skip:([1-9][0-9]?|100)$/.test(item)?8:0)
 if(!cost)return false
 await db.prepare('INSERT OR IGNORE INTO unlocks(owner,item,cost) SELECT ?1,?2,?3 WHERE '+balance+'>=?3').bind(uid,item,cost).run()
 return !!await db.prepare('SELECT 1 FROM unlocks WHERE owner=? AND item=?').bind(uid,item).first()
}
