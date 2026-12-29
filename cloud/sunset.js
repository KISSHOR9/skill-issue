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
function SunsetRanks({close,daily}){
 const el=_.createElement,[rows,set]=_.useState(null)
 _.useEffect(()=>{rpc('daily-board').then(data=>set(data.results)).catch(()=>set(false))},[])
 return el('section',{className:'arcHub sunRanks'},
  el('header',null,el('button',{onClick:close},'← Back'),el('strong',null,'🏆 RANKINGS'),el('button',{onClick:daily},'Play daily')),
  el('h2',null,'Global daily top 20 · Fewest deaths wins'),
  !rows?el('p',null,rows===null?'Loading…':'Rankings unavailable'):!rows.length?
  el('article',null,el('h2',null,'The podium is empty!'),el('p',null,'Finish a daily run with your profile to claim first place.'),el('button',{onClick:daily},'Play daily →')):
  el('div',null,el('article',{className:'podium'},[1,0,2].map(i=>rows[i]&&el('div',{key:i},
   el('img',{src:'/avatars/'+rows[i].avatar+'.webp',alt:''}),['🥇','🥈','🥉'][i],el('b',null,rows[i].name),rows[i].best+' deaths'))),
   el('article',null,rows.map((u,i)=>el('p',{className:'arcRow',key:u.alias},i+1,el('img',{src:'/avatars/'+u.avatar+'.webp',alt:''}),u.name,el('b',null,u.best+' deaths'))))))
}