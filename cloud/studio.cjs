const names='Starberry|Loop|Luna Byte|Frost|Ronin|Moonveil|Cosmo|Vesper|Sunny|Glacier|Maple|Finn|Rose Quartz|Phoenix|Marina|Spectra'.split('|')
const studio=names.map((name,i)=>({id:'studio-'+(i+1),name,emoji:'✦',blurb:'Studio · '+name,frame:i,body:'#ffe8ab',shade:'#cc7755',eye:'#152342',round:.4,feature:'none',unlock:i<4?{kind:'milestone',count:[1,3,5,7][i]}:{kind:'studio'}}))
module.exports={catalog:Object.fromEntries(studio.slice(4).map(s=>[s.id,s.name])),apply(patch){
 patch('function Oe(e){','Ee.splice(1,0,...'+JSON.stringify(studio)+');function Oe(e){')
 patch('character:i.includes(a)?Oe(a).id:De','character:i.includes(a)||arcPlayer?.items?.includes(a)?Oe(a).id:De')
 patch('function ke(e,t){','function canEquipSkin(id,save){const skin=Oe(id);return skin.id===id&&ke(skin,save).owned}function ke(e,t){if(e.unlock.kind==="studio")return {owned:!!arcPlayer?.items?.includes(e.id),reason:"Studio",cost:null};')
 patch('if(!D.current.owned.includes(e)){ka();return}', 'if(!canEquipSkin(e,D.current)){ka();return}')
 patch('if(r==null){ka(),b(', 'if(r==null){if(n.unlock.kind==="studio"){alert(arcPlayer?.uid?"Studio skin · "+n.name+" · UID "+arcPlayer.uid+" · Requires an owner grant.":"Sign in and save your profile to receive studio skins.");return}ka(),b(')
 patch('const state=ke(skin,save),wearing=skin.id===save.character','const state=ke(skin,save),wearing=state.owned&&skin.id===save.character')
 patch("save.owned.length+' / '","(save.owned.length+(arcPlayer?.items?.length||0))+' / '")
 patch('function Fe(e,t,n,r,i,a,o){',`const studioSheet=new Image();studioSheet.src='/studio.webp'
 function Fe(e,t,n,r,i,a,o){
  if(t.frame!==undefined){
   if(t.unlock.kind==='studio'&&o!==Me&&!arcPlayer?.items?.includes(t.id))t=Ee[0]
   else if(studioSheet.naturalWidth){
    const cell=studioSheet.naturalWidth/4,frame=t.frame,size=Math.max(i,a)
    const bob=o.grounded&&o.speed>1?Math.abs(Math.sin(o.time*14))*2:0
    e.drawImage(studioSheet,frame%4*cell,Math.floor(frame/4)*cell,cell,cell,n+(i-size)/2,r+a-size-bob,size,size)
    return
   }
  }`)
 patch('let n=(0,_.useRef)(null);return(0,_.useEffect)(()=>{let r=n.current;if(!r)return;let i=Math.min(2,window.devicePixelRatio||1);r.width=t*i',`if(e.frame!==undefined)return (0,N.jsx)('span',{'aria-hidden':true,style:{display:'block',width:t,height:t,backgroundImage:"url('/studio.webp')",backgroundSize:'400% 400%',backgroundPosition:(e.frame%4)*100/3+'% '+Math.floor(e.frame/4)*100/3+'%'}})
 let n=(0,_.useRef)(null);return(0,_.useEffect)(()=>{let r=n.current;if(!r)return;let i=Math.min(2,window.devicePixelRatio||1);r.width=t*i`)
 patch('T(arcRun?', "trackRun('start',e);T(arcRun?")
 patch('if(arcRun)Wr("si-deaths-"',"trackRun('death',n);if(arcRun)Wr(\"si-deaths-\"")
 patch('const reward=campaignReward(n,le.current)',"trackRun('clear',le.current);const reward=campaignReward(n,le.current)")
}}
