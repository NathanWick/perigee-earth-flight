// The site that first brought this browser here, by name only. Anything after
// the address, such as what somebody searched for, is left out.
globalThis.visitSource=()=>{
 const store='nmc.from',plain=/^[a-z0-9][a-z0-9.-]{0,79}$/
 try{
  const before=localStorage.getItem(store)
  if(before&&plain.test(before))return before
  const named=new URLSearchParams(location.search).get('utm_source')?.toLowerCase()||''
  const from=document.referrer?new URL(document.referrer).hostname.replace(/^www\./,''):''
  const own=location.hostname.replace(/^www\./,'')
  const source=plain.test(named)?named:from!==own&&plain.test(from)?from:''
  if(source)localStorage.setItem(store,source)
  return source
 }catch{return ''}
}
