'use strict'
// The ground of worlds without air. The same craters are drawn from orbit
// and underfoot: each is one hash per cell, so nothing is stored or loaded.
// They are light and shade only. The ground you stand on, dig and build on
// keeps its shape.
const regolith=(()=>{
 // Bowl and rim of at most one crater in each cell. Returns how the ground
 // tilts, and how much of the bowl is fresh and pale.
 const shader=`
   vec3 cellHash(vec2 id){
    uvec2 q=uvec2(ivec2(id)+ivec2(65536));
    uint n=q.x*1597334677u^q.y*3812015801u;
    n=(n^(n>>15))*2246822519u;n^=n>>13;
    return vec3(n&1023u,(n>>10)&1023u,(n>>20)&1023u)/1023.;
   }
   vec3 craters(vec2 p,float size,float wrap,float blur,float share){
    vec2 at=p/size,id=floor(at);
    vec3 h=cellHash(wrap>0.?mod(id,wrap):id);
    if(h.z>share)return vec3(0.);
    float r=.07+.25*fract(h.z*37.)*fract(h.z*37.);
    vec2 c=.5+(h.xy-.5)*(1.-3.1*r),q=at-id-c;
    float d=length(q)/r,soft=blur/(size*r);
    float seen=1.-smoothstep(.16,.75,soft);
    if(d>1.55||seen<=0.)return vec3(0.);
    float bowl=d*(1.-smoothstep(.74-soft,1.02+soft,d));
    float rim=smoothstep(.88-soft,1.05,d)*(1.-smoothstep(1.06,1.55,d));
    float age=.35+.65*fract(h.x*19.);
    return vec3(q/max(1.e-5,length(q))*(.62*bowl-.34*rim)*age*seen,(rim*.10-bowl*.07)*age*seen);
   }`
 // Close ground. delta is metres from the eye, near repeats every
 // 1024 m and stays exact, world is the coarse address of the pixel.
 const ground=shader+`
   vec3 airlessGround(vec3 col,vec2 world,vec2 near,vec2 ray,float dist,vec2 key,float day){
    float blur=max(length(dFdx(ray)),length(dFdy(ray)));
    float plain=texture(grass,world/5760.).r+texture(grass,world.yx/1970.).g-.9;
    // Whole craters fade with the age of the ground. Choosing them per pixel
    // would cut them off along a line.
    float worn=clamp(.75+.9*plain,.35,1.15);
    vec3 pit=craters(world,1310.,0.,blur,.72)+craters(world+371.,356.,0.,blur,.5)*worn;
    pit+=craters(near,64.,16.,blur,.5)*.85*worn+craters(near+9.,16.,64.,blur,.4)*.7*worn;
    if(dist<90.)pit+=craters(near+2.7,4.,256.,blur,.35)*.55*worn;
    // Low sun draws long relief. Keep a floor of light in every hollow.
    float shade=(1.-dot(pit.xy,key))/sqrt(1.+dot(pit.xy,pit.xy));
    col*=mix(1.,clamp(shade,.22,1.5),day);
    vec2 tile=near/1024.;
    float mottled=texture(grass,mat2(3.,-2.,2.,3.)*tile).g+.5*texture(grass,mat2(11.,7.,-7.,11.)*tile).r-.68;
    float fine=texture(grass,mat2(61.,-37.,37.,61.)*tile).g+.6*texture(grass,mat2(211.,97.,-97.,211.)*tile).g-.75;
    col*=1.+pit.z+.20*mottled*(1.-smoothstep(300.,2600.,dist))+.24*fine*(1.-smoothstep(9.,85.,dist));
    return col;
   }`
 return {shader,ground}
})()
if(typeof globalThis!=='undefined')globalThis.regolith=regolith
