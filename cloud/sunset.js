const styles=['Notebook','Rainy Japan','Sky Islands','Prismatic']
function applyStyle(value){
 const style=styles.includes(value)?value:styles[0]
 document.documentElement.dataset.world=style
 return style
}
try{applyStyle(localStorage.getItem('skill.world'))}catch{applyStyle()}
function sunsetPaint(ctx,width,height,sim){
 const mode=styles.indexOf(document.documentElement.dataset.world)
 ctx.save()
 ctx.scale(width/800,height/420)
 if(!mode){
  ctx.fillStyle='#fff7e4';ctx.fillRect(0,0,800,420)
  ctx.strokeStyle='#758cc748';ctx.beginPath()
  for(let x=-sim.player.x*.15%18;x<800;x+=18){ctx.moveTo(x,0);ctx.lineTo(x,420)}
  for(let y=0;y<420;y+=18){ctx.moveTo(0,y);ctx.lineTo(800,y)}
  ctx.stroke()
  ctx.strokeStyle='#24489966';ctx.lineWidth=2
  for(let i=0;i<6;i++){
   const x=(i*171-sim.player.x*.09%1026+1026)%1026-110,y=92+i%3*32
   ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x-25,y-24,x+17,y-15,x+22,y-18)
   ctx.bezierCurveTo(x+31,y-58,x+62,y-21,x+60,y-16)
   ctx.bezierCurveTo(x+100,y-27,x+100,y+4,x,y);ctx.stroke()
  }
 }else{
  const g=ctx.createLinearGradient(0,0,0,420)
  g.addColorStop(0,['','#101d39','#2396ed','#100d20'][mode])
  g.addColorStop(1,['','#90452c','#daffff','#3a266e'][mode])
  ctx.fillStyle=g;ctx.fillRect(0,0,800,420)
  if(mode===1){
   for(let i=0;i<14;i++){
    const x=i*76-sim.player.x*.11%76,y=120+Math.sin(i*7)*43
    ctx.fillStyle='#171831';ctx.fillRect(x,y,73,230)
    ctx.fillStyle='#f49a5366';for(let j=0;j<4;j++)ctx.fillRect(x+10+j*14,y+12,9,19)
   }
   ctx.strokeStyle='#badcff60';ctx.beginPath()
   for(let i=0;i<95;i++){let x=i*137%800,y=(i*71+sim.time*360)%420;ctx.moveTo(x,y);ctx.lineTo(x-4,y+15)}ctx.stroke()
  }else for(let i=0;i<18;i++){
   let x=(i*179+1100-sim.player.x*.12%1000)%1000-100,y=46+i*53%150
   ctx.fillStyle=mode===2?'#ffffff7a':'#8ff9ff66'
   ctx.beginPath()
   if(mode===2)ctx.ellipse(x,y,38,11,0,0,Math.PI*2)
   else{ctx.moveTo(x,y-12);ctx.lineTo(x+5,y);ctx.lineTo(x,y+12);ctx.lineTo(x-5,y)}
   ctx.fill()
  }
 }
 ctx.restore()
}
function sunsetFloor(ctx,width,scroll){
 const mode=styles.indexOf(document.documentElement.dataset.world)
 ctx.fillStyle=['#faefd7','#24192b','#735236','#191932'][mode];ctx.fillRect(-20,300,width+40,230)
 ctx.fillStyle=['#141b39','#ff9747','#82df36','#81fff5'][mode];ctx.fillRect(-20,300,width+40,mode===2?12:4)
}
function SunsetHome({save,level,onStart,onToggleMute,onOpenSelect,onOpenStats,onOpenCast,open}){
 const el=_.createElement
 const [world,choose]=_.useState(document.documentElement.dataset.world)
 const button=(label,action,props={})=>el('button',{type:'button',onClick:action,...props},label)
 return el('main',{className:'sunHome'},
  el('header',null,el('div',null,el('select',{'aria-label':'Theme',value:world,onChange:e=>{
    const next=applyStyle(e.target.value);try{localStorage.setItem('skill.world',next)}catch{};choose(next)
   }},styles.map(style=>el('option',{key:style},style))),button('Record',onOpenStats)),
   el('div',null,button(el('img',{src:'/avatars/'+(arcPlayer?.avatar||49)+'.webp',alt:''}),()=>open('profile'),{className:'sunProfile','aria-label':'Profile'}),
   button(save.mute?'🔇':'🔊',onToggleMute,{'aria-label':save.mute?'Unmute':'Mute'}))),
  el('div',{className:'sunStage'},
   el('h1',{className:'sunLogo'},'SKILL ISSUE'),
   button(save.totalDeaths||level>1?'CONTINUE':'PLAY',()=>h5Placement('start',onStart),{className:'sunPlay','data-autofocus':true}),
   el('div',{className:'sunStats'},save.totalDeaths+(save.totalDeaths===1?' death':' deaths')+'   |   ',el('b',null,'LV '+String(level).padStart(3,'0')))),
  el('nav',null,button('📅 Daily',()=>open('daily')),button('▦ Levels',onOpenSelect),
   button('✦ Skins',onOpenCast,{'data-open-cast':true}),button('🏆 Rankings',()=>open('rank')),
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