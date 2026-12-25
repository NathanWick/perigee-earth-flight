// A drawing of a shared build, as SVG text made only of numbers. The game and
// the builds page draw it on the spot, so no picture is ever stored.
globalThis.buildPicture=(geo,poses,turn=-32)=>{
 const spin=geo.rotation(turn,0,0),flat=p=>{const [x,y,z]=spin(p);return [x,-z*.88-y*.42,y*.88-z*.42]}
 const shade=(hex,k)=>'rgb('+[16,8,0].map(b=>Math.max(0,Math.min(255,Math.round(((hex>>b&255)*.8+38)*k)))).join()+')'
 const faces=[]
 for(const p of poses){
  const {axes:[x,y,z],center}=geo.bounds(p),h=Math.hypot(...geo.span(p))/2,w=p[6]*(p[12]?1:.94),t=p[12]||w,half=[h,w,t]
  const [a,b]=geo.miters(p)
  ;[x,y,z].forEach((n,i)=>{for(const side of [-1,1]){
   const out=geo.scale(n,side),v=spin(out)
   // Only the sides that look this way: the front, the top and one end.
   if(v[1]*-.88+v[2]*.42<=.001)continue
   const j=(i+1)%3,k=(i+2)%3,all=[x,y,z]
   const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,q])=>{
    const s=[0,0,0];s[i]=side;s[j]=u;s[k]=q
    const cut=s[0]<0?a:b,inset=cut?geo.trim(p,cut,s[1]*p[6]):0
    return flat(geo.add(center,all.reduce((sum,axis,m)=>geo.add(sum,geo.scale(axis,s[m]*(half[m]-(m?0:inset)))),[0,0,0])))
   })
   const light=i===0?1.42:.86+.34*Math.max(0,v[2])+.16*v[0]
   faces.push({deep:ring.reduce((n,q)=>n+q[2],0)/4,ring,color:shade(p[7],light)})
  }})
 }
 faces.sort((a,b)=>b.deep-a.deep)
 let l=Infinity,r=-Infinity,u=Infinity,d=-Infinity
 for(const {ring} of faces)for(const [x,y] of ring){l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);d=Math.max(d,y)}
 const size=Math.max(r-l,(d-u)*1.4,.5),pad=size*.05,n=v=>+v.toFixed(3)
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[(l+r)/2-size/2-pad,(u+d)/2-size/2.8-pad,size+2*pad,size/1.4+2*pad].map(n).join(' ')+'" stroke="#1d120c" stroke-opacity=".5" stroke-linejoin="round" stroke-width="'+n(size*.0018)+'">'+
  faces.map(f=>'<path fill="'+f.color+'" d="M'+f.ring.map(q=>n(q[0])+' '+n(q[1])).join('L')+'Z"/>').join('')+'</svg>'
}
