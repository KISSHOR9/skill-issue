const fs=require('node:fs')
function victory(run,level,gift){
 const deaths=run.attemptsThisLevel||0
 const category=level===100?'finish':level%10===0?'summit':run.mashes>2?'mash':run.panics?'panic':deaths>=8?'grind':deaths===0?'clean':'clear'
 const decks={
  finish:'SKY CONQUERED|THE LAST FLAG|100 DOWN',
  summit:'SUMMIT REACHED|TEN MORE DOWN|CLOUD BREAK|HIGH ALTITUDE',
  mash:'THUMB STORM|BUTTON BUFFET|RAPID FIRE|SPAM ROYALTY',
  panic:'CHAOS PILOT|PANIC EXPRESS|NEVER IN DOUBT|EMERGENCY LANDING',
  grind:'STILL STANDING|THE COMEBACK|RETRY ROYALTY|PERSISTENT BEAN',
  clean:'UNTOUCHED|FIRST CLASS|CLEAN FLIGHT|FLAWLESS|ZERO SCRATCHES',
  clear:'STUCK THE LANDING|FLAG SNATCHER|AIR MAIL|SAFE FOR NOW|UP YOU GO|SKY HIGH|GRAVITY LOST|PHOTO FINISH'
 }
 const lines={
  finish:'All 100 flags. The spikes request a transfer.|You can finally blink. The sky is yours.',
  summit:'Another ten floors up. The elevator was a lie.|The clouds are getting nervous.',
  mash:'Your jump button just filed for overtime.|That was a drum solo with a landing.',
  panic:'That panic jump looked expensive.|You made fear look like a strategy.',
  grind:'The retry button gets a lunch break.|The spikes knew your name by now.',
  clean:'The spikes rehearsed all week for nothing.|Nobody told the floor you were coming.',
  clear:'The flag tried to leave. You got there first.|A perfectly legal use of gravity.|The pit is calling for a replay.|The windmill saw everything.'
 }
 return {verdict:arcDraw('victory-'+category,decks[category].split('|')),
  subtitle:arcDraw('quote-'+category,lines[category].split('|')),
  lines:[run.jumps+' jump'+(run.jumps===1?'':'s')+' · '+deaths+' death'+(deaths===1?'':'s')+' · +3 credits',
   gift?'✦ Unlocked '+Oe(gift).name:level===100?'Campaign complete':'Next up · '+ee[level]],
  scores:dr({...run,progress:1}),rank:ur({...run,progress:1})}
}
function skyLocker(save,equip,buy,close,confirm){
 const h=_.createElement
 return [
  h('header',{className:'lockerBar',key:'bar'},
   h('h2',null,'Skins'),h('small',null,save.owned.length+' / '+Ee.length+' owned · '+secretCount()+' secrets'),
   h('button',{type:'button',className:'cc-open',onClick:()=>openCredits(save.cowardCredits)},'🪙 '+save.cowardCredits+'  +'),
   h('button',{type:'button','aria-label':'Close characters','data-autofocus':true,onClick:close},'×')),
  h('div',{className:'lockerGrid',key:'grid'},Ee.map(skin=>{
   const state=ke(skin,save),wearing=skin.id===save.character
   const tag=wearing?'Equipped':state.owned?'Wear':state.cost!=null?state.cost+' 🪙':
    skin.unlock.kind==='milestone'?skin.unlock.count+' clears':state.reason
   return h('button',{type:'button',key:skin.id,'data-cast':skin.id,'aria-pressed':wearing,
    title:skin.blurb,'data-tier':skin.prism?'prism':skin.blurb.startsWith('Rare')?'rare':'basic',
    onClick:()=>state.owned?equip(skin.id):state.cost==null?buy(skin):confirm(skin)},
    h(ni,{c:skin,size:54}),h('b',null,skin.name),h('small',null,tag))
  }))
 ]
}
module.exports=(patch,s)=>{
 const replace=(a,b,value)=>{
  const i=s.lastIndexOf(a),j=s.indexOf(b,i)
  if(i<0||j<=i)throw Error(a)
  patch(s.slice(i,j),value)
 }
 replace('function mr(e){','function hr(e,t,n=0)',victory.toString()+'\n'+skyLocker.toString()+'\n')
 patch('let e=mr(t);l(e);let n=D.current','let n=D.current')
 replace("if(gift){b('Unlocked '","j({...reward,unlocked:i",'const e=victory(t,le.current,gift);l(e);')
 replace('className:`absolute inset-0 z-20 flex flex-col bg-bg px-4 py-5 sm:px-8 sm:py-8`,children:[(0,N.jsxs)(`header`','a&&(0,N.jsx)(`div`,{className:`absolute inset-0 z-30','className:"locker absolute inset-0 z-20",children:[...skyLocker(e,t,n,r,o),')
 patch('children:Tr(t)','children:"Retry ↻"')
 patch("children:`I'm done 🫡`","children:`Menu`")
 patch('children:i?`TAKE THE L (WIN) 🏆`:`NEXT LEVEL ➡️`','children:i?"Finish":"Next level →"')
 patch('label:`POST THE RECEIPT 🧾`','label:"Share run"')
 patch('</head>','<style>'+fs.readFileSync('cards.css','utf8')+'</style></head>')
}
