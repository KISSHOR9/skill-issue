const fs=require('fs')
module.exports=(patch,s,prices)=>{
 patch('characterId:e.character',"characterId:canEquipSkin(e.character,e)?e.character:'bean'")
 patch('function Oe(e){','const skinCatalog='+prices+';function Oe(e){')
 patch('function ke(e,t){','function ke(e,t){const state=skinState(e,t);if(arcPlayer?.items?.includes(e.id)||t.owned.includes(e.id))return {owned:true,cost:null};return state.owned?state:{...state,cost:skinCatalog[e.id].cost}}function skinState(e,t){')
 patch('function je(e){return e.unlock.kind===`credits`?e.unlock.cost:null}','function je(e){return skinCatalog[e.id]?.cost||null}')
 patch('function openCredits(balance){',fs.readFileSync('shop.js','utf8')+'\nfunction openCredits(balance){')
 patch("children:'100 levels 💀'}),(0,N.jsx)('button',{className:'arcOpen',onClick:arcOpen,children:'Daily ⚡'})","children:'100 levels · zero respect 💀'})")
 patch(",(0,N.jsx)(`button`,{type:`button`,className:`cc-open`,onClick:()=>openCredits(e.cowardCredits),children:`Credits 🪙`})","")
 patch('function Nr({save:e,onClose:t,onWipe:n})','function Nr({save:e,onClose:t,onWipe:n,open})')
 patch('onWipe:Ee})','onWipe:Ee,open:E})')
 patch('children:`Performance review 📉`}),', "children:'Performance review 📉'}),_.createElement('nav',{className:'recordLinks'},_.createElement('button',{onClick:()=>open('rank')},'Leaderboard 🏆'),_.createElement('button',{onClick:()=>open('profile')},'Profile'),_.createElement('button',{onClick:()=>openDrops(e.cowardCredits)},'Credits 🪙')),")
 patch("onClick:()=>openCredits(save.cowardCredits)},'🪙 '+save.cowardCredits+'  +'","onClick:()=>openDrops(save.cowardCredits)},'Drops · '+(arcPlayer?.credits||0)+' / '+save.cowardCredits")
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
