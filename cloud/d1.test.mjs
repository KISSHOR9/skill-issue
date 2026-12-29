import {DatabaseSync} from 'node:sqlite'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,randomBytes} from 'node:crypto'
import worker from './worker.mjs'
const sql=new DatabaseSync(':memory:')
const DB={prepare(q){
 let args=[]
 function execute(method){
  const stmt=sql.prepare(q)
  return /\?1/.test(q)?stmt[method](Object.fromEntries(args.map((v,i)=>['?'+(i+1),v]))):stmt[method](...args)
 }
 return {isRead:/^SELECT/i.test(q),bind(...v){args=v;return this},async run(){return {meta:execute('run')}},async all(){return {results:execute('all')}},async first(){return execute('get')}}
},batch:xs=>Promise.all(xs.map(x=>x.isRead?x.all():x.run()))}
const env={DB,RAZORPAY_KEY_ID:'rzp_live_mock',RAZORPAY_KEY_SECRET:crypto.randomUUID(),RAZORPAY_WEBHOOK_SECRET:crypto.randomUUID(),PAYMENTS:'live'}
const origin='https://example.org'
let cookie=''
const send=(route,body={},headers={})=>worker.fetch(new Request(origin+'/api/'+route,{method:'POST',headers:{origin,cookie,'Content-Type':'application/json',...headers},body:JSON.stringify(body)}),env)
const sign=(key,b)=>createHmac('sha256',key).update(b).digest('hex')
test('D1 wallet sessions, capture, replay and spending',async t=>{
 let amount,status='captured'
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
  if(url.endsWith('/orders')){
   amount=JSON.parse(opt.body).amount
   return Response.json({id:'order_'+amount,amount,currency:'INR'})
  }
  return Response.json({id:'pay_abc',amount,status,currency:'INR',order_id:'order_'+amount})
 })
 const code='si_'+randomBytes(24).toString('hex')
 assert.equal((await send('wallet')).status,401)
 assert.equal((await send('login',{code})).status,401)
 const login=async create=>{
  let r=await send('login',{code,create})
  assert.equal(r.status,200)
  cookie=r.headers.get('set-cookie').split(';')[0]
 }
 await login(true)
 assert.equal((await send('create-order',{amount:1})).status,400)
 for(const price of [80000,25000,10000,5000,2000])assert.equal((await send('create-order',{amount:price})).status,200)
 const b={razorpay_order_id:'order_2000',razorpay_payment_id:'pay_abc',razorpay_signature:sign(env.RAZORPAY_KEY_SECRET,'order_2000|pay_abc')}
 assert.equal((await send('verify-payment',{...b,razorpay_signature:'0'.repeat(64)})).status,400)
 status='authorized';assert.equal((await send('verify-payment',b)).status,409);status='captured'
 assert.equal((await send('verify-payment',b)).status,200)
 const event={event:'payment.captured',payload:{payment:{entity:{id:'pay_abc',order_id:'order_2000'}}}}
 assert.equal((await send('webhook',event)).status,400)
 assert.equal((await send('webhook',event,{'x-razorpay-signature':sign(env.RAZORPAY_WEBHOOK_SECRET,JSON.stringify(event))})).status,200)
 assert.equal((await (await send('wallet')).json()).balance,20)
 for(let i=0;i<2;i++)assert.equal((await send('unlock',{item:'skip:1'})).status,200)
 assert.equal((await send('unlock',{item:'robot'})).status,409)
 await send('logout');assert.equal((await send('wallet')).status,401)
 await login(false)
 assert.deepEqual(await (await send('wallet')).json(),{balance:12,items:['skip:1']})
})
test('daily scores are scoped, replay safe and keep the lowest count',async t=>{
 cookie=''
 const {day}=await (await send('daily-board')).json()
 assert.equal((await send('daily-start',{day})).status,401)
 cookie=(await send('login',{code:'si_'+randomBytes(24).toString('hex'),create:true})).headers.get('set-cookie').split(';')[0]
 assert.equal((await send('daily-start',{day})).status,401)
 const challenge=await send('google-nonce')
 const {nonce}=await challenge.json()
 cookie=challenge.headers.get('set-cookie').split(';')[0]
 env.GOOGLE_CLIENT_ID='test-client'
 const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',hash:'SHA-256',modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},true,['sign','verify'])
 const key=await crypto.subtle.exportKey('jwk',pair.publicKey)
 t.mock.method(globalThis,'fetch',async()=>Response.json({keys:[{...key,kid:'fixture'}]}))
 const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
 const input=enc({alg:'RS256',kid:'fixture'})+'.'+enc({nonce,aud:env.GOOGLE_CLIENT_ID,iss:'https://accounts.google.com',sub:'private-id',exp:Date.now()/1000+300})
 const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,Buffer.from(input))
 assert.equal((await send('google-login',{credential:input+'.AA'})).status,401)
 const login=await send('google-login',{credential:input+'.'+Buffer.from(sig).toString('base64url')})
 assert.equal(login.status,200)
 cookie=login.headers.get('set-cookie').split(';')[0]
 assert.equal((await send('daily-start',{day})).status,403)
 assert.equal((await send('profile',{name:'Test',avatar:65})).status,400)
 assert.equal((await send('profile',{name:'Test',avatar:64})).status,200)
 for(const deaths of [4,8,2]){
  const {nonce}=await (await send('daily-start',{day})).json()
  const finish=d=>send('daily-finish',{day,nonce,deaths:d})
  assert.equal((await finish(deaths)).status,409)
  sql.exec('UPDATE daily_runs SET started=started-20')
  assert.equal((await finish(-1)).status,400)
  assert.equal((await finish(deaths)).status,200)
  assert.equal((await finish(deaths)).status,409)
 }
 const {results}=await (await send('daily-board')).json()
 assert.deepEqual(results,[{alias:results[0].alias,best:2,name:'Test',avatar:64}])
 // Exercise the actual signed Google login with a synthetic owner policy.
 const {player}=await import('./profile.mjs')
 const {digest}=await import('./d1.mjs')
 async function checkRole(email,verified,expected){
  const challenge=await send('google-nonce')
  const {nonce}=await challenge.json()
  const body=enc({alg:'RS256',kid:'fixture'})+'.'+enc({nonce,aud:env.GOOGLE_CLIENT_ID,iss:'https://accounts.google.com',sub:'role-fixture',email,email_verified:verified,exp:Date.now()/1000+300})
  const signature=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,Buffer.from(body))
  const request=new Request(origin,{headers:{cookie:challenge.headers.get('set-cookie').split(';')[0]}})
  const login=await player(DB,'/api/google-login',{credential:body+'.'+Buffer.from(signature).toString('base64url')},request,env.GOOGLE_CLIENT_ID,(data,status,headers)=>Response.json(data,{status,headers}),await digest('owner@example.org'))
  cookie=login.headers.get('set-cookie').split(';')[0]
  assert.equal((await (await send('me')).json()).player.admin,expected)
 }
 await checkRole('owner@example.org',false,false)
 await checkRole('OWNER@example.org',true,true)
 await checkRole('other@example.org',true,false)

})
test('Vercel origin reaches the Worker but unknown origins cannot post',async()=>{
 const route='google-nonce'
 assert.equal((await send(route,{},{origin:'https://skillissue-rage.vercel.app'})).status,200)
 assert.equal((await send(route,{},{origin:'https://evil.example'})).status,403)
})

