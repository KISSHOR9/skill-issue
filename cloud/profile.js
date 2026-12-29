let arcPlayer=cloud.accounts?(await rpc('me').catch(()=>({}))).player:null
let arcGoogle
function ArcProfile({done}){
 const el=_.createElement,ref=_.useRef(null)
 const [user,set]=_.useState(arcPlayer),[msg,tell]=_.useState(''),[name,rename]=_.useState(user?.name||''),[avatar,pick]=_.useState(user?.avatar||1)
 _.useEffect(()=>{
  if(user||!cloud.googleClient)return
  let alive=true
  async function login(){
   const {nonce}=await rpc('google-nonce')
   if(!arcGoogle)arcGoogle=new Promise((resolve,reject)=>{
    const s=document.createElement('script')
    s.src='https://accounts.google.com/gsi/client'
    s.onload=resolve;s.onerror=()=>{arcGoogle=null;reject(Error())}
    document.head.append(s)
   })
   await arcGoogle
   if(!alive)return
   window.google.accounts.id.initialize({client_id:cloud.googleClient,nonce,callback:async({credential})=>{
    if(!alive)return
    try{
     await rpc('google-login',{credential})
     arcPlayer=(await rpc('me')).player
     if(!arcPlayer)throw Error()
     set(arcPlayer);rename(arcPlayer.name||'');pick(arcPlayer.avatar||1)
    }catch{tell('Sign-in failed. Reopen Profile to retry.')}
   }})
   window.google.accounts.id.renderButton(ref.current,{theme:'filled_black',size:'large'})
  }
  login().catch(()=>tell('Google unavailable. Reopen Profile to retry.'))
  return ()=>{alive=false}
 },[user])
 const act=(label,onClick)=>el('button',{onClick},label)
 async function save(){
  try{arcPlayer=await rpc('profile',{name:name.trim(),avatar});done()}catch(e){tell(e.message)}
 }
 return el('section',{className:'arcHub'},
  el('header',null,el('strong',null,'PLAYER PROFILE'),user?.admin&&act('Admin',()=>location.assign('/admin.html')),act('Back',done)),
  el('p',null,'Campaign rankings use your nickname and avatar.'),
  user?el('article',null,
   user.uid&&el('strong',null,'UID '+user.uid+' · '+(user.credits||0)+' account credits'),
   el('input',{placeholder:'Nickname',value:name,maxLength:16,onChange:e=>rename(e.target.value)}),
   act('Save profile',save),act('Sign out',async()=>{try{await rpc('signout');arcPlayer=null;done()}catch(e){tell(e.message)}}),
   el('output',null,msg),
   ['Classic','Memes','Cool','Comic'].map((group,g)=>el('section',{key:group},el('h2',null,group),
    el('div',{className:'arcFaces'},Array.from({length:16},(_,i)=>{
     const n=g*16+i+1
     return el('button',{key:n,'aria-pressed':avatar===n,onClick:()=>pick(n)},el('img',{alt:group+' '+(i+1),src:'/avatars/'+n+'.webp'}))
    }))))):el('article',null,el('div',{ref}),el('output',null,msg||(!cloud.googleClient?'Google login is not configured yet. You can play locally.':''))))
}
