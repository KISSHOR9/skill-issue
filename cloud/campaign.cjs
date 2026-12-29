const fs=require('node:fs')
const types={r:'row',p:'floor',s:'saw',m:'rise',d:'slide',c:'ceiling',g:'ghost',f:'flag'}
const plans=fs.readFileSync('campaign.txt','utf8').trim().split(/\r?\n/).filter(x=>x&&!x.startsWith('#')).map(line=>{
 const [name,script]=line.split('|'),route=[],questions=[]
 for(const ch of script){
  if(ch==='?') questions.push(route.length-1)
  else if(types[ch.toLowerCase()]) route.push(ch)
  else throw Error(line)
 }
 return {name,route:route.join(''),questions}
})
if(plans.length!==100||new Set(plans.map(p=>p.route.toLowerCase())).size!==100||new Set(plans.map(p=>p.name)).size!==100)throw Error('Duplicate or missing campaign')
const names=`Mochi|Rivet|Cinder|Peach Punk|Gilt Fang
Orbit|Chilli|Mint Chip|Blitz|Aurora
Pepper|Koi|Plum Jam|Echo|Ghost Pepper
Pogo|Bolt|Sugar Rush|Fig|Solar Flare
Toast|Moon Bun|Lemon Drop|Fuzz|Jade King
Radar|Pixel Dust|Soda Pop|Dusk|Nebula
Wisp|Frostbite|Jelly|Taffy|Red Baron
Sprout|Honeycomb|Static|Pickle|Supernova
Nori|Firefly|Bubblegum|Violet|Obsidian
Lucky Dip|Comet|Chai|Afterglow|Final Spectrum`.split(/[|\n]/)
const skins=names.map((name,i)=>{
 const count=(i+1)*2,prism=count%20===0,rare=count%10===0
 return {id:'quest-'+count,name,emoji:prism?'💎':rare?'👑':'✦',prism,
  blurb:(prism?'Prismatic':rare?'Rare':'Campaign')+' · '+count+' distinct clears',
  body:'hsl('+i*137%360+',85%,70%)',shade:'hsl('+(i*137+30)%360+',65%,36%)',eye:'#18132b',
  feature:['ears','antenna','horns','wig','crown','bones','none'][i%7],
  round:.08+i%6*.075,unlock:{kind:'milestone',count}}
})
function campaignReward(save,id){
 const previous=Array.isArray(save.campaignWins)?save.campaignWins:
  Array.from({length:Math.min(99,(save.unlocked||1)-1)},(_,i)=>i+1)
   .filter(n=>!(save.skipped||[]).includes(n)).slice(0,save.totalClears||0)
 const wins=new Set(previous.filter(n=>Number.isInteger(n)&&n>0&&n<=100))
 if(Number.isInteger(id)&&id>0&&id<=100)wins.add(id)
 const owned=new Set(save.owned||[])
 for(const skin of Ee)if(skin.unlock.kind==='milestone'&&skin.unlock.count<=wins.size)owned.add(skin.id)
 return {owned:[...owned],campaignWins:[...wins]}
}
function prismPaint(ctx,x,y,w,h,time){
 const paint=ctx.createLinearGradient(x,y,x+w,y+h)
 for(let i=0;i<=5;i++)paint.addColorStop(i/5,'hsl('+((time*80+i*60)%360)+',95%,72%)')
 return paint
}
function pickSecret(level,random=Math.random){
 if(arcRun||random()>=.35)return null
 const choices=level.hazards.filter(h=>['pit','saw','mover','ghost','fakeFlag'].includes(h.kind))
 if(!choices.length)return null
 const h=choices[Math.floor(random()*choices.length)]
 return {x:h.x+h.w/2,item:['Tiny UFO','Lost Sock','Rubber Duck','Moon Cheese','Forbidden Tea','Disco Snail'][Math.floor(random()*6)]}
}
function secretCount(){return Number(Ur('skill.secret.count'))||0}
function drawSecret(ctx,sim,w,T){
 if(sim.secret===undefined)sim.secret=pickSecret(sim.level)
 const egg=sim.secret,p=sim.player
 if(!egg||sim.dead)return
 const x=w(egg.x),y=T(96,0)
 if(!egg.found&&Math.abs(p.x+p.w/2-egg.x)<28&&p.y>45){
  egg.found=true
  egg.until=sim.time+1.4
  Wr('skill.secret.count',String(secretCount()+1))
 }
 ctx.save()
 ctx.textAlign='center'
 if(!egg.found){
  ctx.font='24px sans-serif'
  ctx.fillText({'Tiny UFO':'🛸','Lost Sock':'🧦','Rubber Duck':'🦆','Moon Cheese':'🧀','Forbidden Tea':'🍵','Disco Snail':'🐌'}[egg.item],x,y+5*Math.sin(sim.time*6))
 }else if(sim.time<egg.until){
  ctx.font='bold 15px sans-serif'
  ctx.fillStyle='#201335'
  ctx.fillRect(w(p.x)+4,T(186,0),200,28)
  ctx.fillStyle='#ffdb72'
  ctx.fillText('Found '+egg.item+'!',w(p.x)+104,T(166,0))
 }
 ctx.restore()
}
module.exports=(patch,s)=>{
 patch('function k(id){','const plans='+JSON.stringify(plans)+';plans.forEach((p,i)=>ee[i]=p.name);function k(id){')
 patch('const speed=456','const plan=arcRun?null:plans[n-1];const speed=456')
 patch('count=20+Math.floor','count=plan?plan.route.length:20+Math.floor')
 const start=s.lastIndexOf("let type=['row','floor'"),old=s.slice(start,s.indexOf('const add=',start))
 patch(old,'let type;if(plan)type=('+JSON.stringify(types)+')[plan.route[i].toLowerCase()];else{'+old.slice(9)+'}\n')
 patch('if(i===2+(n%3)','if(plan?plan.questions.includes(i):i===2+(n%3)')
 patch('center+=speed*(.62','center+=speed*(plan?(/[A-Z]/.test(plan.route[i])?.82:.65-.05*t):.62')
 patch('function Oe(e){','Ee.push(...'+JSON.stringify(skins)+');'+[campaignReward,prismPaint,pickSecret,secretCount,drawSecret].join('\n')+'\nfunction Oe(e){')
 patch('function qi(e){return{','function qi(e){e={...e,...campaignReward(e)};return{')
 patch('j({unlocked:i,best:Math.max(n.best,i),totalClears:',"const reward=campaignReward(n,le.current),gift=reward.owned.find(id=>!n.owned.includes(id));if(gift){b('Unlocked '+Oe(gift).name+'!');window.setTimeout(()=>b(null),2500)}j({...reward,unlocked:i,best:Math.max(n.best,i),totalClears:")
 patch('switch(e.unlock.kind){','switch(e.unlock.kind){case "milestone":return {owned:false,reason:"Clear "+(e.unlock.count-(t.campaignWins||[]).length)+" more distinct levels",cost:null};')
 patch('e.fillStyle=t.body,Ne(e,n,r,i,s,l)','e.fillStyle=t.prism?prismPaint(e,n,r,i,s,o.time):t.body,Ne(e,n,r,i,s,l)')
 patch('let ne=v.w*n.stretch','drawSecret(e,n,w,T);let ne=v.w*n.stretch')
 patch('It changes nothing about your timing.','Secrets found: ${secretCount()}.')
}