test('UID stability, campaign ranking, duplicate clears and owner-only manual grants',async()=>{
 const {digest}=await import('./d1.mjs')
 async function login(n){
  const key='fixture-'+n,session=await digest(key)
  sql.prepare('INSERT INTO players(owner,name,avatar,session,expires) VALUES(?,?,1,?,unixepoch()+3600)').run(key,'Test'+n,session)
  sql.prepare('INSERT INTO league(owner) VALUES(?)').run(key)
  cookie='__Host-player='+key
  return (await (await send('me')).json()).player.uid
 }
 async function play(level,event){
  const {nonce}=await (await send('run-start',{level})).json()
  if(event==='clear')assert.equal((await send('run-end',{nonce,event})).status,409)
  sql.prepare('UPDATE league SET started=started-15 WHERE nonce=?').run(nonce)
  assert.equal((await send('run-end',{nonce,event})).status,200)
  assert.equal((await send('run-end',{nonce,event})).status,409)
 }
 const a=await login(1)
 await play(1,'death')
 await play(1,'clear')
 await play(1,'clear')
 const b=await login(2)
 await play(1,'clear')
 const c=await login(3)
 await play(1,'death')
 await play(1,'clear')
 await play(2,'clear')
 const board=(await (await send('league')).json()).results
 assert.deepEqual(board.map(r=>r.uid),[c,b,a])
 assert.equal(board[2].clears,1)
 assert.equal((await (await send('me')).json()).player.uid,c)
 const grant={uid:a,item:'studio-7'}
 assert.equal((await send('admin-grant',grant)).status,403)
 sql.prepare('UPDATE league SET admin_session=? WHERE owner=?').run(await digest('fixture-3'),'fixture-3')
 assert.equal((await send('admin-grant',grant)).status,200)
 assert.equal((await send('admin-grant',grant)).status,409)
 cookie='__Host-player=fixture-1'
 assert.deepEqual((await (await send('me')).json()).player.items,['studio-7'])
 assert.equal((await send('admin-find',{uid:b})).status,403)
})
test('admin controls, shop and single-use Telegram delivery',async t=>{
 const as=n=>cookie='__Host-player=fixture-'+n
 const uid=sql.prepare("select id+10000000 uid from league where owner='fixture-2'").get().uid
 as(2)
 assert.equal((await send('admin-list')).status,403)
 as(3)
 const credit={uid,amount:2000,request:crypto.randomUUID()}
 for(let i=0;i<2;i++)assert.deepEqual(await (await send('admin-credit',credit)).json(),{ok:true,uid,credits:2000,added:i===0})
 assert.equal((await send('admin-credit',{...credit,amount:99})).status,409)
 assert.equal((await send('admin-ban',{uid})).status,200)
 assert.ok((await (await send('admin-list')).json()).users.find(x=>x.uid===uid).banned)
 assert.equal((await send('admin-unban',{uid})).status,200)
 assert.equal((await send('admin-drop',{name:'Sky',price:50,credits:400,items:['studio-2']})).status,200)
 as(2)
 const cart={item:'studio-1',price:1500}
 assert.equal((await send('shop-buy',cart)).status,200)
 assert.equal((await send('shop-buy',cart)).status,409)
 const {id}= (await (await send('shop')).json()).offers[0]
 assert.equal((await send('ticket',{id})).status,503)
 Object.assign(env,{BOT_TOKEN:'fake',BOT_WEBHOOK_SECRET:crypto.randomUUID(),CODE_SECRET:crypto.randomUUID(),BOT_SUPPORT:'mock'})
 const calls=[]
 t.mock.method(globalThis,'fetch',async(url,opt)=>{calls.push(JSON.parse(opt.body));return Response.json({ok:true})})
 const key=new URL((await (await send('ticket',{id})).json()).url).searchParams.get('start')
 const tg=b=>send('telegram',b,{'X-Telegram-Bot-Api-Secret-Token':env.BOT_WEBHOOK_SECRET})
 const from={id:7},chat={type:'private'}
 assert.equal((await send('telegram')).status,403)
 await tg({message:{chat,from,text:'/accept '+key}})
 assert.equal(calls.at(-1).payload,key)
 const pay={invoice_payload:key,total_amount:50,currency:'XTR',telegram_payment_charge_id:'charge'}
 await tg({pre_checkout_query:{...pay,from,id:'pre'}})
 assert.equal(calls.at(-1).ok,true)
 assert.equal((await tg({message:{chat,from,successful_payment:{...pay,total_amount:1}}})).status,409)
 for(let i=0;i<2;i++)await tg({message:{chat,from,successful_payment:pay}})
 const code=calls.at(-1).text.split('\n').pop()
 await tg({message:{chat,from,text:'/orders'}})
 assert.ok(calls.at(-1).text.includes(key))
 as(1)
 assert.equal((await send('redeem',{code})).status,409)
 as(2)
 assert.equal((await send('redeem',{code})).status,200)
 assert.equal((await send('redeem',{code})).status,409)
 const p=(await (await send('me')).json()).player
 assert.equal(p.credits,900)
 assert.ok(p.items.includes('studio-2'))
 as(3)
 assert.equal((await send('admin-delete',{uid})).status,400)
 assert.equal((await send('admin-delete',{uid,confirm:String(uid)})).status,200)
})
