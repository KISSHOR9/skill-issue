const test=require('node:test'),assert=require('node:assert/strict')
const {createHmac,randomBytes}=require('node:crypto')
const checkout=require('../lib/checkout')
process.env.RAZORPAY_KEY_ID='rzp_test_mock'
const secret=process.env.RAZORPAY_KEY_SECRET=randomBytes(24).toString('hex')
let amount,status='captured'
const mock=()=>({orders:{create:async data=>({...data,id:'order_123'})},payments:{fetch:async id=>({id,amount,status,order_id:'order_123',currency:'INR'})}})
async function run(action,body,cookie='',client=mock){
 const res={setHeader(k,v){if(k==='Set-Cookie')this.cookie=v.split(';')[0]},status(n){this.code=n;return this},json(data){this.data=data;return this}}
 return checkout(action,client)({method:'POST',headers:{cookie,'content-type':'application/json'},body},res)
}
test('order, signature, capture and pack totals',async()=>{
 for(const [price,credits] of [[20,20],[50,55],[100,120],[250,340],[800,1120]]){
  amount=price*100
  const {cookie,code,data}=await run('create',{amount})
  assert.equal(code,200);assert.equal(data.amount,amount)
  const body={razorpay_order_id:data.order_id,razorpay_payment_id:'pay_1',razorpay_signature:createHmac('sha256',secret).update('order_123|pay_1').digest('hex')}
  assert.deepEqual((await run('verify',body,cookie)).data,{success:true,test:true,credits})
  for(const invalid of [{},{...body,razorpay_signature:'0'.repeat(64)},{...body,razorpay_order_id:'order_2'}])assert.equal((await run('verify',invalid,cookie)).code,400)
  assert.equal((await run('verify',body)).code,400)
  status='authorized';assert.equal((await run('verify',body,cookie)).code,409);status='captured'
  amount++;assert.equal((await run('verify',body,cookie)).code,400)
 }
})
test('invalid price and gateway errors',async()=>{
 for(const amount of [99,100,2001,'2000',null])assert.equal((await run('create',{amount})).code,400)
 for(const statusCode of [401,500])assert.equal((await run('create',{amount:2000},'',()=>{throw {statusCode}})).code,statusCode)
})
