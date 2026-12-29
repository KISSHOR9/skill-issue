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
 if(skin.unlock.kind==='studio'&&!arcPlayer?.items?.includes(skin.id))skin=Ee[0]
 const studio=skin.frame!==undefined&&studioSheet.naturalWidth>0
 const dark='#15203d',color=studio?suits[skin.frame]:skin.shade
 const phase=distance*Math.PI/68
 const bounce=p.grounded?1.25*(1-Math.cos(2*phase-1)):0
 const hip=-10+rig.drop-bounce,lean=p.grounded?.12+rig.drop*.04:Math.max(-.29,Math.min(.29,p.vy*.00042))
 const line=(a,b,c,d,width,ink)=>{
  ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.lineWidth=width;ctx.strokeStyle=ink;ctx.stroke()
 }
 function leg(side){
  const foot=footTarget(distance,side,p.grounded,p.vy)
  const ax=side?2:-2,dx=foot.x-ax,dy=foot.y-hip,len=Math.max(.01,Math.hypot(dx,dy))
  const bend=Math.sqrt(Math.max(0,56.25-len*len*.25))
  const kx=ax+dx*.5+dy*bend/len,ky=hip+dy*.5-dx*bend/len
  line(ax,hip,kx,ky,4.6,dark);line(kx,ky,foot.x,foot.y,4,dark)
  line(foot.x-1,foot.y,foot.x+3,foot.y,4.2,side?color:dark)
  line(foot.x-2,foot.y+1.5,foot.x+4,foot.y+1.5,1.2,'#fff')
 }
 function arm(side){
  const sign=side?1:-1,swing=sign*(p.grounded?Math.cos(phase-.5):1)
  const ex=sign*7+swing*5,ey=hip-2-Math.abs(swing)*2
  const hx=ex+swing*4,hy=ey-2-4*Math.abs(swing)
  line(sign*4,hip-6,ex,ey,4.5,dark);line(ex,ey,hx,hy,4,dark)
  line(ex,ey,hx,hy,2.7,color);line(hx,hy,hx+.8,hy,4.5,'#fff7de')
 }
 ctx.save();ctx.translate(x,y);ctx.lineCap='round'
 if(!sim.dead&&p.y>=0&&p.y<130){
  ctx.fillStyle='#12203645';ctx.beginPath();ctx.ellipse(0,p.y+1,12-p.y*.055,2,0,0,Math.PI*2);ctx.fill()
 }
 leg(0);arm(0);leg(1)
 ctx.save();ctx.translate(0,hip);ctx.rotate(lean)
 if(studio){
  line(0,0,0,-7,10,dark);line(0,-1,0,-7,8,color)
  const cell=studioSheet.naturalWidth/4
  ctx.drawImage(studioSheet,skin.frame%4*cell,Math.floor(skin.frame/4)*cell,cell,cell*.67,-13,-23,28,18.76)
 }else{
  // Reuse the skin's face, features and prismatic material, without its old feet.
  Fe(ctx,skin,-11,-20,23,24,{rigged:true,time:sim.time,grounded:p.grounded,vy:p.vy,dead:sim.dead,scared:sim.face,speed:p.vx})
 }
 ctx.restore();arm(1);ctx.restore()
}
