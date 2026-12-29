const fs=require('fs')
module.exports=(patch,s,prices)=>{
 patch('characterId:e.character',"characterId:canEquipSkin(e.character,e)?e.character:'bean'")
 patch('function Oe(e){','const skinCatalog='+prices+';function Oe(e){')
 patch('function ke(e,t){','function ke(e,t){const state=skinState(e,t);if(arcPlayer?.items?.includes(e.id)||t.owned.includes(e.id))return {owned:true,cost:null};return state.owned?state:{...state,cost:skinCatalog[e.id].cost}}function skinState(e,t){')
 patch('function je(e){return e.unlock.kind===`credits`?e.unlock.cost:null}','function je(e){return skinCatalog[e.id]?.cost||null}')
 patch('function openCredits(balance){',fs.readFileSync('shop.js','utf8')+'\nfunction openCredits(balance){')
 patch("children:'100 levels 💀'}),(0,N.jsx)('button',{className:'arcOpen',onClick:arcOpen,children:'Daily ⚡'})","children:'100 levels · zero respect 💀'})")
 patch(",(0,N.jsx)(`button`,{type:`button`,className:`cc-open`,onClick:()=>openCredits(e.cowardCredits),children:`Credits 🪙`})","")
 patch('onStart:()=>me(i),onSelect:', 'onStart:level=>me(level),onSelect:')
 patch('function Kr({arcOpen,','function Kr({profile,arcOpen,')
 patch("children:'100 levels · zero respect 💀'}),","children:'100 levels · zero respect 💀'}),_.createElement('button',{className:'profileDP',onClick:profile,'aria-label':'Profile'},_.createElement('img',{alt:'',src:'/avatars/'+(arcPlayer?.avatar||49)+'.webp'})),")
 patch('function Mr({save:e,current:t,onPick:n,onClose:r})','function Mr({save:e,current:t,onPick:n,onClose:r,rank})')
 patch('Mr,{save:e,current:i,','Mr,{save:levelAccess(e),rank:()=>E("rank"),current:i,')
 patch('}),(0,N.jsx)(R,{size:`icon`,variant:`ghost`,"aria-label":`Close level select`','}),_.createElement("button",{className:"levelRank",onClick:rank},"Leaderboard 🏆"),(0,N.jsx)(R,{size:`icon`,variant:`ghost`,"aria-label":`Close level select`')
 patch("n==='title'&&te==='rank'&&(0,N.jsx)(SunsetRanks,{close:()=>E(null)","te==='rank'&&(0,N.jsx)(SunsetRanks,{close:()=>E('select')")
 patch("n==='title'&&te==='profile'","te==='profile'")
 patch('t>=1&&t<=e.unlocked&&a(t)','t>=1&&t<=levelAccess(e).unlocked&&a(t)')
 patch("trackRun('start',e);","if(!arcRun&&e>levelAccess(t).unlocked)return;practice=!arcRun&&e>t.unlocked;trackRun('start',e);")
 patch("T(arcRun?'Daily · '","T(practice?'Practice · '+n.name:arcRun?'Daily · '")
 patch('j({totalDeaths:t.totalDeaths+1,attempts:', '!practice&&j({totalDeaths:t.totalDeaths+1,attempts:')
 patch('canSkip:!arcRun&&x>=Pa','canSkip:!practice&&!arcRun&&x>=Pa')
 patch('if(arcRun){arcFinish(D.current,j);', "if(practice){l({...victory(t,le.current),lines:['Practice clear · No rewards or ranking changes.']});r('cleared');return}if(arcRun){arcFinish(D.current,j);")
 patch("onClick:()=>openCredits(save.cowardCredits)},'🪙 '+save.cowardCredits+'  +'","onClick:()=>openDrops(save.cowardCredits)},'Credits 🪙 '+(arcPlayer?.credits||0)+' / '+save.cowardCredits")
 patch('function canUse(local,price,item){','function canUse(local,price,item){if((arcPlayer?.credits||0)>=price)return true;')
 patch('if(!wallet||wallet.balance<price||spending)return null',`if(spending)return null
 if(!item.startsWith('skip:')&&(arcPlayer?.credits||0)>=price){
  spending=true
  try{await rpc('shop-buy',{item,price});arcPlayer=(await rpc('me')).player;return -1}
  catch(e){alert(e.message);return null}finally{spending=false}
 }
 if(!wallet||wallet.balance<price)return null`)
 patch('if(charge===null){ka();return}Oa()', 'if(charge===null){ka();return}if(charge===-1){j({character:n.id});return}Oa()')
 patch('children:[`You have `,e.cowardCredits,` 🪙. Earn more by clearing levels or retrying.`]','children:[`Device: `,e.cowardCredits,` · Account: `,arcPlayer?.credits||0,` · Balances are separate.`]')
 patch('onClick:()=>openCredits(e.cowardCredits),children:`See bundles`','onClick:()=>openDrops(e.cowardCredits),children:`See drops`')
 patch("save.owned.length+(arcPlayer?.items?.length||0)","new Set([...save.owned,...(arcPlayer?.items||[])]).size")
}
