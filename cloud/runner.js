// A foot in stance travels backwards by exactly the character's world displacement.
function footTarget(distance,side,grounded,vy){
 if(!grounded){
  const fall=Math.max(0,Math.min(1,(280-vy)/760))
  return side?{x:10-6*fall,y:-8+6*fall}:{x:-12+4*fall,y:-5-3*Math.sin(fall*Math.PI)}
 }
 const stride=136,contact=22
 const d=((distance+side*stride/2)%stride+stride)%stride
 if(d<contact)return {x:contact/2-d,y:-2}
 const u=(d-contact)/(stride-contact)
 return {x:-11*Math.cos(Math.PI*u)-4*Math.sin(2*Math.PI*u),y:-2-9*Math.sin(Math.PI*u)}
}
function followLanding(sim,dt,impact,land){
 const rig=sim.rig??={drop:0,rate:0,origin:sim.player.x}
 if(land){rig.rate=Math.min(215,Math.abs(impact)*.26);rig.origin=sim.player.x}
 // Damped vertical suspension. Substeps keep low frame rates stable.
 const steps=Math.ceil(dt*120)
 for(let k=0;k<steps;k++){
  rig.rate-= (1400*rig.drop+46*rig.rate)*dt/steps
  rig.drop+=rig.rate*dt/steps
 }
}
const suits=['#f569ac','#ff7633','#9256ff','#423b66','#ca3437','#ccb5ff','#3387fa','#7357a4','#ffc22c','#33b7ea','#e75236','#398ad1','#fe7ebb','#dd801a','#57d9ed','#9e7aff']
function paintRunner(ctx,sim,skin,x,y){
 const p=sim.player,rig=sim.rig||{origin:70,drop:0},distance=p.x-rig.origin
 const f=skin.frame,studio=f!==undefined
 const ink='#161932',tone=studio?suits[f]:skin.body
 const hair=['#f989b6','#432331','#46325f','#e8eefc','#302331','#f4eafa','#27274f','#29243e','#663e26','#bbeafd','#b34926','#497ddc','#fba1b2','#34253b','#a6eef9','#836cce'][f]
 const phase=distance*Math.PI/68,step=p.grounded?Math.cos(phase-.48):.85
 const hip=-10+rig.drop-(p.grounded?1-Math.cos(2*phase-1):0)
 const tilt=p.grounded?.15+rig.drop*.04:Math.max(-.27,Math.min(.29,p.vy*.00048))
 const disc=(a,b,w,h,c,angle=0,outline=0)=>{
  ctx.beginPath();ctx.ellipse(a,b,w,h,angle,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
  if(outline){ctx.lineWidth=outline;ctx.strokeStyle=ink;ctx.stroke()}
 }
 function poly(c,...pts){
  ctx.beginPath();ctx.moveTo(pts[0],pts[1])
  for(let j=2;j<pts.length;j+=2)ctx.lineTo(pts[j],pts[j+1])
  ctx.closePath();ctx.fillStyle=c;ctx.fill()
 }
 function limb(ax,ay,bx,by,r,color){
  disc((ax+bx)/2,(ay+by)/2,Math.hypot(ax-bx,ay-by)/2+1.4,r,color,Math.atan2(by-ay,bx-ax),.75)
 }
 function leg(side){
  const foot=footTarget(distance,side,p.grounded,p.vy),ax=side?1:-1
  const fx=foot.x,fy=foot.y-1,dx=fx-ax,dy=fy-hip,len=Math.max(.1,Math.hypot(dx,dy))
  const bend=Math.sqrt(Math.max(0,52-len*len/4))
  const kx=ax+dx/2+dy*bend/len,ky=hip+dy/2-dx*bend/len
  limb(ax,hip,kx,ky,3,side?'#3b4361':ink)
  limb(kx,ky,fx,fy,2.4,side?tone:ink)
  const angle=fy< -4?-.42:0
  disc(fx+1,fy,4.6,2.7,side?tone:ink,angle,.85)
  disc(fx+1,fy+1.7,4,.8,'white',angle)
 }
 function arm(side){
  const swing=(side?1:-1)*step,ax=side?-3:3,ay=hip-6
  const ex=ax+swing*6,ey=ay+4-2*Math.abs(swing)
  const hx=ex+4+swing*2,hy=ey-3-2*swing
  limb(ax,ay,ex,ey,3,side?tone:ink)
  limb(ex,ey,hx,hy,2.4,side?tone:ink)
  disc(hx,hy,2.5,2.6,'#fff5e5',0,.9)
 }
 ctx.save();ctx.translate(x,y)
 if(!sim.dead&&p.y>=0&&p.y<125)disc(0,p.y+1,12-p.y*.055,1.9,'#12203645')
 leg(0);arm(0);leg(1)
 ctx.save();ctx.translate(0,hip);ctx.rotate(tilt)
 if(studio){
  const flutter=Math.sin(sim.time*16)*1.6
  poly(tone,-3,-8,-18,-7+flutter,-12,-5+flutter,-16,-2+flutter,-3,-4)
  disc(0,-4,6.5,6.3,tone,0,1.2)
  disc(2,-4,2.5,3.5,'#ffffff85')
  ctx.translate(1,-13);ctx.rotate(-tilt*.55)
  if([0,5,7,8,10,12,14].includes(f)){
   disc(-10,-2+flutter,5.5,6.4,hair,-.6,1)
   disc(-13,3+flutter,3,4,hair,.6,.8)
  }
  disc(0,-1,10.4,9.6,tone,0,1.1)
  if([2,10,15].includes(f))for(const i of [-1,1]){
   poly(ink,i*10,-4,i*9,-14,i*2,-8);poly(tone,i*9,-5,i*8,-12,i*4,-8)
  }
  if(f===11)poly(tone,-4,-8,-6,-14,3,-9)
  disc(2,.6,8.3,7.2,'#ffdbb4',0,.9)
  disc(.5,-5,8.7,4,hair)
  for(let j=-1;j<2;j++)poly(hair,j*5-4,-6,j*5-1,-.5,j*5+4,-6)
  if([4,5,9,12,13,14,15].includes(f)){
   poly('#ffcd53',-7,-7,-9,-13,-3,-10,0,-15,4,-10,9,-13,7,-7)
   disc(0,-10,1.7,2,tone)
  }
  if(f===8)for(let j=0;j<6;j++)disc(-6+Math.cos(j)*3,-7+Math.sin(j)*3,2,2,'#ffdc26')
  if(f===1||f===6)disc(-7,0,3.7,4.3,tone,0,1.3)
  if(f===3||f===6)disc(3,0,8,3.4,ink)
  for(const a of [1,7]){
   disc(a,1,1.4,sim.dead?.5:2.4,ink)
   disc(a+.4,.1,.65,.7,'white')
  }
  disc(4,4,1.3,p.grounded?.5:1,ink)
 }else Fe(ctx,skin,-10,-19,21,23,{rigged:true,time:sim.time,grounded:p.grounded,vy:p.vy,dead:sim.dead,scared:sim.face,speed:p.vx})
 ctx.restore();arm(1);ctx.restore()
}
