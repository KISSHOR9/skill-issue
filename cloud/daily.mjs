export async function daily(db,path,b,uid,json){
 const day=new Date(Date.now()+19800000).toISOString().slice(0,10)
 await db.prepare(`CREATE TABLE IF NOT EXISTS daily_runs(
 day TEXT,owner TEXT,alias TEXT,nonce TEXT,started INTEGER,best INTEGER,finished INTEGER,
 PRIMARY KEY(day,owner))`).run()
 if(path==='/api/daily-board'){
  const {results}=await db.prepare('SELECT alias,best,name,avatar FROM daily_runs JOIN players USING(owner) WHERE day=? AND best IS NOT NULL AND NOT EXISTS (SELECT 1 FROM bans WHERE owner=players.owner) ORDER BY best,finished,alias LIMIT 20').bind(day).all()
  return json({day,results})
 }
 if(day!==b.day)return json({error:'New course available'} ,409)
 if(path==='/api/daily-start'){
  const nonce=crypto.randomUUID()
  await db.prepare(`INSERT INTO daily_runs(day,owner,alias,nonce,started) VALUES(?,?,?,?,unixepoch())
   ON CONFLICT(day,owner) DO UPDATE SET nonce=excluded.nonce, started=excluded.started`).bind(day,uid,'Bean-'+crypto.randomUUID().slice(0,8),nonce).run()
  return json({nonce})
 }
 const d=b.deaths
 if(typeof b.nonce!=='string'||!Number.isInteger(d)||d<0||d>99999)return json({error:'Invalid run'},400)
 const row=await db.prepare(`UPDATE daily_runs SET nonce=NULL,
 finished=CASE WHEN best IS NULL OR ?<best THEN unixepoch() ELSE finished END,
 best=min(coalesce(best,?),?) WHERE day=? AND owner=? AND nonce=? AND started<=unixepoch()-6 RETURNING alias,best`).bind(d,d,d,day,uid,b.nonce).first()
 return row?json(row):json({error:'Run expired or already submitted'},409)
}
