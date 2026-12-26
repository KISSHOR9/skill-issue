const location={hostname:'localhost'}
const test=require('node:test'),assert=require('node:assert/strict')
const page=require('node:fs').readFileSync('public/index.html','utf8')
const shop=page.slice(page.indexOf('const creditPacks='),page.indexOf('\n}',page.indexOf('function openCredits('))+2)
for(const outcome of ['dismiss','failed','verified','rejected'])test('checkout '+outcome,async()=>{
 let options,fail,modal
 const nodes={},el=()=>({children:[],dataset:{},setAttribute(){},appendChild(x){this.children.push(x)},querySelector(q){return nodes[q]??=el()},showModal(){this.open=true},addEventListener(){},focus(){},close(){this.open=false;this.onclose()}})
 const document={body:el(),getElementById:el,createElement:el}
 const window={Razorpay:class{constructor(o){options=o}on(k,f){fail=f}open(){}close(){options.modal.ondismiss()}}}
 const fetch=async path=>({ok:true,json:async()=>path.includes('create')?{order_id:'order_a',key_id:'rzp_test_mock',amount:2000,currency:'INR'}:{success:outcome==='verified',test:true,credits:20}})
 let h5Busy=false
 eval(shop+';openCredits(0)')
 modal=document.body.children[0]
 nodes['.cc-next'].onclick();await nodes['.cc-next'].onclick()
 assert.equal(options.order_id,'order_a');assert.equal(modal.open,false)
 if(outcome==='dismiss')options.modal.ondismiss()
 else if(outcome==='failed')fail()
 else await options.handler({razorpay_order_id:'order_a'})
 assert.equal(modal.open,true);assert.equal(h5Busy,false)
 assert.match(nodes['.cc-bottom div'].textContent,({dismiss:/cancelled/,failed:/failed/,verified:/verified/,rejected:/Verification failed/})[outcome])
})
