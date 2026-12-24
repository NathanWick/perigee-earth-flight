'use strict'
// Mountainsides from about 60 m to a few kilometres away: cliffs with rock
// bands, scree under them, gullies, snow that keeps to the ledges and brush
// on the slopes. The terrain mesh has only one corner every 16 to 64 m there.
// Everything here is colour and light on that mesh, worked out per pixel from
// the place itself. The land, its height and its collision stay as they are.
//
// One small volume of rock relief (its slope in three directions, and its
// height) is read at three sizes. Reading it in space instead of on the map
// keeps steep walls from smearing, and its smaller copies average to nothing,
// so detail leaves with distance by itself, without a visible edge.
const mountainside=(()=>{
 const side=64,UNIT=31
 const shader=`
   uniform highp sampler3D crags;
   // Windings per 1024 m, the span at which the camera's chart position wraps.
   // Entries stay even, so a halved east axis still winds a whole number.
   vec4 crag(vec3 p,vec2 wind,float squeeze,float lift,float px){
    float turns=length(wind)/1024.;
    mat2 m=mat2(wind.x,-wind.y,wind.y,wind.x)/1024.;
    vec3 q=vec3(m*vec2(p.x*squeeze,p.y),p.z*turns*lift);
    vec4 v=textureLod(crags,q,max(0.,log2(px*turns*${side}.)))*2.-1.;
    v.xy=transpose(m)*v.xy/turns;
    return v;
   }
   // paint: ground colour in full daylight, haze included. at: chart place
   // wrapped at 1024 m, and height. country: slow change over kilometres. form: slope and folds of the wider land.
   vec3 mountainside(vec3 paint,vec3 delta,vec3 at,vec3 face,float grade,vec3 dx,vec3 dy,float dist,vec4 form,float formed,float country,float fog,vec3 haze,vec3 key,float amount){
    // Going far north the chart is squeezed east to west. Halve that axis
    // there. The change happens where the detail has faded out.
    float squeeze=chartEast<.66?.5:1.;
    amount*=(1.-smoothstep(7000.,12000.,dist))*smoothstep(0.,.012,abs(chartEast-.66));
    // Each triangle is flat and has a slope of its own. Keep the way it faces,
    // but lean it as the place does, or light and snow would change at its edges.
    face=normalize(vec3(face.xy*grade/max(length(face.xy),.0001),1.));
    // The survey adds the folds that are smaller than the mesh.
    grade=mix(grade,length((form.xy*255.-128.)/127.),.45*formed);
    if(grade<.03||amount<=.004||fog>.985)return paint;
    float a2=dot(dx,dx),b2=dot(dy,dy);
    // A slope seen edge on: closer to its short side, but not all the way.
    float px=sqrt(mix(min(a2,b2),max(a2,b2),.3));
    // From high up the engine's own colours take over again.
    amount*=1.-smoothstep(12.,34.,px);
    if(amount<=.004)return paint;
    vec4 broad=crag(at,vec2(2.,2.),squeeze,1.,px);
    vec4 middle=crag(at+vec3(0.,0.,9.*broad.a),vec2(12.,8.),squeeze,.8,px);
    vec4 small=dist<2600.?crag(at,vec2(52.,-30.),squeeze,.9,px)*(1.-smoothstep(1700.,2600.,dist)):vec4(0.);
    vec4 fine=dist<200.?crag(at,vec2(174.,102.),squeeze,1.,px)*(1.-smoothstep(90.,200.,dist)):vec4(0.);
    // Rock faces stay rock all the way up to the player. Grass and brush on a
    // slope hand over to the blades and stones that stand there. The relief
    // breaks up the line, or it would follow the triangles of the mesh.
    grade=max(0.,grade+.13*broad.a+.17*middle.a+.12*small.a+.05*fine.a);
    amount*=smoothstep(.05,.27,grade)*mix(smoothstep(24.,120.,dist),1.,smoothstep(.38,.74,grade));
    if(amount<=.004)return paint;
    float crest=clamp(((form.z*255.-128.)*.5+(form.w*255.-128.))/127.,-1.,1.)*formed;
    float rough=.5*broad.a+.34*middle.a+.12*small.a+.55*country;

    // What the engine painted here, read from its colour.
    vec3 bare=max((paint-haze*fog)/max(.02,1.-fog),vec3(0.));
    float lum=dot(bare,vec3(.3,.52,.18));
    float leafy=clamp((bare.g-max(bare.r,bare.b))/max(.05,lum)*7.,0.,1.);
    // The mesh carries the snow line from corner to corner. Fray it, or it
    // would run in a row of triangles along the foot of a wall.
    float fray=.20*middle.a+.16*small.a+.10*broad.a+.05*fine.a;
    float white=smoothstep(.36,.66,bare.b+fray)*smoothstep(-.10,.03,bare.b-bare.r);
    // How much snow the engine laid here, without the fray. Rock below it shows
    // its own colour, not that of the snow.
    float snowy=smoothstep(.50,.72,bare.b)*smoothstep(-.10,.0,bare.b-bare.r);
    float warm=smoothstep(.10,.30,(bare.r-bare.b)/max(.05,lum)-.12)*(1.-leafy);

    // Light on the folds, as the engine lights the mesh itself.
    vec3 bump=1.05*broad.xyz+.85*middle.xyz+.6*small.xyz+.4*fine.xyz;
    float cliff=smoothstep(-.10,.15,grade-.74+.45*rough+.25*crest+.10*(1.-leafy)-.10*leafy);
    // Bare ribs also break through gentler slopes.
    cliff=max(cliff,smoothstep(.34,.50,rough+.2*crest+.13*warm)*smoothstep(.10,.27,grade)*(1.-.5*leafy));
    bump*=mix(.36,.92,cliff)*(1.-.35*white*(1.-cliff));
    vec3 n=normalize(face-(bump-face*dot(bump,face)));
    vec3 sun=normalize(key);
    float level=clamp(dot(face,sun)*.78+.2+face.z*.18,0.,1.),lit=clamp(dot(n,sun)*.78+.2+n.z*.18,0.,1.);
    const vec3 sky=vec3(.50,.60,.73),day=vec3(.71,.57,.38);
    vec3 before=sky+level*day,after=sky+lit*day;
    // Little sky reaches the bottom of a crack.
    after*=1.+.25*clamp(middle.a+.5*small.a+.5*fine.a+.4*broad.a,-1.,.45);
    vec3 look=bare/before;
    look=mix(look,vec3(.80,.82,.85),.5*white);

    // Beds of rock run level through the mountain, a little folded.
    float bed=at.z+21.*broad.a+5.*middle.a;
    float beds=.55*sin(bed*.23+1.9*sin(bed*.051))*(1.-smoothstep(7.,16.,px))+.45*sin(bed*.83+1.3*sin(bed*.19))*(1.-smoothstep(2.,5.,px));
    vec3 stone=mix(vec3(.50,.47,.435),vec3(.42,.405,.39),smoothstep(-.3,.4,broad.a));
    stone=mix(stone,look*vec3(.86,.80,.77),max(warm,.2*(1.-leafy))*(1.-max(white,snowy)));
    stone*=1.+.15*beds+.18*small.a+.14*middle.a+.12*fine.a;

    // Loose stones collect below the cliffs and in the hollows.
    float scree=smoothstep(.34,.5,grade)*(1.-smoothstep(.72,.98,grade))*smoothstep(-.05,.35,-rough-.5*crest+.12+.5*(grade-.45));
    vec3 rubble=mix(vec3(.47,.45,.42),look*vec3(1.02,.98,.95),max(warm,.3))*(1.+.42*small.a+.12*middle.a);

    // Brush and low trees stand in clumps and avoid the ribs.
    float clump=smoothstep(.02,.30,middle.a*.7-broad.a*.5+small.a*.5-.3*crest)*leafy;
    // Dry ground carries single shrubs in place of a cover.
    float shrub=smoothstep(.27,.50,mix(small.a,.8*middle.a,smoothstep(1.,4.,px))+.3*middle.a)*warm*(1.-smoothstep(8.,24.,px));
    vec3 soil=look*(1.+(.16+.05*warm)*middle.a+.18*small.a+(.14+.08*warm)*broad.a);
    soil=mix(soil,vec3(.27,.29,.17),.58*shrub);
    soil=mix(soil,look*vec3(.50,.62,.52),.62*clump);

    // Snow lies on ledges and in gullies, and slides off steep faces.
    float ledge=smoothstep(.46,.74,n.z-.22*rough);
    float drift=max(white,snowy*(1.-cliff))*mix(1.,ledge,cliff);
    float bareRock=cliff*(1.-drift);
    // Up close snow ends in a ragged edge and the rock beyond it is all rock.
    // Half of each would look like a stain.
    float near=max(white,snowy)*(1.-smoothstep(.12,.45,px)),crisp=smoothstep(.27,.37,bareRock*amount+(.28*small.a+.34*fine.a)*smoothstep(.0,.22,bareRock*amount));
    bareRock=mix(bareRock,crisp,near);
    amount=max(amount,crisp*near);
    // Melting snow keeps the rock beside it wet and dark.
    stone*=1.-.30*near;
    float loose=scree*(1.-cliff)*(1.-.85*white);
    vec3 skin=mix(soil,rubble,.8*loose);
    skin=mix(skin,stone,.92*bareRock);
    vec3 result=min(skin*after,vec3(1.05));
    return mix(paint,mix(result,haze,fog),amount);
   }`
 // Rock relief that repeats on every side: folded noise for ribs and cracks,
 // with broken blocks set into it. Returns height and its slope as bytes.
 function volume(n=side){
  let seed=71
  const next=()=>(seed=Math.imul(seed,48271)%2147483647)/2147483647
  const mask=n-1,z=new Float32Array(n*n*n)
  const ease=t=>t*t*t*(t*(6*t-15)+10)
  for(const [cells,gain,fold] of [[4,.40,1],[8,.27,1],[16,.17,1],[32,.10,0]]){
   const g=new Float32Array(cells**3);for(let i=0;i<g.length;i++)g[i]=2*Math.abs(next())-1
   const lo=new Int32Array(n),hi=new Int32Array(n),f=new Float32Array(n)
   for(let i=0;i<n;i++){const p=(i+.5)*cells/n;lo[i]=Math.floor(p);hi[i]=(lo[i]+1)%cells;f[i]=ease(p-lo[i])}
   for(let k=0,o=0;k<n;k++)for(let j=0;j<n;j++){
    const a=(lo[k]*cells+lo[j])*cells,b=(lo[k]*cells+hi[j])*cells,c=(hi[k]*cells+lo[j])*cells,d=(hi[k]*cells+hi[j])*cells
    const w=f[k],v=f[j]
    for(let i=0;i<n;i++,o++){
     const p=lo[i],q=hi[i],u=f[i]
     const s=g[a+p]+(g[a+q]-g[a+p])*u,t=g[b+p]+(g[b+q]-g[b+p])*u,x=g[c+p]+(g[c+q]-g[c+p])*u,y=g[d+p]+(g[d+q]-g[d+p])*u
     const e=s+(t-s)*v,h=e+(x+(y-x)*v-e)*w
     z[o]+=gain*(fold?1-3.4*Math.abs(h):h)
    }
   }
  }
  let mean=0;for(const v of z)mean+=v;mean/=z.length
  let spread=0;for(let i=0;i<z.length;i++){z[i]-=mean;spread+=z[i]*z[i]}
  spread=Math.sqrt(spread/z.length)
  const out=new Uint8Array(4*z.length),byte=v=>Math.round(127.5+127.5*Math.max(-1,Math.min(1,v)))
  // A typical height is .36, a typical slope about .45.
  const tall=.36/spread,steep=tall*n/22
  for(let k=0,o=0;k<n;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++,o++){
   out[4*o]=byte((z[o-i+(i+1&mask)]-z[o-i+(i-1&mask)])*steep)
   out[4*o+1]=byte((z[o+((j+1&mask)-j)*n]-z[o+((j-1&mask)-j)*n])*steep)
   out[4*o+2]=byte((z[o+((k+1&mask)-k)*n*n]-z[o+((k-1&mask)-k)*n*n])*steep)
   out[4*o+3]=byte(z[o]*tall)
  }
  return out
 }
 let bytes
 function attach(gl,loc){
  const target=gl.TEXTURE_3D
  gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(target,gl.createTexture())
  gl.texStorage3D(target,7,gl.RGBA8,side,side,side)
  gl.texSubImage3D(target,0,0,0,0,side,side,side,gl.RGBA,gl.UNSIGNED_BYTE,bytes??=volume())
  gl.generateMipmap(target)
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(target,axis,gl.REPEAT)
  gl.uniform1i(loc('crags'),UNIT)
 }
 return {shader,volume,attach,unit:UNIT,side}
})()
globalThis.mountainside=mountainside
