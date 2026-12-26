export default {
 async fetch(request,env){
  const {pathname,hostname}=new URL(request.url)
  if(!pathname.startsWith('/api/'))return env.ASSETS.fetch(request)
  if(hostname!=='playskillissue.pages.dev'||!env.GAME)return Response.json({accounts:false,payments:false,ads:false},{status:pathname==='/api/config'?200:403})
  return env.GAME.fetch(request)
 }
}
