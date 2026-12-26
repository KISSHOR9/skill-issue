const cloud=await fetch('/api/config').then(r=>r.json()).catch(()=>({}))
let wallet=null,spending=false
async function rpc(route,data={}){
 const res=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)})
 const reply=await res.json()
 if(!res.ok)throw Error(reply.error||'Request failed')
 return reply
}
if(cloud.accounts)wallet=await rpc('wallet').catch(()=>null)
function canUse(local,price,item){
 return local>=price||wallet?.balance>=price||wallet?.items.includes(item)
}
async function debit(item,price,local){
 if(wallet?.items.includes(item))return 0
 if(local>=price)return price
 if(!wallet||wallet.balance<price||spending)return null
 if(!confirm('Spend '+price+' purchased credits on '+item+'?'))return null
 spending=true
 try{wallet=await rpc('unlock',{item});return 0}
 catch{alert('Check your wallet or sign in again.');return null}
 finally{spending=false}
}
function accountButton(modal,render){
 const btn=document.createElement('button')
 btn.style.cssText='width:auto;padding:4px 8px;font:600 12px system-ui;color:#ffd36b'
 btn.type='button'
 modal.querySelector('header').insertBefore(btn,modal.querySelector('header span'))
 const label=()=>btn.textContent=wallet?'Wallet '+wallet.balance+' · Sign out':'Sign in'
 label()
 btn.onclick=async()=>{
  if(h5Busy)return
  btn.disabled=true
  try{
   if(wallet){await rpc('logout');wallet=null}
   else{
    const email=prompt('Enter your email to sign in or create a wallet')?.trim()
    if(!email)return
    await rpc('login',{email})
    const code=prompt('Enter the sign-in code sent to your email')?.trim()
    if(!code)return
    await rpc('login',{email,code})
    wallet=await rpc('wallet')
   }
   label();render()
  }catch(err){alert(err.message)}
  finally{btn.disabled=false}
 }
 return label
}
