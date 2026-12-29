const landscapes=[
 ['Sky Islands','#dfff98','#8cd937','#518634','#905536'],
 ['Sakura Falls','#fff2f6','#ff9bc6','#ba558a','#5a3458'],
 ['Pirate Cove','#fff1b7','#dbac68','#9b603a','#68452e'],
 ['Sun Temple','#fff09a','#f6b047','#c46a28','#843730'],
 ['Glow Grove','#bffffe','#45ccd4','#9b4af3','#322456'],
 ['Aurora Keep','#ffffff','#a7f2ff','#5cbceb','#2550a0'],
 ['Ember Crater','#fff4b8','#ff9829','#d93812','#3c2236'],
 ['Neon Heights','#fffffb','#ff6bec','#5844f2','#151937'],
 ['Clockwork Port','#ffe384','#d88d34','#965326','#472739'],
 ['Lunar Palace','#ffffef','#d2affe','#8242ce','#392464']
]
const skyBackdrop=new Image(),worldAtlas=new Image()
skyBackdrop.decoding=worldAtlas.decoding='async'
skyBackdrop.src='/islands.webp'
worldAtlas.src='/worlds.webp'
const zoneFor=id=>Math.max(0,Math.min(9,Math.floor((id-1)/10)))
function sunsetPaint(ctx,width,height,sim){
 const zone=zoneFor(sim.level.id),img=zone?worldAtlas:skyBackdrop
 if(!img.naturalWidth)return
 const grid=zone?3:1,cellW=img.naturalWidth/grid,cellH=img.naturalHeight/grid
 const col=zone?(zone-1)%3:0,row=zone?Math.floor((zone-1)/3):0
 const zoom=Math.max(width*1.1/(cellW-8),height/(cellH-8))
 const sw=width/zoom,sh=height/zoom
 const pan=.5-.5*Math.cos(sim.player.x*.00032)
 ctx.drawImage(img,col*cellW+4+(cellW-8-sw)*pan,row*cellH+(cellH-sh)*.5,sw,sh,0,0,width,height)
 ctx.save()
 ctx.fillStyle='#e8f5ff26';ctx.fillRect(0,0,width,height)
 ctx.scale(width/800,height/420)
 ctx.fillStyle=landscapes[zone][1];ctx.globalAlpha=.75
 for(let i=0;i<23;i++){
  const x=(i*239+1680-(sim.player.x*.085)%840+Math.sin(i+sim.time)*12)%840-16
  const y=(i*79+((zone===6||zone===4)?-1:1)*sim.time*(12+i%5)+300000)%300
  ctx.fillRect(x,y,zone===1?6:3,zone===7?10:3)
 }
 ctx.restore()
}
function sunsetFloor(ctx,width,scroll,id){
 const z=zoneFor(id),[,edge,top,rim,rock]=landscapes[z]
 ctx.fillStyle=rock;ctx.fillRect(-20,300,width+40,220)
 ctx.fillStyle=top;ctx.fillRect(-20,300,width+40,18)
 ctx.fillStyle=edge;ctx.fillRect(-20,300,width+40,4)
 ctx.fillStyle=rim;ctx.fillRect(-20,318,width+40,5)
 ctx.save()
 for(let i=-1;i<width/40+2;i++){
  const x=i*40-scroll%40,even=(i+Math.floor(scroll/40))&1
  ctx.fillStyle=edge;ctx.globalAlpha=.4;ctx.fillRect(x,304,even?10:22,5)
  ctx.fillStyle=rim;ctx.globalAlpha=.55
  if(z===5||z===4||z===9){
   ctx.beginPath();ctx.moveTo(x,322);ctx.lineTo(x+20,even?369:344);ctx.lineTo(x+40,322);ctx.fill()
  }else if(z===7||z===6){
   ctx.fillRect(x,329,32,4);ctx.fillRect(x,338,even?5:20,60)
  }else if(z===8||z===2){
   ctx.fillRect(x,325,38,12);ctx.fillStyle=edge;ctx.fillRect(x+6,329,4,4)
  }else for(let j=0;j<5;j++)ctx.fillRect(x+((even+j)%2)*20,323+j*20,20,20)
 }
 ctx.restore()
}
function SunsetHome({save,level,onStart,onToggleMute,onOpenSelect,onOpenStats,onOpenCast,open}){
 const el=_.createElement
 _.useEffect(()=>{
  let live=true
  async function refresh(){
   if(!arcPlayer)return
   const current=arcPlayer
   try{
    const {player}=await rpc('me')
    if(live&&current===arcPlayer)arcPlayer=player
   }catch{}
  }
  refresh()
  window.addEventListener('focus',refresh)
  return ()=>{live=false;window.removeEventListener('focus',refresh)}
 },[])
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
