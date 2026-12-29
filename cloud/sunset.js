const skyBackdrop=new Image()
skyBackdrop.decoding='async'
skyBackdrop.src='/islands.webp'
function sunsetPaint(ctx,width,height,sim){
 if(!skyBackdrop.naturalWidth)return
 const zoom=Math.max(width*1.1/skyBackdrop.naturalWidth,height/skyBackdrop.naturalHeight)
 const w=skyBackdrop.naturalWidth*zoom,h=skyBackdrop.naturalHeight*zoom
 ctx.drawImage(skyBackdrop,(width-w)*(.5-.5*Math.cos(sim.player.x*.00028)),(height-h)*.5,w,h)
}
function sunsetFloor(ctx,width,scroll){
 ctx.fillStyle='#805039';ctx.fillRect(-20,300,width+40,220)
 for(let j=0;j<6;j++){
  const y=300+j*28
  for(let i=-1;i<width/28+1;i++){
   const x=i*28-scroll%28,odd=(i+j+Math.floor(scroll/28))&1
   ctx.fillStyle=j?(odd?'#965d40':'#a76c48'):(odd?'#87d31e':'#a8e42d')
   ctx.fillRect(x,y,29,28)
  }
 }
 ctx.fillStyle='#dcff7f';ctx.fillRect(-20,300,width+40,4)
 ctx.fillStyle='#509221';ctx.fillRect(-20,321,width+40,7)
 ctx.fillStyle='#40253155';ctx.fillRect(-20,328,width+40,5)
}
function SunsetHome({save,level,onStart,onToggleMute,onOpenSelect,onOpenStats,onOpenCast,open}){
 const el=_.createElement
 const button=(label,action,props={})=>el('button',{type:'button',onClick:action,...props},label)
 return el('main',{className:'sunHome'},
  el('header',null,button('My record',onOpenStats),
   el('div',null,button(el('img',{src:'/avatars/'+(arcPlayer?.avatar||49)+'.webp',alt:''}),()=>open('profile'),{className:'sunProfile','aria-label':'Profile'}),
   button(save.mute?'🔇':'🔊',onToggleMute,{'aria-label':save.mute?'Unmute':'Mute'}))),
  el('div',{className:'sunStage'},
   el('h1',{className:'sunLogo'},'SKILL',el('br'),'ISSUE'),
   button(save.totalDeaths||level>1?'CONTINUE':'PLAY',()=>h5Placement('start',onStart),{className:'sunPlay','data-autofocus':true}),
   el('div',{className:'sunStats'},save.totalDeaths+(save.totalDeaths===1?' death':' deaths')+'   |   ',el('b',null,'LV '+String(level).padStart(3,'0')))),
  el('nav',null,button('📅 Daily',()=>open('daily')),button('🚩 Levels',onOpenSelect),
   button('👕 Skins',onOpenCast,{'data-open-cast':true}),button('🏆 Rankings',()=>open('rank')),
   button('🪙 Credits',()=>openCredits(save.cowardCredits),{className:'cc-open'})))
}
let leagueQueue=Promise.resolve(),leagueNotice=''
function trackRun(event,level){
 if(arcRun||!arcPlayer?.uid||!arcPlayer.name)return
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
