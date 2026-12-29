function skyTwist(n,t,hazards,speed){
 const style=(n-1)%10,chapter=Math.floor((n-1)/10)
 const moves=['High arcs','Quick buffer','Tight landings','Feather fall','Fast drop','Longer grace','Tiny hitbox','Early jump buffer','Short hops','Rocket jumps']
 const sets=['Rising teeth','Late flags','Rolling saws','Early cracks','Twin spikes','Hidden teeth','Shifting rows','High saws','Wide pits','Flag storm']
 const factor=[1.15,1,.98,1.05,1.07,1,1,1,.95,1.22][style]
 const props={jumpVel:720*factor,gravityUp:2400*factor,gravityDown:3200*factor,
  hint:moves[style]+' · '+sets[chapter]}
 if(style===1)props.buffer=.095
 if(style===2)props.coyote=.006
 if(style===3){props.gravityUp*=1.06;props.gravityDown*=.91}
 if(style===4){props.gravityUp*=.95;props.gravityDown*=1.14}
 if(style===5)props.coyote=.085
 if(style===6)props.hitboxScale=.73
 if(style===7)props.buffer=.115
 let index=0
 for(const h of hazards){
  if(h.kind==='bait'||h.kind==='flag')continue
  if(h.tap||h.kind==="saw"&&h.y===60)continue
  const spike=h.kind==='spike'&&h.slideTo===undefined
  if(chapter===0&&spike)Object.assign(h,{kind:'mover',amp:17,freq:7,phase:index})
  if(chapter===1&&h.kind==='fakeFlag')h.lead=.09
  if(chapter===2&&h.kind==='saw')Object.assign(h,{kind:'mover',amp:46,freq:8,phase:index})
  if(chapter===3&&h.kind==='pit')h.breakAt-=speed*.16
  if(chapter===4&&h.kind==='saw'){h.x-=11;h.w+=22;h.y-=9}
  if(chapter===5&&spike)Object.assign(h,{kind:'ghost',appearDist:speed*.22,appeared:false})
  if(chapter===6&&spike)Object.assign(h,{slideTo:h.x,slideAt:h.x-speed*.41,x:h.x+96.5})
  if(chapter===7&&h.kind==='saw')h.y+=7
  if(chapter===8&&h.kind==='pit'){h.x-=5;h.w+=10}
  if(chapter===9&&h.kind==='ghost')Object.assign(h,{kind:'fakeFlag',x:h.x+h.w/2-14,w:28,h:64,lead:.14,fired:false})
  index++
 }
 return props
}
module.exports=patch=>{
 patch('function k(id){',skyTwist.toString()+'\nfunction k(id){')
 patch('inputDelay:0,variableJump:true,baitPauses:true})','inputDelay:0,variableJump:true,baitPauses:true,...(plan?skyTwist(n,t,hazards,speed):{})})')
}
