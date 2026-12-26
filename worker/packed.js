// Files under /build/ carry their content in their address (scripts/vite/client-bundle.mjs),
// so only those of the newest release exist. A page that was open before it can
// still ask for a map or sound of its own. It gets today's file of that name,
// as it always did, and must not keep it under the old address.
export async function packed(request,assets){
 const url=new URL(request.url),name=/^\/build\/[a-f0-9]{10}\/([\w/-]+\.\w+)$/.exec(url.pathname)?.[1]
 const found=name&&assets?await assets.fetch(new URL('/'+name,url).href):null
 if(!found?.ok)return new Response('Not found',{status:404,headers:{'cache-control':'no-store'}})
 const headers=new Headers(found.headers);headers.set('cache-control','no-store');headers.delete('etag')
 return new Response(found.body,{status:200,headers})
}
