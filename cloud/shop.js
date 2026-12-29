async function openDrops(local){
 try{arcPlayer=(await rpc('me')).player}catch{}
 const box=document.createElement('dialog')
 box.className='dropShop'
 box.innerHTML='<header><strong>Airdrops</strong><button>Close</button></header><p></p><form><input placeholder="Paste your one-time code" required maxlength="140"><button>Redeem</button></form><output></output><section></section><button class="legacy">Device credits & wallet</button>'
 const get=s=>box.querySelector(s),tell=t=>get('output').textContent=t
 get('header button').onclick=()=>box.close()
 get('.legacy').onclick=()=>{box.close();openCredits(local)}
 box.onclose=()=>box.remove()
 document.body.append(box);box.showModal()
 get('p').textContent='Device · '+local+' credits     /     Account · '+(arcPlayer?.credits||0)+' credits'
 get('form').onsubmit=async e=>{
  e.preventDefault()
  try{await rpc('redeem',{code:get('input').value});alert('Airdrop claimed!');location.reload()}catch(err){tell(err.message)}
 }
 try{
  const data=await rpc('shop')
  if(!data.ready)tell('Telegram checkout offline. You can still redeem a paid code.')
  else if(!data.offers.length)tell('No active drops yet.')
  for(const d of data.offers){
   const card=document.createElement('article'),button=document.createElement('button')
   button.textContent='Telegram · '+d.price+' Stars'
   button.disabled=!data.ready
   button.onclick=async()=>{
    button.disabled=true
    try{const {url}=await rpc('ticket',{id:d.id});location.assign(url)}
    catch(e){tell(e.message);button.disabled=false}
   }
   card.append(d.name+' · '+d.credits+' credits '+d.items.map(id=>Oe(id).name).join(' · '),button)
   get('section').append(card)
  }
 }catch(e){tell(e.message)}
}
