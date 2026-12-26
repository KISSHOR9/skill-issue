const {randomUUID,createHmac,timingSafeEqual}=require('node:crypto')
const packs=new Map([[2000,20],[5000,55],[10000,120],[25000,340],[80000,1120]])
const sign=(secret,data)=>createHmac('sha256',secret).update(data).digest('hex')
function matches(expected,actual){
 return typeof actual==='string' && /^[a-f0-9]{64}$/.test(actual) &&
  timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(actual,'hex'))
}
function checkout(action,makeClient=options=>new (require('razorpay'))(options)){
 return async function handler(req,res){
  res.setHeader('Cache-Control','no-store')
  const fail=(status,error)=>res.status(status).json({error})
  if(req.method!=='POST'){res.setHeader('Allow','POST');return fail(405,'POST required')}
  if(req.headers['sec-fetch-site']==='cross-site')return fail(403,'Invalid origin')
  if(req.headers['content-type']?.split(';')[0]!=='application/json')return fail(400,'Expected JSON')
  if(process.env.VERCEL_ENV==='production')return fail(503,'Purchases unavailable')
  const {RAZORPAY_KEY_ID:key_id,RAZORPAY_KEY_SECRET:key_secret}=process.env
  if(!key_id?.startsWith('rzp_test_')||!key_secret)return fail(503,'Test checkout unavailable')
  const {amount,razorpay_order_id:order,razorpay_payment_id:payment,razorpay_signature:sig}=req.body||{}
  try{
   if(action==='create'){
    if(!Number.isSafeInteger(amount)||amount<100||!packs.has(amount))return fail(400,'Invalid credit pack')
    const client=makeClient({key_id,key_secret})
    const result=await client.orders.create({amount,currency:'INR',receipt:'cc_'+randomUUID()})
    if(!/^order_[A-Za-z0-9]+$/.test(result.id)||Number(result.amount)!==amount||result.currency!=='INR')return fail(500,'Invalid order response')
    const token=result.id+'.'+amount
    res.setHeader('Set-Cookie','__Host-cc='+token+'.'+sign(key_secret,'checkout:'+token)+'; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age=1800')
    return res.status(200).json({order_id:result.id,amount,currency:'INR',key_id})
   }
   const [id,price,proof]=(req.headers.cookie?.match(/(?:^|;\s*)__Host-cc=([^;]+)/)?.[1]||'').split('.')
   if(typeof payment!=='string'||!/^pay_[a-zA-Z0-9]+$/.test(payment)||!id||order!==id||
      !packs.has(Number(price))||!matches(sign(key_secret,'checkout:'+id+'.'+price),proof)||
      !matches(sign(key_secret,id+'|'+payment),sig))return fail(400,'Invalid or expired payment')
   const record=await makeClient({key_id,key_secret}).payments.fetch(payment)
   if(record.id!==payment||record.order_id!==id||record.currency!=='INR'||Number(record.amount)!==Number(price))return fail(400,'Payment details mismatch')
   if(record.status!=='captured')return fail(409,'Payment not captured yet')
   res.setHeader('Set-Cookie','__Host-cc=; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age=0')
   return res.status(200).json({success:true,test:true,credits:packs.get(Number(price))})
  }catch(error){
   return Number(error?.statusCode)===401?fail(401,'Razorpay authentication failed'):fail(500,'Razorpay request failed')
  }
 }
}
module.exports=checkout
