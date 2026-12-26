import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,randomUUID} from 'node:crypto'
import worker from './worker.mjs'
const site='https://game.example'
const env={SUPABASE_URL:'https://demo.supabase.co',SUPABASE_PUBLISHABLE_KEY:'public',SUPABASE_SECRET_KEY:randomUUID(),RAZORPAY_KEY_ID:'rzp_live_mock',RAZORPAY_KEY_SECRET:randomUUID(),RAZORPAY_WEBHOOK_SECRET:randomUUID(),PAYMENTS:'live'}
function call(path,b={},headers={},e=env){
 return worker.fetch(new Request(site+'/api/'+path,{method:'POST',headers:{origin:site,'content-type':'application/json',cookie:'__Host-si=stub',...headers},body:JSON.stringify(b)}),e)
}
const mac=(s,b)=>createHmac('sha256',s).update(b).digest('hex')
test('unconfigured deployment is closed',async()=>{
 assert.deepEqual(await (await call('config',{}, {},{})).json(),{accounts:false,payments:false,ads:false})
 assert.equal((await call('create-order',{}, {},{})).status,503)
 assert.equal((await call('wallet',{}, {origin:'https://other.example'})).status,403)
 assert.equal((await call('wallet',{}, {cookie:''})).status,401)
})
test('orders, payment and webhook checks',async t=>{
 let order,paid=0,user='buyer',status='captured'
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
  const payload=JSON.parse(opt.body||'null')
  if(url.endsWith('/user'))return Response.json({id:user})
  if(url.endsWith('/orders'))return Response.json({...payload,id:'order_abc'})
  if(url.endsWith('/si_orders')){order=payload;return new Response(null,{status:201})}
  if(url.includes('si_orders?'))return Response.json([order])
  if(url.endsWith('/payments/pay_abc'))return Response.json({id:'pay_abc',amount:order.amount,status,currency:'INR',order_id:order.id})
  if(url.endsWith('/si_capture')){paid++;return Response.json(true)}
  throw Error('Unexpected request')
 })
 assert.equal((await call('create-order',{amount:99})).status,400)
 for(const amount of [2000,5000,10000,25000,80000]){
  const r=await call('create-order',{amount})
  assert.equal(r.status,200);assert.equal(order.amount,amount)
 }
 const b={razorpay_order_id:'order_abc',razorpay_payment_id:'pay_abc',razorpay_signature:mac(env.RAZORPAY_KEY_SECRET,'order_abc|pay_abc')}
 assert.equal((await call('verify-payment',{...b,razorpay_signature:'0'.repeat(64)})).status,400)
 user='someone';assert.equal((await call('verify-payment',b)).status,400)
 user='buyer';status='authorized';assert.equal((await call('verify-payment',b)).status,409)
 status='captured';assert.equal(paid,0)
 assert.equal((await (await call('verify-payment',b)).json()).credits,1120)
 const event={event:'payment.captured',payload:{payment:{entity:{order_id:'order_abc',id:'pay_abc'}}}}
 assert.equal((await call('webhook',event)).status,400)
 assert.equal((await call('webhook',event,{'x-razorpay-signature':mac(env.RAZORPAY_WEBHOOK_SECRET,JSON.stringify(event))})).status,200)
 assert.equal(paid,2)
})
