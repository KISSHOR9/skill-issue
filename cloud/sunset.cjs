const fs=require('node:fs')
module.exports=patch=>{
 const read=file=>fs.readFileSync(file,'utf8')
 patch('</head>','<link rel=preload as=image href=/sky.webp><style>'+read('sunset.css')+'</style></head>')
 patch('let arcRun=null',read('sunset.js')+'\nlet arcRun=null')
 patch("n==='title'&&te!=='daily'&&(0,N.jsx)(Kr,{arcOpen:()=>E('daily'),save:e,",`
 n==='title'&&te==='rank'&&(0,N.jsx)(SunsetRanks,{close:()=>E(null),profile:()=>E('profile')}),
 n==='title'&&te==='profile'&&(0,N.jsx)(ArcProfile,{done:()=>E(null)}),
 n==='title'&&!['rank','profile','daily'].includes(te)&&(0,N.jsx)(SunsetHome,{open:E,save:e,`)
 patch('e.fillStyle=m.tint,e.globalAlpha=.4+h*.25','sunsetPaint(e,o,s,n);e.fillStyle=m.tint,e.globalAlpha=.025')
 patch('e.globalAlpha=.45;let te=', 'e.globalAlpha=0;let te=')


 patch('We(e,_,300,y,n.time,m,h,l)','void 0')
 patch('e.fillStyle=f,e.fillRect(-20,300,_+40,200),e.fillStyle=d,e.fillRect(-20,300,_+40,3)','sunsetFloor(e,_,y,n.level.id)')
 patch('e.fillRect(r+4,T(0,64),3,64),e.fillStyle=l','e.fillRect(r+4,T(0,64),3,64),e.fillStyle="#ff4269"')
}
