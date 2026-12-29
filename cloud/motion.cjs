const fs=require('node:fs')
module.exports=(patch,s)=>{
 const runner=fs.readFileSync('runner.js','utf8')
 patch('function springTraps(sim)',runner.slice(0,runner.indexOf('const suits'))+'function springTraps(sim)')
 patch('function Ue(e,t,n,r,i,a){',runner.slice(runner.indexOf('const suits'))+'\nfunction Ue(e,t,n,r,i,a){')
 patch('let c=i.grounded;i.x+=i.vx*t','let c=i.grounded,impact=i.vy;i.x+=i.vx*t')
 patch('return i.grounded&&!c&&(e.squash=1.22','followLanding(e,t,impact,i.grounded&&!c);return i.grounded&&!c&&(e.squash=1.22')
 patch('if(t.feature!==`sheet`){let a=o.grounded','if(!o.rigged&&t.feature!==`sheet`){let a=o.grounded')
 const start=s.lastIndexOf('let ne=v.w*n.stretch'),end=s.indexOf(',e.restore(),n.flash',start)
 if(start<0||end<start)throw Error('runner hook')
 patch(s.slice(start,end),'paintRunner(e,n,Oe(a),w(v.x+v.w/2),T(v.y))')
 patch('const hint=n.level.hint','const hint=landscapes[zoneFor(n.level.id)][0]+"  /  "+n.level.hint')
}
