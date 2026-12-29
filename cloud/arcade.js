let arcRun=null,arcPosting=null
const arcDay=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
const arcDuel=/^#duel=(\d{4}-\d\d-\d\d)\.(\d{1,5})$/.exec(location.hash)
function arcFinish(save,update){
 const {day,nonce,deaths}=arcRun
 Wr('si-deaths-'+day,'0')
 arcRun=null
 if(day!==arcDay())return
 const prev=save.dailyBest
 update({dailyBest:{day,deaths:prev?.day===day?Math.min(prev.deaths,deaths):deaths}})
 arcPosting=nonce?rpc('daily-finish',{day,nonce,deaths}).catch(()=>({error:true})):null
}
function ArcHub({save,update,close,play}){
 const el=_.createElement,day=arcDay(),best=save.dailyBest?.day===day?save.dailyBest.deaths:null
 const [rows,setRows]=_.useState(null),[msg,tell]=_.useState(''),[busy,wait]=_.useState(false)
 const [mine,mark]=_.useState(null)
 const [editing,edit]=_.useState(false)
 _.useEffect(()=>{
  let alive=true
  ;(async()=>{
   const result=await arcPosting
   if(!alive)return
   if(result?.error)tell('Saved locally. Score upload failed.')
   if(result?.alias)mark(result.alias)
   try{const data=await rpc('daily-board');if(alive)setRows(data.results??false)}
   catch{if(alive)setRows(false)}
  })()
  return ()=>{alive=false}
 },[])
 async function start(){
  if(busy)return
  wait(true)
  const ticket=arcPlayer?.name?await rpc('daily-start',{day}).catch(()=>null):null
  if(arcPlayer?.name&&!ticket){wait(false);tell('Ranked play unavailable. Check your connection or sign in again.');return}
  if(day!==arcDay()){wait(false);tell('New course! Reopen Daily.');return}
  arcRun={day,seed:Date.parse(day)/86400000,deaths:Number(Ur('si-deaths-'+day))||0,nonce:ticket?.nonce}
  arcPosting=null
  play()
 }
 async function share(){
  const url=location.origin+location.pathname+'#duel='+day+'.'+best
  try{
   if(navigator.share)await navigator.share({title:'Skill Issue',text:'Beat my '+best+' deaths before midnight IST!',url})
   else {await navigator.clipboard.writeText(url);tell('Duel link copied!')}
  }catch(e){if(e.name!=='AbortError')tell(url)}
 }
 const btn=(label,fn,disabled=false)=>el('button',{onClick:fn,disabled:busy||disabled},label)
 if(editing)return el(ArcProfile,{done:()=>edit(false)})
 const claimed=save.dailyGift===day,target=Number(arcDuel?.[2])
 return el('section',{className:'arcHub','aria-label':'Daily challenge'},
  el('header',null,el('strong',null,'DAILY MELTDOWN'),btn(arcPlayer?.name||'Profile · Google',()=>edit(true)),btn('Close ×',close)),
  el('div',null,
   el('article',null,el('small',null,day+' · Resets midnight IST'),
    el('h2',null,best===null?'Fewest deaths wins':best+' deaths · personal best'),
    arcDuel&&el('p',null,arcDuel[1]!==day?'Duel expired. Start a fresh one.':'Friend · '+target+' deaths '+(best===null?'':best===target?'• Draw':best<target?'• You win!':'• Try again')),
    el('p',null,'Same traps for everyone. No skips or revives.'),
    btn(busy?'Loading…':'Start challenge',start),
    btn(claimed?'✓ Claimed today':'Claim 3 free credits',()=>{if(!claimed&&day===arcDay())update({dailyGift:day,cowardCredits:save.cowardCredits+3})},claimed),
    btn('Challenge a friend',share,best===null),
    el('small',null,'Clear to share your score. Free credits stay on this device.'),
    el('output',null,msg)),
   el('article',null,el('h2',null,'Daily challenge only'),
    el('small',null,arcPlayer?.name?'Separate from campaign rankings':'Local play · open Profile to rank'),
    !rows?el('p',null,rows===null?'Loading…':'Board offline'):rows.length?rows.map(({alias,best,avatar,name},i)=>el('p',{key:alias,className:'arcRow'},el('img',{src:'/avatars/'+avatar+'.webp',alt:''}),(i+1)+'. '+name+(mine===alias?' (you)':'')+' · '+best+' deaths')):el('p',null,'No finishers yet. Take #1.'),
    el('small',null,'Rare skins · 3 / 12 / 30 campaign clears'))))
}
function arcDraw(key,list){
 const id='si-deck-'+key+'-'+list.length
 let pool=[]
 try{pool=JSON.parse(Ur(id)||'[]')}catch{}
 if(pool.length<=1){
  const last=pool[0]
  pool=list.map((_,i)=>i)
  for(let i=pool.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[pool[i],pool[j]]=[pool[j],pool[i]]
  }
  if(pool[0]===last)pool.push(pool.shift())
  pool.push(pool.at(-1))
 }
 const next=pool.shift()
 Wr(id,JSON.stringify(pool))
 return list[next]
}
