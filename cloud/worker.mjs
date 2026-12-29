import {configured as botReady,settings,connect,telegram} from './telegram.mjs'
const ownerEmailHash='41c76a1b270ba33dc6f8d9f11c986cbdcb4641679f07c689a59919f450ec9134'
import {player} from './profile.mjs'
import {daily} from './daily.mjs'
import {init,readWallet,spend,digest} from './d1.mjs'
const packs={2000:20,5000:55,10000:120,25000:340,80000:1120}
const json=(v,status=200,headers={})=>Response.json(v,{status,headers:{'Cache-Control':'no-store',...headers}})
const invalid=()=>json({error:'Invalid request'},400)
async function valid(secret,input,sig){
 if(!secret||typeof sig!=='string'||!/^[0-9a-f]{64}$/.test(sig))return false
 const enc=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify'])
 return crypto.subtle.verify('HMAC',key,Uint8Array.from(sig.match(/../g),x=>parseInt(x,16)),enc.encode(input))
}
export default {async fetch(req,e){
 const url=new URL(req.url),path=url.pathname
 if(!path.startsWith('/api/'))return e.ASSETS.fetch(req)
 const db=e.DB
 const accounts=!!db
 const configured=accounts&&e.RAZORPAY_KEY_ID?.startsWith('rzp_live_')&&!!e.RAZORPAY_KEY_SECRET&&!!e.RAZORPAY_WEBHOOK_SECRET
 const payments=configured&&e.PAYMENTS==='live'
 if(path==='/api/config')return json({accounts,league:accounts?3:undefined,googleClient:accounts?e.GOOGLE_CLIENT_ID:undefined,payments:!!payments,ads:e.H5_APPROVED==='yes'})
 if(!accounts)return json({error:'Wallet unavailable'},503)
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return invalid()
 const tg=path==='/api/telegram'
 if(tg||['/api/shop','/api/ticket','/api/admin-list','/api/admin-connect'].includes(path))e=await settings(db,e)
 if(tg&&(!botReady(e)||req.headers.get('X-Telegram-Bot-Api-Secret-Token')!==e.BOT_WEBHOOK_SECRET))return json({error:'Forbidden'},403)
 const hook=path==='/api/webhook'
 if(!hook&&!tg&&![url.origin,'https://skillissue-rage.vercel.app'].includes(req.headers.get('origin')))return json({error:'Invalid origin'},403)
 const raw=await req.text()
 if(raw.length>65536)return invalid()
 let b
 try{b=JSON.parse(raw);if(!b||typeof b!=='object')return invalid()}catch{return invalid()}
 const rz=async(route,data)=>{
  const r=await fetch('https://api.razorpay.com/v1/'+route,{method:data?'POST':'GET',headers:{Authorization:'Basic '+btoa(e.RAZORPAY_KEY_ID+':'+e.RAZORPAY_KEY_SECRET),'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!r.ok)throw Error('gateway')
  return r.json()
 }
 const cookie=(t,ttl)=>json({ok:true},200,{'Set-Cookie':'__Host-si='+t+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+ttl})
 try{
  if(tg)return await telegram(db,e,b,json)
  await init(db)
  const token=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-si=([^;]+)/)?.[1]
  if(path==='/api/logout'){
   if(token)await db.prepare('UPDATE wallets SET session=NULL WHERE session=?').bind(await digest(token)).run()
   return cookie('',0)
  }
  if(path==='/api/login'){
   if(typeof b.code!=='string'||!/^si_[a-f0-9]{48}$/.test(b.code))return invalid()
   const owner=await digest(b.code),session=crypto.randomUUID()+crypto.randomUUID()
   const result=await db.prepare(b.create===true?
    'INSERT OR IGNORE INTO wallets(session,expires,owner) VALUES(?,unixepoch()+2592000,?)':
    'UPDATE wallets SET session=?,expires=unixepoch()+2592000 WHERE owner=?'
   ).bind(await digest(session),owner).run()
   if(!result.meta.changes)return json({error:'Wallet key not recognized or already registered'},401)
   return cookie(session,2592000)
  }
  if(path.startsWith('/api/admin-')||['shop','shop-buy','ticket','redeem','league','run-start','run-end','admin-find','admin-grant','google-nonce','google-login','profile','me','signout','daily-start','daily-finish','daily-board'].includes(path.slice(5))){
   const result=await player(db,path,b,req,e.GOOGLE_CLIENT_ID,json,ownerEmailHash,path==='/api/admin-connect'?()=>connect(db,e,b.support,json):botReady(e))
   if(path==='/api/daily-board')return await daily(db,path,b,null,json)
   if(typeof result!=='string')return result
   return await daily(db,path,b,result,json)
  }
  let uid=null
  if(!hook){
   if(!token)return json({error:'Sign in first'},401)
   uid=(await db.prepare('SELECT owner FROM wallets WHERE session=? AND expires>unixepoch()').bind(await digest(token)).first())?.owner
   if(!uid)return json({error:'Sign in again'},401)
  }
  const wallet=async()=>json(await readWallet(db,uid))
  if(path==='/api/wallet')return await wallet()
  if(path==='/api/unlock'){
   if(typeof b.item!=='string')return invalid()
   if(!await spend(db,uid,b.item))return json({error:'Invalid item or insufficient balance'},409)
   return await wallet()
  }
  if(!configured||(!hook&&!payments))return json({error:'Purchases unavailable'},503)
  if(path==='/api/create-order'){
   const amount=b.amount
   if(!Number.isInteger(amount)||!packs[amount])return invalid()
   const o=await rz('orders',{amount,currency:'INR',receipt:'si_'+crypto.randomUUID()})
   if(!/^order_[a-zA-Z0-9]+$/.test(o.id)||o.amount!==amount||o.currency!=='INR')return invalid()
   await db.prepare('INSERT INTO orders(id,owner,amount,credits) VALUES(?,?,?,?)').bind(o.id,uid,amount,packs[amount]).run()
   return json({order_id:o.id,key_id:e.RAZORPAY_KEY_ID,amount,currency:'INR'})
  }
  let oid,pid
  if(hook){
   if(!await valid(e.RAZORPAY_WEBHOOK_SECRET,raw,req.headers.get('x-razorpay-signature')))return invalid()
   if(b.event!=='payment.captured')return json({ignored:true})
   oid=b.payload?.payment?.entity?.order_id;pid=b.payload?.payment?.entity?.id
  }else if(path==='/api/verify-payment'){
   oid=b.razorpay_order_id;pid=b.razorpay_payment_id
  }else return invalid()
  if(typeof oid!=='string'||typeof pid!=='string'||!/^order_[a-zA-Z0-9]+$/.test(oid)||!/^pay_[a-zA-Z0-9]+$/.test(pid))return invalid()
  const order=await db.prepare('SELECT * FROM orders WHERE id=?').bind(oid).first()
  if(!order)return hook?json({ignored:true}):invalid()
  if(!hook&&(order.owner!==uid||!await valid(e.RAZORPAY_KEY_SECRET,order.id+'|'+pid,b.razorpay_signature)))return invalid()
  const p=await rz('payments/'+pid)
  if(p.id!==pid||p.order_id!==oid||p.currency!=='INR'||p.amount!==order.amount)return invalid()
  if(p.status!=='captured')return json({error:'Capture pending. Check your wallet before retrying.'},409)
  const result=await db.prepare('UPDATE orders SET payment=?,captured=unixepoch() WHERE id=? AND payment IS NULL').bind(pid,oid).run()
  if(!result.meta.changes&&(await db.prepare('SELECT payment FROM orders WHERE id=?').bind(oid).first())?.payment!==pid)return invalid()
  return json({success:true,credits:packs[p.amount]})
 }catch(err){return json({error:'Unable to confirm. Check wallet before retrying.'},502)}
}}

