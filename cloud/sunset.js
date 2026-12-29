let practice=false
function levelAccess(save){
 return arcPlayer?.admin===true?{...save,unlocked:100}:save
}
function SunsetHome(props){
 const {open}=props
 const [,refreshView]=_.useReducer(x=>x+1,0)
 _.useEffect(()=>{
  let live=true
  async function refresh(){
   if(!arcPlayer)return
   const current=arcPlayer
   try{
    const {player}=await rpc('me')
    if(live&&current===arcPlayer){arcPlayer=player;refreshView()}
   }catch{}
  }
  refresh()
  window.addEventListener('focus',refresh)
  return ()=>{live=false;window.removeEventListener('focus',refresh)}
 },[])
 return _.createElement(Kr,{...props,save:levelAccess(props.save),level:Math.min(props.level,levelAccess(props.save).unlocked),onStart:()=>props.onStart(Math.min(props.level,levelAccess(props.save).unlocked)),arcOpen:()=>open('daily'),rank:()=>open('rank'),profile:()=>open('profile')})
}
let leagueQueue=Promise.resolve(),leagueNotice=''
function trackRun(event,level){
 if(practice||arcRun||!arcPlayer?.uid||!arcPlayer.name)return
 const uid=arcPlayer.uid
 leagueQueue=leagueQueue.then(async ticket=>{
  if(uid!==arcPlayer?.uid)return
  if(event==='start')return rpc('run-start',{level})
  if(ticket?.nonce)await rpc('run-end',{nonce:ticket.nonce,event})
 }).catch(()=>{leagueNotice='A run could not sync. Check your connection.'})
}
function SunsetRanks({close,profile}){
 const h=_.createElement,[rows,set]=_.useState(null)
 _.useEffect(()=>{let alive=true
  leagueQueue.then(()=>rpc('league')).then(data=>{if(alive)set(data.results)}).catch(()=>{if(alive)set(false)})
  return ()=>{alive=false}
 },[])
 return h('section',{className:'arcHub league'},
  h('header',null,h('button',{onClick:close},'← Back'),h('strong',null,'🏆 Campaign rankings'),h('button',{onClick:profile},arcPlayer?.uid?'UID '+arcPlayer.uid:'Sign in')),
  h('p',null,leagueNotice||'Most distinct levels cleared wins. Fewer deaths break ties.'),
  !arcPlayer?.name&&h('p',null,'Save a Google profile before playing to enter the board.'),
  !rows?h('p',null,rows===null?'Loading…':'Rankings unavailable. Try again later.'):!rows.length?h('article',null,'First signed-in clear takes the lead.'):
  h('article',null,h('div',{className:'standing'},'#','Player','Clears','Deaths'),rows.map((r,i)=>h('div',{key:r.uid,className:'standing'+(r.uid===arcPlayer?.uid?' mine':'')},
   i+1,h('span',null,h('img',{src:'/avatars/'+r.avatar+'.webp',alt:''}),h('b',null,r.name,h('small',null,'UID '+r.uid))),r.clears,r.deaths))))
}
