// CSS backgrounds have no error event. Watch the same URL once per sheet
// when its menu first opens. A successful retry repairs every tile using it,
// including previews already drawn and copies in the centre of a wheel.
;(()=>{
 const root=document.documentElement,checked=new Map()
 const delays=[180,800]
 function retryURL(url,i){
  const next=new URL(url,document.baseURI)
  next.searchParams.set('artRetry',i)
  return next.href
 }
 function check(key,style){
  if(checked.get(key)>Date.now())return
  const property='--art-'+key
  const src=style.getPropertyValue(property).trim().match(/^url\(["']?([^"')]+)["']?\)$/)?.[1]
  if(!src)return
  checked.set(key,Infinity)
  const image=new Image()
  let attempt=0
  image.onload=()=>{
   if(attempt)root.style.setProperty(property,'url("'+image.src+'")')
   root.classList.remove('missing-'+key)
  }
  image.onerror=()=>{
   root.classList.add('missing-'+key)
   if(attempt===delays.length){
    // Allow a subsequent visit to recover after a longer outage.
    checked.set(key,Date.now()+30000)
    return
   }
   const delay=delays[attempt++]
   setTimeout(()=>{image.src=retryURL(src,attempt)},delay)
  }
  image.src=src
 }
 // Observe only visibility changes on the menu shells. No artwork scan in
 // the game loop, and no extra downloads during terrain initialization.
 function watch(id,keys){
  const element=document.getElementById(id)
  if(!element)return
  const dialog=element.localName==='dialog'
  new MutationObserver(()=>{
   if(dialog?!element.open:element.hidden)return
   const style=getComputedStyle(root)
   for(const key of keys.split(' '))check(key,style)
  }).observe(element,{attributeFilter:[dialog?'open':'hidden']})
 }
 watch('menu','choices travel world foot pilot tremor')
 watch('padWheel','pilots')
 watch('itemDial','choices animals snacks weather pilots moon zoo park city')
 watch('quickFind','choices animals weather pilots')
 watch('drawer','choices animals snacks moon zoo park city')
 watch('fieldCard','animals')
 // Travel cards and search results also contain ordinary image elements.
 document.addEventListener('error',e=>{
  const img=e.target
  if(img.localName!=='img'||!img.closest('#menu,#drawer,#quickFind,#itemDial'))return
  const url=new URL(img.src),i=Number(url.searchParams.get('artRetry')||0)
  if(url.origin!==location.origin||!Number.isInteger(i)||i<0||i>=delays.length)return
  setTimeout(()=>{
   if(img.isConnected&&img.src===url.href)img.src=retryURL(url,i+1)
  },delays[i])
 },true)
})()
