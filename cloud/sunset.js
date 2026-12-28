const sunsetSky=new Image()
sunsetSky.src='/sunset/sky.webp'
function sunsetPaint(ctx,width,height,sim){
 if(!sunsetSky.naturalWidth)return
 const offset=sim.player.x*.00045
 ctx.drawImage(sunsetSky,-width*.05*(1-Math.cos(offset)),0,width*1.1,height)
 ctx.fillStyle='#13094342'
 ctx.fillRect(0,0,width,height)
 ctx.fillStyle='#ffb0df'
 for(let i=0;i<21;i++){
  const x=(i*.479+sim.time*.034)%1,y=(i*.293+sim.time*.06)%1
  ctx.fillRect(width*x,height*y,width*.005,height*.005)
 }
}
function sunsetFloor(ctx,width,scroll){
 ctx.fillStyle='#20164c'
 ctx.fillRect(-20,300,width+40,220)
 for(let j=0;j<11;j++)for(let i=-1;i<width/42+2;i++){
  const x=Math.floor(i*42-scroll%42+(j%2)*21),y=300+j*18
  ctx.fillStyle=['#534388','#7262a8','#45397e','#67529a'][Math.abs(i+Math.floor(scroll/42)+j*3)%4]
  ctx.fillRect(x,y,40,16)
  ctx.fillStyle='#9c83d3';ctx.fillRect(x,y,38,3)
  ctx.fillStyle='#281c60';ctx.fillRect(x+5,y+13,35,3)
 }
 const fade=ctx.createLinearGradient(0,300,0,408)
 fade.addColorStop(0,'#130e4500');fade.addColorStop(1,'#120c3cf5')
 ctx.fillStyle=fade;ctx.fillRect(-20,300,width+40,220)
 ctx.fillStyle='#ffe1e2';ctx.fillRect(-20,300,width+40,4)
 ctx.fillStyle='#da8dda';ctx.fillRect(-20,304,width+40,4)
}
function SunsetHome({save,level,onStart,onToggleMute,onOpenSelect,onOpenStats,onOpenCast,open}){
 const el=_.createElement
 const button=(label,action,props={})=>el('button',{type:'button',onClick:action,...props},label)
 return el('main',{className:'sunHome'},
  el('header',null,button('🏆 Rankings',()=>open('rank')),
   el('div',null,button(el('img',{src:'/avatars/'+(arcPlayer?.avatar||49)+'.webp',alt:''}),()=>open('profile'),{className:'sunProfile','aria-label':'Profile'}),
   button(save.mute?'🔇':'🔊',onToggleMute,{'aria-label':save.mute?'Unmute':'Mute'}))),
  el('div',{className:'sunStage'},
   el('img',{className:'sunLogo',src:'/sunset/logo.webp',alt:'Skill Issue'}),
   button(save.totalDeaths||level>1?'CONTINUE':'PLAY',()=>h5Placement('start',onStart),{className:'sunPlay','data-autofocus':true}),
   el('div',{className:'sunStats'},save.totalDeaths+(save.totalDeaths===1?' death':' deaths')+'   |   ',el('b',null,'LV '+String(level).padStart(3,'0')))),
  el('div',{className:'sunScene','aria-hidden':true},el('i'),el('span',null,'▲▲▲'),el('b',null,'⚑')),
  el('nav',null,button('📅 Daily',()=>open('daily')),button('▦ Levels',onOpenSelect),
   button('👾 Characters',onOpenCast,{'data-open-cast':true}),button('📊 My record',onOpenStats),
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
