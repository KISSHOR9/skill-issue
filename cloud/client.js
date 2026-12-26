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
 const label=()=>btn.textContent=wallet?.demo?'Demo · Exit':wallet?'Wallet '+wallet.balance+' · Sign out':'Wallet'
 label()
 btn.onclick=async()=>{
  if(h5Busy)return
  btn.disabled=true
  try{
   if(wallet?.demo)wallet=null
   else if(wallet){if(!confirm('You need your saved wallet key to sign in again. Sign out?'))return;await rpc('logout');wallet=null}
   else{
    const input=await walletDialog()
    if(!input)return
    if(input.demo)wallet={demo:true,balance:0,items:[]}
    else{await rpc('login',input);wallet=await rpc('wallet')}
   }
   label();render()
  }catch(err){alert(err.message)}
  finally{btn.disabled=false}
 }
 return label
}
function walletDialog(){
 return new Promise(resolve=>{
  const box=document.createElement('dialog')
  box.style.cssText='margin:auto;width:min(92vw,420px);max-height:90dvh;overflow:auto;border:1px solid #665135;background:#161412;color:#fff4df;border-radius:18px;padding:18px;font:15px/1.45 system-ui'
  box.innerHTML='<form style="display:grid;gap:12px"><b style="font-size:21px">Coward Wallet</b><p>Purchased credits follow your wallet. Earned credits stay on this device.</p><input aria-label="Wallet key" placeholder="Paste saved wallet key" autocomplete="off" spellcheck="false" type="password" style="font:16px monospace;border:1px solid #806b49;padding:10px;width:100%;border-radius:8px"><small role="status">Signing in ends your other session.</small><button style="background:#ffd36b;color:#17130c;font-weight:bold">Sign in</button><button type="button">Create a wallet</button><button type="button">Cancel</button></form>'
  const [submit,make,cancel]=box.querySelectorAll('button'),field=box.querySelector('input'),msg=box.querySelector('small')
  for(const b of [submit,make,cancel])b.style.cssText+=';padding:10px;border-radius:10px;border:1px solid #73654c'
  // Public sample profile. No credentials or account access.
  const demo=document.createElement('button')
  demo.type='button';demo.textContent='Demo login';demo.style.cssText=cancel.style.cssText
  cancel.before(demo)
  const user=document.createElement('input')
  user.placeholder='Demo username';user.style.cssText=field.style.cssText;user.autocomplete='off'
  demo.onclick=()=>{
   field.before(user);field.placeholder='Demo password';field.setAttribute('aria-label','Demo password')
   make.hidden=demo.hidden=true
   msg.textContent='Public checkout preview only. No payments or wallet access.'
   user.focus()
  }
  let code='',result=null
  make.onclick=async()=>{
   demo.remove()
   if(!code){
    code='si_'+Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('')
    field.type='text';field.value=code;field.readOnly=true
    msg.textContent='Save this private key in a password manager. No recovery if lost. Never share it.'
    submit.textContent='I saved my key · Activate wallet'
    make.textContent='Copy private key'
   }else{
    try{await navigator.clipboard.writeText(code);make.textContent='Copied'}catch{field.select()}
   }
  }
  cancel.onclick=()=>box.close()
  box.querySelector('form').onsubmit=event=>{
   event.preventDefault()
   if(user.isConnected){
    if(user.value.trim()!=='reviewer'||field.value!=='PreviewOnly2026'){msg.textContent='Check demo details';return}
    result={demo:true};box.close();return
   }
   if(!/^si_[a-f0-9]{48}$/.test(field.value.trim())){msg.textContent='Check your wallet key.';return}
   result={code:code||field.value.trim(),create:!!code};box.close()
  }
  box.onclose=()=>{box.remove();resolve(result)}
  document.body.appendChild(box);box.showModal()
 })
}
