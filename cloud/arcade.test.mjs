import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
process.chdir(new URL('.',import.meta.url).pathname)
execFileSync(process.execPath,['build.cjs'])
const src=readFileSync('dist/index.html','utf8').split('<script type="module">')[1].split('</script>')[0]
execFileSync(process.execPath,['--input-type=module','--check'],{input:src})
function part(a,b){
 const i=src.lastIndexOf(a),j=src.indexOf(b,i)
 assert.ok(i>=0&&j>i,a)
 return src.slice(i,j)
}
const mem=new Map()
const ctx=vm.createContext({location:{hash:'#duel=2026-12-28.3'},Ur:k=>mem.get(k),Wr:(k,v)=>mem.set(k,v),wallet:null,arcPlayer:null,
 _:{createElement:(tag,props,...children)=>({tag,props,children}),useEffect(){},useState:v=>[v,()=>{}]}})
const run=s=>vm.runInContext(s,ctx)
run([part('let arcRun=null','const menuSlot='),part('var Hi=[','var Wi=h5Sandbox'),part('function y(e){let t=e>>>0','function b(e,t,n)'), 'var ee=[];',part('function de(e,t,n,r){let i=n.find','function springTraps'),part('var Ee=[', 'function Oe(e)')].join('\n'))
test('full deck, fresh boundary, distinct cards and skins',()=>{
 const count=run('Hi.length')
 assert.ok(count>=50)
 const cards=Array.from({length:count},()=>run('Ui().id'))
 assert.equal(new Set(cards).size,count)
 assert.notEqual(cards.at(-1),run('Ui().id'))
 assert.equal(new Set(Array.from({length:30},()=>run('arcCard({}).verdict'))).size,30)
 assert.equal(run("Ee.filter(s=>s.id.startsWith('rare-')).length"),3)
})
test('courses and duels',()=>{
 for(let i=1;i<=100;i++){
  const {hazards}=run('k('+i+')')
  assert.equal(hazards.at(-1).kind,'flag')
  assert.ok(hazards.some(h=>h.kind==='bait'))
  assert.ok(hazards.filter(h=>h.kind==='fakeFlag').length>=2)
 }
 run('arcRun={day:arcDay(),seed:20600,deaths:4}')
 assert.equal(run('JSON.stringify(k(1))'),run('JSON.stringify(k(99))'))
 assert.equal(run('arcDuel[2]'),'3')
 run('var save={cowardCredits:8}, update=p=>Object.assign(save,p);arcFinish(save,update)')
 assert.equal(run('save.dailyBest.deaths'),4)
})
test('one daily claim on this device',()=>{
 run('var claim=()=>ArcHub({save,update}).children[1].children[0].children[5]; claim().props.onClick()')
 assert.equal(run('save.cowardCredits'),11)
 assert.ok(run('claim().props.disabled'))
 run('claim().props.onClick()')
 assert.equal(run('save.cowardCredits'),11)
})
test('all campaigns clear with timed taps, holds and automatic springs, without skips or shields',()=>{
 run(part('function x(e,t,n){return Math.max','var ee=')+part('function springTraps(sim)','function Te(e,t)')+';arcRun=null')
 const {k,me,Ce}=ctx,failed=[]
 for(let level=1;level<=100;level++){
  const course=k(level),sim=me(course,{})
  assert.ok(course.speed>=568)
  const targets=[]
  let spring=false
  for(const h of course.hazards){
   if(h.kind==='spring'){spring=true;continue}
   if(spring){spring=false;continue}
   if(['bait','flag','overspike'].includes(h.kind)||h.kind==='saw'&&h.y===60)continue
   const x=(h.slideTo??h.x)+h.w/2
   if(x-(targets.at(-1)?.x??-Infinity)>150)targets.push({x,tap:h.tap})
   else targets.at(-1).x=(targets.at(-1).x+x)/2
  }
  let hold=true
  for(let frame=0;frame<6000&&!sim.dead&&!sim.won;frame++){
   const goal=targets[0]
   const jump=goal&&goal.x-sim.player.x-15<=course.speed*(goal.tap?.155:.26)
   if(jump)hold=!targets.shift().tap
   Ce(sim,1/120,{jumpPressed:!!jump,jumpHeld:hold})
  }
  if(!sim.won)failed.push([level,sim.stats.deathCause,Math.round(sim.player.x)])
 }
 assert.equal(failed.length,0,JSON.stringify(failed))
})
test('100 different hazard orders, unique names and no missing IDs',()=>{
 run('arcRun=null')
 const courses=Array.from({length:100},(_,i)=>ctx.k(i+1))
 assert.equal(new Set(courses.map(c=>c.name)).size,100)
 assert.equal(new Set(courses.map(c=>c.hazards.map(h=>h.kind).join(','))).size,100)
 courses.forEach((course,i)=>assert.equal(course.id,i+1))
})
test('campaign collection ignores repeats, preserves older purchases and excludes skips',()=>{
 let save=ctx.campaignReward({unlocked:4,totalClears:5,skipped:[2],owned:['bean']})
 assert.deepEqual([...save.campaignWins],[1,3])
 assert.deepEqual([...save.owned],['bean','studio-1','quest-2'])
 save=ctx.campaignReward(save,3)
 assert.equal(save.campaignWins.length,2)
 for(let i=1;i<=100;i++)save=ctx.campaignReward(save,i)
 assert.equal(save.owned.length,55)
 assert.equal(run('Ee.filter(s=>s.prism).length'),5)
 assert.equal(run('new Set(Ee.map(s=>s.id)).size===Ee.length'),true)
})
test('random secrets collect once on jump and never appear in daily runs',()=>{
 run('arcRun=null')
 const level=ctx.k(1)
 assert.equal(ctx.pickSecret(level,()=>.9),null)
 const secret=ctx.pickSecret(level,()=>0)
 const sim={secret,player:{x:secret.x-15,y:80,w:30},time:1}
 const canvas={save(){},restore(){},fillRect(){},fillText(){}}
 for(let i=0;i<2;i++)ctx.drawSecret(canvas,sim,x=>x,y=>y)
 assert.equal(ctx.secretCount(),1)
 run('arcRun={seed:1}')
 assert.equal(ctx.pickSecret(level,()=>0),null)
 run('arcRun=null')
})
test('win cards vary and include the actual next stage, unlock and final result',()=>{
 run(part('function victory(run,level,gift)','function skyLocker')+';function dr(){return {}};function ur(){return ""};function Oe(id){return Ee.find(s=>s.id===id)}')
 const clean={jumps:7,attemptsThisLevel:0}
 const cards=Array.from({length:5},()=>ctx.victory(clean,1))
 assert.equal(new Set(cards.map(c=>c.verdict)).size,5)
 assert.match(cards[0].lines[1],/Slip Lane/)
 assert.match(ctx.victory(clean,2,'quest-2').lines[1],/Mochi/)
 assert.match(ctx.victory({...clean,attemptsThisLevel:11},3).lines[0],/11 deaths/)
 assert.equal(ctx.victory(clean,100).lines[1],'Campaign complete')
})
test('campaign has 100 distinct combinations and daily stays independent',()=>{
 assert.equal(new Set(Array.from({length:100},(_,i)=>ctx.k(i+1).hint)).size,100)
 assert.equal(run('Ee.filter(x=>x.frame!==undefined).length'),16)
})
test('actual equip callback respects ownership even with the local pause flag',()=>{
 run(part('function Oe(e){','function Ae(e){'))
 const start=src.lastIndexOf('fe=(0,_.useCallback)(e=>{')+'fe=(0,_.useCallback)('.length
 const callback=src.slice(start,src.indexOf(',[j]),M=',start))
 const equip=run('(()=>{const ke=true,D={current:{owned:["bean","studio-1","quest-2"]}},ka=()=>{},Oa=()=>{},j=x=>Object.assign(D.current,x),click='+callback+';return id=>{click(id);return D.current.character}})()')
 assert.equal(equip('studio-1'),'studio-1')
 assert.equal(equip('quest-2'),'quest-2')
 assert.equal(equip('studio-9'),'quest-2')
 run("arcPlayer={items:['studio-9']}")
 assert.equal(equip('studio-9'),'studio-9')
 run('arcPlayer=null')
 assert.equal(equip('bean'),'bean')
 assert.equal(equip('studio-9'),'bean')
})
test('stance is anchored, airborne feet tuck and stronger impacts compress more',()=>{
 for(const side of [0,1]){
  const start=68*side
  for(const d of [0,5,13,21]){
   const foot=ctx.footTarget(start+d,side,true,0)
   assert.equal(d+foot.x,11)
   assert.equal(foot.y,-2)
  }
 }
 assert.ok(ctx.footTarget(0,1,false,500).y<ctx.footTarget(0,1,false,-500).y)
 const sim={player:{x:170}},soft={player:{x:170}}
 ctx.followLanding(sim,1/60,-850,true)
 ctx.followLanding(soft,1/60,-100,true)
 assert.ok(sim.rig.drop>soft.rig.drop)
 for(let i=0;i<30;i++)ctx.followLanding(sim,1/60,0,false)
 assert.ok(Math.abs(sim.rig.drop)<.01)
})
test('classic canvas uses matte grid and ivory floor edge without landscape overlays',()=>{
 assert.ok(src.includes('e.globalAlpha=.18;let te='))
 assert.ok(src.includes('e.fillStyle=f,e.fillRect(-20,300,_+40,200),e.fillStyle=l,e.fillRect(-20,300,_+40,3)'))
 assert.ok(src.includes('e.fillStyle=m.tint,e.globalAlpha=.06+h*.05'))
 assert.doesNotMatch(src,/sunsetPaint|sunsetFloor|worldAtlas|skyBackdrop/)
})
test('runner renders every skin during run, ascent and descent',()=>{
 ctx.Image=class {naturalWidth=1672;naturalHeight=941}
 run(part('var Me={time:0','var ze=o(')+part('const suits=[','function Ue('))
 const canvas=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(obj,k)=>obj[k]||(()=>{})})
 ctx.arcPlayer={items:ctx.Ee.map(s=>s.id)}
 for(const skin of ctx.Ee)for(const vy of [0,600,-600]){
  ctx.paintRunner(canvas,{time:1,player:{x:180,y:vy?50:0,vx:580,vy,grounded:!vy}},skin,180,200)
 }
 ctx.arcPlayer=null
})
test('owner level picker has all 100 levels without mutating earned progress',()=>{
 const access=vm.createContext({arcPlayer:null,save:{unlocked:14,best:14}})
 vm.runInContext(part('function levelAccess(save)','function SunsetHome'),access)
 for(const [player,limit] of [[null,14],[{admin:false},14],[{admin:true},100],[null,14]]){
  access.arcPlayer=player
  assert.equal(access.levelAccess(access.save).unlocked,limit)
  assert.equal(access.save.unlocked,14)
  assert.equal(access.save.best,14)
 }
 assert.ok(src.includes('Mr,{save:levelAccess(e)'))
 assert.ok(src.includes("if(practice||arcRun||!arcPlayer?.uid"))
 assert.ok(src.includes('if(practice){l({...victory'))
})
