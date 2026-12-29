const fs=require('node:fs')
module.exports=patch=>{
 const read=file=>fs.readFileSync(file,'utf8')
 patch('</head>','<style>'+read('sunset.css')+'</style></head>')
 patch('let arcRun=null',read('sunset.js')+'\nlet arcRun=null')
 patch("n==='title'&&te!=='daily'&&(0,N.jsx)(Kr,{arcOpen:()=>E('daily'),save:e,",`
 n==='title'&&te==='rank'&&(0,N.jsx)(SunsetRanks,{close:()=>E(null),profile:()=>E('profile')}),
 n==='title'&&te==='profile'&&(0,N.jsx)(ArcProfile,{done:()=>E(null)}),
 n==='title'&&!['rank','profile','daily'].includes(te)&&(0,N.jsx)(SunsetHome,{open:E,save:e,`)


 patch('We(e,_,300,y,n.time,m,h,l)','void 0')
 patch('e.fillRect(r+4,T(0,64),3,64),e.fillStyle=l','e.fillRect(r+4,T(0,64),3,64),e.fillStyle="#ff4269"')
}
