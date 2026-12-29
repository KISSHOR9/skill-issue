import {digest} from './d1.mjs'
export const configured=e=>!!(e.BOT_TOKEN&&e.BOT_WEBHOOK_SECRET?.length>=32&&e.CODE_SECRET?.length>=32&&e.BOT_SUPPORT)
export async function telegram(db,e,b,json){
 const ok=()=>json({ok:true})
 async function call(method,data){
  const res=await fetch('https://api.telegram.org/bot'+e.BOT_TOKEN+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!res.ok||!(await res.json()).ok)throw Error('Telegram unavailable')
 }
 const m=b.message,c=b.pre_checkout_query,p=m?.successful_payment
 if(!c&&m?.chat?.type!=='private')return ok()
 const buyer=String(c?.from?.id??m.from.id),send=text=>call('sendMessage',{chat_id:buyer,text})
 const cmd=m?.text?.match(/^\/(start|accept) ([a-f0-9-]{36})$/)
 const id=(p||c)?.invoice_payload||cmd?.[2]
 if(!id){
  if(m?.text==='/orders'){
   const orders=await db.prepare('SELECT id FROM tickets WHERE buyer=? AND charge IS NOT NULL AND claim IS NULL ORDER BY rowid DESC LIMIT 10').bind(buyer).all()
   await send(orders.results.map(x=>'https://t.me/skillissuegamebot?start='+x.id).join('\n')||'No unclaimed payments. Open Skill Issue → Drops to start.')
   return ok()
  }
  if(m?.text==='/start'||m?.text==='/help'){
   await call('sendMessage',{chat_id:buyer,text:'Skill Issue • Sign in, open Drops and select an offer. Check your UID before paying in Stars. Paste the paid code into Drops → Redeem.\n/orders — Recover paid codes\n/paysupport — Payment help',reply_markup:{inline_keyboard:[[{text:'Open Skill Issue',url:'https://skillissue-rage.vercel.app/'}]]}})
   return ok()
  }
  if(m?.text?.startsWith('/'))await send('Open Skill Issue → Drops. Digital items are linked to your UID. Duplicate skins do not stack. Support and refunds: '+e.BOT_SUPPORT)
  return ok()
 }
 const r=await db.prepare('SELECT t.*,d.name,d.price,d.active,l.id+10000000 uid FROM tickets t JOIN drops d ON d.id=t.offer JOIN league l ON l.owner=t.owner WHERE t.id=?').bind(id).first()
 const valid=r&&r.buyer===buyer&&(p||c)?.currency==='XTR'&&(p||c)?.total_amount===r.price
 if(c){
  const allowed=!!(valid&&r.active&&!r.charge&&!await db.prepare('SELECT 1 FROM bans WHERE owner=?').bind(r.owner).first())
  await call('answerPreCheckoutQuery',{pre_checkout_query_id:c.id,ok:allowed,...(allowed?{}:{error_message:'Open a new game order.'})})
  return ok()
 }
 if(p||r?.charge){
  if(p&&(!valid||!p.telegram_payment_charge_id))return json({error:'Payment mismatch'},409)
  if(r?.buyer!==buyer)return ok()
  const charge=p?.telegram_payment_charge_id||r.charge
  const token=await digest(e.CODE_SECRET+'|'+id+'|'+charge)
  const words='sky mint moon nova jet mist beam sun ivy fox ice star gem wave rose lily'.split(' ')
  const code=[...token.slice(0,3)].map(x=>words[parseInt(x,16)]).join('-')+'-'+token.slice(3,27).match(/.{6}/g).join('-')
  if(!r.charge)await db.prepare('UPDATE tickets SET charge=?,code=? WHERE id=? AND charge IS NULL').bind(charge,await digest(code),id).run()
  const saved=await db.prepare('SELECT charge,claim FROM tickets WHERE id=?').bind(id).first()
  if(saved.charge!==charge)return json({error:'Charge conflict'},409)
  await send(saved.claim?'Already redeemed.':'UID '+r.uid+' · Paste in Game → Drops → Redeem\n'+code)
  return ok()
 }
 if(!r?.active||r.buyer&&r.buyer!==buyer){await send('Order unavailable. Reopen Drops.');return ok()}
 if(cmd?.[1]==='start')await send(r.name+' · '+r.price+' Stars · UID '+r.uid+'\nOne code for this UID only. Duplicate skins do not stack. Payment support and refunds: '+e.BOT_SUPPORT+'\nAccept these terms and open your invoice by sending:\n/accept '+id)
 if(cmd?.[1]==='accept'){
  const claim=await db.prepare('UPDATE tickets SET buyer=? WHERE id=? AND buyer IS NULL AND charge IS NULL').bind(buyer,id).run()
  if(claim.meta.changes)await call('sendInvoice',{chat_id:buyer,title:r.name,description:'Skill Issue · UID '+r.uid,payload:id,currency:'XTR',provider_token:'',start_parameter:id,prices:[{label:r.name,amount:r.price}]})
  else await send('Use the existing invoice or start another order.')
 }
 return ok()
}

export async function settings(db,e){
 if(!e.BOT_TOKEN||configured(e))return e
 await db.prepare('CREATE TABLE IF NOT EXISTS bot_config(id INTEGER PRIMARY KEY,hook TEXT,seed TEXT,support TEXT,stamp TEXT)').run()
 const r=await db.prepare('SELECT * FROM bot_config WHERE id=1').first()
 if(!r||r.stamp!==await digest(e.BOT_TOKEN))return e
 return {...e,BOT_WEBHOOK_SECRET:r.hook,CODE_SECRET:r.seed,BOT_SUPPORT:r.support}
}
export async function connect(db,e,support,json){
 if(!e.BOT_TOKEN)return json({error:'Set BOT_TOKEN in Worker secrets first'},503)
 if(typeof support!=='string'||!/^(@\w{5,32}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(support)||support.length>100)return json({error:'Enter a public support contact'},400)
 const call=async(method,data={})=>{
  const r=await fetch('https://api.telegram.org/bot'+e.BOT_TOKEN+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  const j=await r.json()
  if(!j.ok)throw Error('Telegram rejected request')
  return j.result
 }
 if((await call('getMe')).username?.toLowerCase()!=='skillissuegamebot')return json({error:'Wrong bot'},400)
 const url='https://skill-issue.cherukupallykishor.workers.dev/api/telegram'
 const old=await call('getWebhookInfo')
 if(old.url&&old.url!==url)return json({error:'Bot already connected elsewhere'},409)
 const hook=e.BOT_WEBHOOK_SECRET||crypto.randomUUID()
 await call('setWebhook',{url,secret_token:hook,allowed_updates:['message','pre_checkout_query']})
 await db.prepare('INSERT INTO bot_config VALUES(1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET hook=excluded.hook,support=excluded.support,stamp=excluded.stamp').bind(hook,e.CODE_SECRET||crypto.randomUUID(),support,await digest(e.BOT_TOKEN)).run()
 return json({ok:true})
}
