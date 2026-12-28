import {digest} from './d1.mjs'
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
const parse=s=>JSON.parse(new TextDecoder().decode(decode(s)))
let keys=[],expiry=0
export async function verifyGoogle(token,aud,nonce){
 const parts=token.split('.')
 if(parts.length!==3||!aud||!nonce)throw Error()
 const [h,p,s]=parts,header=parse(h),claims=parse(p)
 const now=Date.now()/1000
 if(header.alg!=='RS256'||claims.aud!==aud||claims.nonce!==nonce||
 !['accounts.google.com','https://accounts.google.com'].includes(claims.iss)||
 !Number.isFinite(claims.exp)||claims.exp<=now||typeof claims.sub!=='string'||!claims.sub)throw Error()
 if(now>=expiry){
  const response=await fetch('https://www.googleapis.com/oauth2/v3/certs')
  if(!response.ok)throw Error()
  keys=(await response.json()).keys
  expiry=now+Math.min(3600,Number(response.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]??300))
 }
 const key=keys.find(k=>k.kid===header.kid)
 if(!key)throw Error()
 const algo='RSASSA-PKCS1-v1_5'
 const pub=await crypto.subtle.importKey('jwk',key,{name:algo,hash:'SHA-256'},false,['verify'])
 if(!await crypto.subtle.verify(algo,pub,decode(s),new TextEncoder().encode(h+'.'+p)))throw Error()
 return digest('google:'+claims.sub)
}
export async function player(db,path,b,req,client,json){
 await db.prepare('CREATE TABLE IF NOT EXISTS players (owner TEXT PRIMARY KEY, name TEXT, avatar INTEGER, session TEXT UNIQUE, expires INTEGER)').run()
 const cookie=req.headers.get('cookie')||''
 const set=(key,value,ttl)=>({'Set-Cookie':'__Host-'+key+'='+value+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age='+ttl})
 if(path==='/api/google-nonce'){
  const nonce=crypto.randomUUID()
  return json({nonce},200,set('challenge',nonce,300))
 }
 if(path==='/api/google-login'){
  let owner
  try{owner=await verifyGoogle(b.credential,client,cookie.match(/(?:^|;\s*)__Host-challenge=([^;]+)/)?.[1])}
  catch{return json({error:'Google verification failed. Try again.'},401)}
  const session=crypto.randomUUID()+crypto.randomUUID()
  await db.prepare(`INSERT INTO players(owner,session,expires) VALUES(?,?,unixepoch()+2592000)
   ON CONFLICT(owner) DO UPDATE SET session=excluded.session,expires=excluded.expires`).bind(owner,await digest(session)).run()
  const response=json({ok:true},200,set('player',session,2592000))
  response.headers.append('Set-Cookie',set('challenge','',0)['Set-Cookie'])
  return response
 }
 const token=cookie.match(/(?:^|;\s*)__Host-player=([^;]+)/)?.[1]
 const user=token&&await db.prepare('SELECT owner,name,avatar FROM players WHERE session=? AND expires>unixepoch()').bind(await digest(token)).first()
 if(path==='/api/me')return json({player:user?{name:user.name,avatar:user.avatar}:null})
 if(!user)return json({error:'Sign in with Google'},401)
 if(path==='/api/signout'){
  await db.prepare('UPDATE players SET session=NULL WHERE owner=?').bind(user.owner).run()
  return json({ok:true},200,set('player','',0))
 }
 if(path==='/api/profile'){
  if(typeof b.name!=='string'||!/^[a-zA-Z0-9_]{3,16}$/.test(b.name)||!Number.isInteger(b.avatar)||b.avatar<1||b.avatar>64)return json({error:'Use 3–16 letters, numbers or underscores and select an avatar.'},400)
  await db.prepare('UPDATE players SET name=?,avatar=? WHERE owner=?').bind(b.name,b.avatar,user.owner).run()
  return json({name:b.name,avatar:b.avatar})
 }
 return user.name?user.owner:json({error:'Create a profile first'},403)
}
