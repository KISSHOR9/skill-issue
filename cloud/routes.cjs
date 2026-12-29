// Four signature encounters per stage, recurring with different approach distances.
// T tap tunnel, B bounce wall, S saw slalom, D double gap, C crumble, H high hurdle, U underpass, F false finish
const routes=`
FTDS SUTB UTUT DCDT TSFU BCBH SUST HDHT FUTS FBTD
DCDU CDTH DBDB TDCU DFDT BDCT DHDT DUDC CDBT DBCD
SBTU BSHS USTB HTBS BBTC STUH SBST TBHS HSTS BSTB
UTFT SFUT CTUS FUTF TSCT UUTS STSF FUSU TSTU UTBS
SSTH SHTS TSSU SBSS USUT SHST STDS SCTS SSUT HSBS
UTTU TUUT CTUT USTU TTUC UDTU TUCT UUTB BUTU TUBT
FFUT FTFD HFST FBFF FSFT TFUF FFST CFUT UFTH FTFB
BTBT TBUT DTCB UCTD TBTH STST BHBT TUBS BTHB BTSU
HSTB HTHU FTSC DTUB BUDT UCST HBTD DTHD TSHF BCTF
FDTB BHTS STBU UTHU BSHT DTCU TFSB CHBT THTB FBTS`.trim().split(/\s+/)
if(routes.length!==100||routes.some(r=>!/^[TBSDCHUF]{4}$/.test(r)))throw Error('Invalid encounters')
function encounter(code,x,v,add){
 const put=(kind,dx,w,h,y=0,attrs={})=>add(kind,w,h,y,{x:x+dx-w/2,...attrs})
 switch(code){
 case 'T':
  put('spike',0,36,23,0,{tap:true})
  put('overspike',0,98,75,120)
  break
 case 'B':
  put('spring',-v*.28,46,9)
  put('block',0,66,124)
  break
 case 'S':
  for(const d of [-72,0,72])put('saw',d,46,46,60,{runUnder:d===0})
  break
 case 'D':
  for(const d of [-.102,.102])put('pit',v*d,v*.17,90,-80,{breakAt:x-v*.43})
  break
 case 'C':put('crumble',0,117,68);break
 case 'H':put('block',0,64,82);break
 case 'U':
  for(let j=-2;j<=2;j++)put('overspike',j*46,46,90,54+Math.abs(j)*10,{runUnder:j===0})
  break
 case 'F':
  put('fakeFlag',0,28,64,0,{fired:false,lead:.155})
  put('spike',68,38,39)
 }
}
function pad(sim){
 const p=sim.player
 if(!p.grounded)return
 for(const h of sim.hazards){
  if(h.kind!=='spring'||h.fired||p.x+p.w/2<h.x||p.x+p.w/2>h.x+h.w)continue
  h.fired=true
  ve(sim)
  p.jumping=false
  p.vy=sim.level.jumpVel*1.24
 }
}
function mark(ctx,x,top,w,label){
 ctx.save()
 ctx.fillStyle='#faf7ef'
 ctx.textAlign='center'
 ctx.font='bold 12px monospace'
 ctx.fillText(label,x+w/2,top-9)
 ctx.restore()
}
module.exports=patch=>{
 patch('function k(id){','const encounters='+JSON.stringify(routes)+';'+encounter.toString()+';function k(id){')
 patch('const speed=456+Math.round(204*t)','const speed=plan?568+Math.floor(n*.65)+[0,52,4,22,42,10,58,18,38,30][(n-1)%10]:456+Math.round(204*t)')
 patch('else{[\'row\',','else{type=[\'row\',')
 patch("if(type==='flag')add",`const section=Math.floor(i*4/count),start=Math.ceil(section*count/4)
  const motif=plan?encounters[n-1][section]:''
  const special=plan&&(i===start||i===start+2&&section%2===n%2)
  if(special){encounter(motif,center,speed,add);type='special'}
  else if(type==='flag')add`)
 patch('center+=speed*(plan?',`center+=speed*(special?(motif==='B'?1.03:motif==='T'?.53:.8):plan&&Math.ceil((section+1)*count/4)===i+1?.87:plan&&i===start+1?.83:plan?`)
 patch('let center=370', 'let center=plan?455:370')
 patch("hazards.push({kind:'flag',x:center",`if(plan){
   let needed=2-hazards.filter(h=>h.kind==='fakeFlag').length
   for(let j=hazards.length-1;j>=0&&needed>0;j--){
    const h=hazards[j]
    if(h.kind!=='ghost'&&h.kind!=='mover'&&!(h.kind==='spike'&&h.slideTo!==undefined))continue
    hazards[j]={kind:'fakeFlag',x:(h.slideTo??h.x)+h.w/2-14,y:0,w:28,h:64,fired:false,lead:.16}
    needed--
   }
  }
  hazards.push({kind:'flag',x:center`)
 patch('function springTraps(sim)',pad.toString()+';function springTraps(sim)')
 patch('let i=e.player,a=e.level,o=n.jumpPressed;', 'pad(e);let i=e.player,a=e.level,o=n.jumpPressed;')
 patch('function Ue(e,t,n,r,i,a){',mark.toString()+';function Ue(e,t,n,r,i,a){')
 patch('let i=Se(t,n.time);if(t.kind===`spike`',`let i=Se(t,n.time);
 if(t.kind==='spring'){e.fillStyle=l;e.fillRect(r,T(0,8),t.w,8);mark(e,r,T(0,8),t.w,'↑ AUTO');continue}
 if(t.runUnder)mark(e,r,T(0,158),t.w,'RUN')
 if(t.tap)mark(e,r,T(0,188),t.w,'TAP')
 if(t.kind===\`spike\``)
}
