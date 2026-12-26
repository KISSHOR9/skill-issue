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
 const accounts=!!(e.SUPABASE_URL?.match(/^https:\/\/[a-z0-9]+\.supabase\.co$/)&&e.SUPABASE_PUBLISHABLE_KEY&&e.SUPABASE_SECRET_KEY)
 const payments=accounts&&e.PAYMENTS==='live'&&e.RAZORPAY_KEY_ID?.startsWith('rzp_live_')&&!!e.RAZORPAY_KEY_SECRET&&!!e.RAZORPAY_WEBHOOK_SECRET
 if(path==='/api/config')return json({accounts,payments:!!payments,ads:e.H5_APPROVED==='yes'})
 if(!accounts)return json({error:'Wallet unavailable'},503)
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return invalid()
 const hook=path==='/api/webhook'
 if(!hook&&req.headers.get('origin')!==url.origin)return json({error:'Invalid origin'},403)
 const raw=await req.text()
 if(raw.length>65536)return invalid()
 let b
 try{b=JSON.parse(raw);if(!b||typeof b!=='object')return invalid()}catch{return invalid()}
 const sb=async(route,body,token)=>{
  const auth=route.startsWith('auth/')
  const key=auth?e.SUPABASE_PUBLISHABLE_KEY:e.SUPABASE_SECRET_KEY
  const headers={apikey:key,'Content-Type':'application/json'}
  if(token)headers.Authorization='Bearer '+token
  const r=await fetch(e.SUPABASE_URL+'/'+route,{method:body?'POST':'GET',headers,body:JSON.stringify(body)})
  if(!r.ok)throw Error(auth?'auth':'db')
  const data=await r.text()
  return data?JSON.parse(data):null
 }
 const rz=async(route,data)=>{
  const r=await fetch('https://api.razorpay.com/v1/'+route,{method:data?'POST':'GET',headers:{Authorization:'Basic '+btoa(e.RAZORPAY_KEY_ID+':'+e.RAZORPAY_KEY_SECRET),'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!r.ok)throw Error('gateway')
  return r.json()
 }
 const cookie=(t,ttl)=>json({ok:true},200,{'Set-Cookie':'__Host-si='+t+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+ttl})
 try{
  if(path==='/api/logout')return cookie('',0)
  if(path==='/api/login'){
   if(typeof b.email!=='string'||b.email.length>254)return invalid()
   if(!b.code){await sb('auth/v1/otp',{email:b.email,create_user:true});return json({sent:true})}
   const session=await sb('auth/v1/verify',{email:b.email,token:b.code,type:'email'})
   if(!session.access_token)return invalid()
   return cookie(session.access_token,session.expires_in)
  }
  let uid=null
  if(!hook){
   const jwt=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-si=([^;]+)/)?.[1]
   if(!jwt)return json({error:'Sign in first'},401)
   uid=(await sb('auth/v1/user',undefined,jwt)).id
   if(!uid) return invalid()
  }
  const wallet=async()=>json((await sb('rest/v1/si_wallet?select=balance,items&owner=eq.'+uid))[0]||{balance:0,items:[]})
  if(path==='/api/wallet')return await wallet()
  if(path==='/api/unlock'){
   if(typeof b.item!=='string')return invalid()
   await sb('rest/v1/rpc/si_unlock',{uid,item:b.item})
   return await wallet()
  }
  if(!payments)return json({error:'Purchases unavailable'},503)
  if(path==='/api/create-order'){
   const amount=b.amount
   if(!Number.isInteger(amount)||!packs[amount])return invalid()
   const o=await rz('orders',{amount,currency:'INR',receipt:'si_'+crypto.randomUUID()})
   if(!/^order_[a-zA-Z0-9]+$/.test(o.id)||o.amount!==amount||o.currency!=='INR')return invalid()
   await sb('rest/v1/si_orders',{id:o.id,owner:uid,amount})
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
  const [order]=await sb('rest/v1/si_orders?select=id,owner,amount&id=eq.'+oid)
  if(!order)return hook?json({ignored:true}):invalid()
  if(!hook&&(order.owner!==uid||!await valid(e.RAZORPAY_KEY_SECRET,order.id+'|'+pid,b.razorpay_signature)))return invalid()
  const p=await rz('payments/'+pid)
  if(p.id!==pid||p.order_id!==oid||p.currency!=='INR'||p.amount!==order.amount)return invalid()
  if(p.status!=='captured')return json({error:'Capture pending. Check your wallet before retrying.'},409)
  await sb('rest/v1/rpc/si_capture',{oid,pid,paise:p.amount,uid})
  return json({success:true,credits:packs[p.amount]})
 }catch(err){return err.message==='auth'?json({error:'Sign in again or check your email code'},401):json({error:'Unable to confirm. Check wallet before retrying.'},502)}
}}
