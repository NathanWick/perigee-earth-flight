// Limbs and torsos drawn as parts. The engine still decides where every joint
// is; it hands over a short list of tubes, ovals and swelling limbs, and the
// graphics card builds their triangles, lights them and lays the coat on. The
// tongues of a fire go the same way. Clothes, faces and hair are grids of
// points that stay on the card, so only the frame that wears them is sent.
// People and hands are kept there whole, and only their bones are sent. The
// sums repeat corner and wear in source/body-chip.h: change both together.
globalThis.bodyChip=(()=>{
 const SKIN=20,RING=21,SPOT=22,SKINS=512,WIDE=64,TALL=256,SPOTS=512,SPOTROWS=416
 const ROUND=7,POINT=56,POINTS=240000,FACES=420000  // see source/kept.h
 const work=chipWork.choice({key:'perigee.bodyChip',name:'Bodies',button:'bodyMode',note:'Who builds the bodies of herds and crowds'})
 // Goes into the vertex shader of the surface, so bodies keep the same light,
 // fur, fog, shadows and lamps in both versions.
 const shader=`
  layout(location=8) in vec4 partAt;         // or which ring, or sheet and row
  layout(location=9) in vec4 partX;
  layout(location=10) in vec4 partY;
  layout(location=11) in vec4 partZ;
  layout(location=12) in vec4 partBase;
  layout(location=13) in vec4 partLit;
  layout(location=14) in float partPose;     // the row where the bones of a kept body start
  uniform ivec2 partShape;                   // 1 oval, 2 tube, 3 cone, 4 ball, 5 rings, 6 flame, and its sides
                                             // 7 kept body, and whether its bends keep their length
  uniform vec4 partSun;                      // where the sun stands, east ratio
  uniform vec3 partShade[4];                 // what a colour keeps, gains and has at least, and the haze
  uniform highp sampler2D partSkins,partRings,partSpots;
  float bodyRamp(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
  vec3 bodyInk(vec3 c){return floor(clamp(c,0.,255.));}
  // A sheet: its frame in q[1] to q[3], and how far it swings along one axis.
  vec4 sheetSpot(int first,int i,int j,int sides,int part){int k=first+j*(sides+1)+i;return texelFetch(partSpots,ivec2(2*(k%512)+part,k/512),0);}
  vec3 sheetPlace(vec4 q[6],int i,int j){
   int first=int(q[0].w+.5),sides=int(q[3].w+.5);
   vec4 p=sheetSpot(first,i,j,sides,0);float lift=sheetSpot(first,i,j,sides,1).w;
   int axis=int(q[2].w+.5);p[axis]+=p.w*q[1].w+lift*abs(q[1].w);
   return q[1].xyz*p.x+q[2].xyz*p.y+q[3].xyz*p.z;
  }
  // A kept body. Its point comes as place, direction, slide and colour, then
  // three bones, three weights, what it slides by, and how deep a fold it is in.
  vec4 poseSpot(int k){k+=6*int(partPose+.5);return texelFetch(partRings,ivec2(k%384,k/384),0);}
  mat3 poseTurn(int bone){return mat3(poseSpot(2+4*bone).xyz,poseSpot(3+4*bone).xyz,poseSpot(4+4*bone).xyz);}
  // Mixing two bones shortens a bend, so stretch it back about the joint.
  vec3 posePair(int a,int b,float t,float size,out vec3 normal){
   mat3 A=poseTurn(a),B=poseTurn(b);
   vec3 joint=vec3(poseSpot(2+4*b).w,poseSpot(3+4*b).w,poseSpot(4+4*b).w),d=partAt.xyz-joint;
   vec3 v=mix(A*d,B*d,t);normal=normalize(mix(A*partX.xyz,B*partX.xyz,t));
   if(t>0.&&t<1.)v*=size*sqrt(dot(d,d)/max(1e-12,dot(v,v)));
   v+=B*joint;
   return poseSpot(5+4*b).xyz+vec3(v.x*partSun.w,v.yz);
  }
  void keptCorner(out vec3 at,out vec4 ink){
   vec4 mood=poseSpot(0);ivec3 bone=ivec3(partBase.xyz+.5);
   vec3 weight=vec3(partBase.w,partLit.xy)/255.,n;
   if(partShape.y>0){
    at=posePair(bone.x,bone.y,weight.x,mood.w,n);
    if(weight.z>0.){vec3 other,o=posePair(1,bone.z,weight.y,mood.w,other);at=mix(at,o,weight.z);n=mix(n,other,weight.z);}
   }else{
    vec3 rest=partAt.xyz+(partLit.z>1.5?partY.xyz*mood.y:partLit.z>.5?partY.xyz*mood.x:vec3(0.));
    at=n=vec3(0.);
    for(int k=0;k<3;k++)if(weight[k]>0.){
     mat3 turn=poseTurn(bone[k]);vec3 v=turn*rest;
     at+=(poseSpot(5+4*bone[k]).xyz+vec3(v.x*partSun.w,v.yz))*weight[k];n+=turn*partX.xyz*weight[k];
    }
   }
   n=normalize(n);at*=axes;
   float l=clamp(dot(n,partSun.xyz)*.78+.2+n.z*.18,0.,1.)*(1.-.28*partLit.w/255.);
   ink=vec4(bodyInk(mix(partZ.xyz*(partShade[0]+partShade[1]*l)+partShade[2],partShade[3],mood.z)),255.)/255.;
  }
  // The coat, build and pose of one animal, on a corner in front of the eye.
  void bodyWear(inout vec3 at,inout vec3 c,inout float code,int row){
    vec4 q[8];for(int i=0;i<7;i++)q[i]=texelFetch(partSkins,ivec2(i,row),0);
    vec3 delta=at-q[0].xyz;float size=q[3].w;
    float up=dot(delta,q[3].xyz)/size,ahead=dot(delta,q[1].xyz)/size,side=dot(delta,q[2].xyz);
    if(q[1].w>0.){
     at+=q[2].xyz*(q[0].w*side);
     c=bodyInk(c*vec3(q[1].w+q[2].w,q[1].w,q[1].w-q[2].w));
    }
    if(q[4].w>0.)at+=(q[4].xyz+q[5].xyz*bodyRamp(.23,.93,ahead))*bodyRamp(.06,.58,up);
    if(q[5].w>.001)c=bodyInk(mix(c,vec3(.92,.89,.75)*dot(c,vec3(.3,.58,.12)),.74*q[5].w));
    if(q[6].x>0.)at-=q[3].xyz*(min(max(0.,up)*.52,.26+.16*bodyRamp(.12,.7,ahead))*size*q[6].x);
    if(q[6].z>0.){
     side/=size;
     int u=int(clamp(32.+ahead*15.+side*3.,0.,63.)),v=int(clamp((q[6].y==1.?16.:7.)+up*10.+side*6.,0.,31.));
     int bits=u+64*v+2048*int(q[6].y+.5);
     ivec3 low=ivec3(bits&3,(bits>>2)&3,(bits>>4)&3);
     c=vec3((ivec3(c)&ivec3(252))|low);code=float(80+(bits>>6));
    }
  }
  vec3 bodyUnfold(float v){
   float a=floor(v/4096.);vec2 e=vec2(a,v-a*4096.)/4095.*2.-1.;float z=1.-abs(e.x)-abs(e.y);
   if(z<0.)e=(1.-abs(e.yx))*vec2(e.x<0.?-1.:1.,e.y<0.?-1.:1.);
   return normalize(vec3(e,z));
  }
  // One corner of a part: where it is in front of the eye and its colour, as
  // the engine packs it.
  void bodyCorner(out vec3 at,out vec4 ink){
   int n=partShape.y,id=gl_VertexID,round_,along;
   vec3 n_,from,c;
   if(partShape.x==5){
    int k=id%6,far=k==2||k==4||k==5?1:0,line=int(partAt.y+.5),row=int(partAt.x+.5)+(line>0?0:far);
    round_=id/6+(k==1||k==2||k==4?1:0);
    ivec2 cell=ivec2(6*(row%64),row/64);
    vec4 q[6];for(int i=0;i<6;i++)q[i]=texelFetch(partRings,cell+ivec2(i,0),0);
    vec3 col;
    if(line>0){
     int i=round_,j=line-1+far,rows=int(q[5].y+.5);bool wrap=q[4].w>.5;
     if(q[2].w<-1.5){
      // A finished piece of skin: its points know their direction.
      int first=int(q[0].w+.5);
      vec3 p=sheetSpot(first,i,j,n,0).xyz;vec4 dye=sheetSpot(first,i,j,n,1);
      p=q[1].xyz*p.x+q[2].xyz*p.y+q[3].xyz*p.z;
      n_=bodyUnfold(dye.w);n_=q[1].xyz*n_.x+q[2].xyz*n_.y+q[3].xyz*n_.z;
      at=(q[0].xyz+vec3(p.x*partSun.w,p.yz))*axes;
      col=dye.xyz*(partShade[0]+partShade[1]*clamp(dot(n_,partSun.xyz)*.78+.2+n_.z*.18,0.,1.))+partShade[2];
      c=bodyInk(mix(col,partShade[3],q[5].x));float code=255.;
      if(q[5].w>.5)bodyWear(at,c,code,int(q[5].w-.5));
      ink=vec4(c,code)/255.;return;
     }
     vec3 p=sheetPlace(q,i,j);
     vec3 x=sheetPlace(q,i<n?i+1:wrap?1:n,j)-sheetPlace(q,i>0?i-1:wrap?n-1:0,j),y=sheetPlace(q,i,min(j+1,rows))-sheetPlace(q,i,max(j-1,0));
     vec3 outward=p-(q[1].xyz*q[4].x+q[2].xyz*q[4].y+q[3].xyz*q[4].z);
     n_=cross(x,y);
     if(dot(n_,n_)<1e-14)n_=outward;
     n_=normalize(dot(n_,outward)<0.?-n_:n_);
     at=q[0].xyz+vec3(p.x*partSun.w,p.yz);
     col=sheetSpot(int(q[0].w+.5),i,j,n,1).xyz;
    }else{
    float turn=6.283185307*float(round_%n)/float(n),x=cos(turn),y=sin(turn);
    float w=q[0].w,d=q[1].w;
    at=q[0].xyz+q[1].xyz*(w*x)+q[2].xyz*(d*y);
    n_=normalize(q[1].xyz*(x*d)+q[2].xyz*(y*w)-q[5].yzw*(q[2].w*x*x*d+(q[3].w*y+q[4].w)*y*w));
    // The offset from the eye is stretched already, what is added is not.
    at.x+=(partSun.w-1.)*(at.x-q[0].x);
    col=mix(q[3].xyz,q[4].xyz,.5+.5*cos(2.*turn));
    }
    at=at*axes;
    col=col*(partShade[0]+partShade[1]*clamp(dot(n_,partSun.xyz)*.78+.2+n_.z*.18,0.,1.))+partShade[2];
    ink=vec4(bodyInk(mix(col,partShade[3],q[5].x)),255.)/255.;
    return;
   }
   if(partShape.x==6){
    int sides=n>1?5:3,rows=n>1?7:n==1?4:3,full=6*sides*(rows-2),k,r,j;
    if(id<full){r=id/(6*sides);j=id%(6*sides)/6;k=id%6;}else{r=rows-2;j=(id-full)/3;k=(id-full)%3;}
    if(k==1||k==4||k==5)r++;
    if(k==2||k==3||k==5)j=(j+1)%sides;
    float u=float(r)/float(rows-1),len=partY.x,bend=.11*len*sqrt(u);
    float wide=r==rows-1?0.:partY.y*(.55+1.5*u)*(1.-u)*(1.12+.1*sin(partZ.z-6.*u)),turn=6.283185307*float(j)/float(sides)+partY.z+1.6*u;
    vec3 hot=vec3(255.,212.,94.),mid=vec3(255.,160.,44.),low=vec3(244.,96.,26.),tip=vec3(184.,42.,16.);
    c=u<.34?mix(hot,mid,u*2.95):u<.7?mix(mid,low,(u-.34)*2.78):mix(low,tip,(u-.7)*3.33);
    from=vec3(partX.xy*(u*u*len)+vec2(bend*sin(partZ.x-5.2*u)+cos(turn)*wide,bend*cos(partZ.y-4.6*u)+sin(turn)*wide),partX.z*u);
    from.x*=partSun.w;at=(partAt.xyz+from)*axes;
    ink=vec4(bodyInk(c*partBase.x),64.)/255.;
    return;
   }
   if(partShape.x==1||partShape.x==4){
    int rows=partShape.x==4?(n>9?6:n>6?4:3):n>=7?5:3,strip=2*rows-2,t=id/3,k=id%3,s=t%strip;
    round_=t/strip;along=(s+1)/2;             // the corner both triangles share
    if((s&1)==1){if(k>0)round_++;if(k==2)along++;}
    else{if(k==1)round_++;if(k>0)along++;}
    float turn=6.283185307*float(round_%n)/float(n),lift=3.141592654*(float(along)/float(rows)-.5);
    vec3 w=vec3(cos(turn)*cos(lift),sin(turn)*cos(lift),sin(lift));
    if(along==0||along==rows)w=vec3(0.,0.,along==0?-1.:1.);
    from=partX.xyz*w.x+partY.xyz*w.y+partZ.xyz*w.z;
    n_=normalize(partX.xyz*(w.x/(partY.w*partY.w))+partY.xyz*(w.y/(partZ.w*partZ.w))+partZ.xyz*(w.z/(partBase.w*partBase.w)));
   }else{
    int each=partShape.x==2?6:3,k=id%each;
    round_=id/each+(k==1||k==4||k==5?1:0);along=k==2||k==3||k==5?1:0;
    float turn=6.283185307*float(round_%n)/float(n),reach=length(partX.xyz);
    vec3 f=partX.xyz/max(.0000001,reach);
    vec3 v=partY.xyz*cos(turn)+cross(f,partY.xyz)*sin(turn);
    from=v*(along==1?partZ.w:partY.w)+partX.xyz*float(along);
    n_=normalize(v+f*((partY.w-partZ.w)/max(.0001,reach)));
   }
   from.x*=partSun.w;
   at=(partAt.xyz+from)*axes;
   c=bodyInk(partBase.xyz+partLit.xyz*clamp(dot(n_,partSun.xyz)*.78+.2+n_.z*.18,0.,1.));
   float code=255.;
   if(partX.w>-.5){
    bodyWear(at,c,code,int(partX.w+.5));
   }
   ink=vec4(c,code)/255.;
  }`
 // The end repeats how the shader reads the fur out of a colour.
 const main=`if(partShape.x>0){
     vec3 spot;vec4 ink;
     if(partShape.x==7)keptCorner(spot,ink);else bodyCorner(spot,ink);
     point=spot;paint=ink.rgb;receiveSun=ink.a<.3?ink.a:1.;pelage=vec3(0.);titanHide=vec4(0.);flank=vec2(0.);
     if(ink.a>.3&&ink.a<.815){
      ivec4 v=ivec4(ink*255.+.5);
      int bits=(v.a-80)*64+(v.r&3)+4*(v.g&3)+16*(v.b&3);
      pelage=vec3(float(bits&63)/15.,float((bits>>6)&31)*.1,float(1+(bits>>11)));
     }
     gl_Position=vec4(spot.xy*focal,.1-spot.z,spot.z);
     return;
    }`
 function attach(gl,m,loc){
  const at=Object.fromEntries(['partShape','partSun','partSkins','partRings','partSpots'].map(k=>[k,loc(k)]))
  const shade=loc('partShade[0]')
  const table=(name,unit,width,height)=>{
   const image=gl.createTexture()
   gl.uniform1i(name,unit);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,image)
   gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,width,height)
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
   return image
  }
  // Kept bodies: points and faces stay in these, poses says who is where.
  const keptArray=gl.createVertexArray(),points=gl.createBuffer(),faces=gl.createBuffer(),poses=gl.createBuffer()
  let skins,rings,spots
  work.can(chipWork.proven(gl,()=>{skins=table(at.partSkins,SKIN,7,SKINS);rings=table(at.partRings,RING,6*WIDE,TALL)
   spots=table(at.partSpots,SPOT,2*SPOTS,SPOTROWS);m.bodyChipForget();m.bodyChipModelsSent(0)
   gl.bindVertexArray(keptArray)
   gl.bindBuffer(gl.ARRAY_BUFFER,points);gl.bufferData(gl.ARRAY_BUFFER,POINT*POINTS,gl.STATIC_DRAW)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,6*FACES,gl.STATIC_DRAW)
   gl.bindVertexArray(null)}))
  const array=gl.createVertexArray(),parts=gl.createBuffer(),bandArray=gl.createVertexArray(),bands=gl.createBuffer()
  const numbers=(from,n)=>new Float32Array(m.memory.buffer,from,n)
  // Kept bodies the card has not seen yet, then everyone who wears one. Those
  // in the same body go in one draw.
  function drawKept(){
   const worn=m.bodyChipWornCount(),known=m.bodyChipModelsSent(-1),models=m.bodyChipModelCount()
   if(!worn)return
   gl.bindVertexArray(keptArray)
   if(known<models){
    const list=new Int32Array(m.memory.buffer,m.bodyChipModels(),4*models),last=4*(models-1)
    const point=list[4*known],face=list[4*known+2]
    gl.bindBuffer(gl.ARRAY_BUFFER,points)
    gl.bufferSubData(gl.ARRAY_BUFFER,POINT*point,new Uint8Array(m.memory.buffer,m.bodyChipPoints()+POINT*point,POINT*(list[last]+list[last+1]-point)))
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,6*face,new Uint8Array(m.memory.buffer,m.bodyChipFaces()+6*face,6*(list[last+2]+list[last+3]-face)))
    m.bodyChipModelsSent(models)
   }
   const all=new Int32Array(m.memory.buffer,m.bodyChipWorn(),5*worn),groups=new Map()
   for(let i=0;i<all.length;i+=5){const g=groups.get(all[i+1]);g?g.rows.push(all[i]):groups.set(all[i+1],{rows:[all[i]],corners:all[i+2],round:all[i+3],point:all[i+4]})}
   gl.bindBuffer(gl.ARRAY_BUFFER,poses)
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([...groups.values()].flatMap(g=>g.rows)),gl.STREAM_DRAW)
   for(let i=8;i<15;i++)gl.enableVertexAttribArray(i)
   gl.vertexAttribDivisor(14,1)
   let from=0
   for(const [first,{rows,corners,round,point}] of groups){
    gl.bindBuffer(gl.ARRAY_BUFFER,poses);gl.vertexAttribPointer(14,1,gl.FLOAT,false,4,4*from);from+=rows.length
    gl.bindBuffer(gl.ARRAY_BUFFER,points)
    for(let i=0;i<4;i++)gl.vertexAttribPointer(8+i,3,gl.FLOAT,false,POINT,POINT*point+12*i)
    for(let i=0;i<2;i++)gl.vertexAttribPointer(12+i,4,gl.UNSIGNED_BYTE,false,POINT,POINT*point+48+4*i)
    gl.uniform2i(at.partShape,ROUND,round)
    gl.drawElementsInstanced(gl.TRIANGLES,corners,gl.UNSIGNED_SHORT,2*first,rows.length)
   }
  }
  // With the program of the surface in use and its uniforms set. Goes before
  // everything that lets the light through.
  function draw(){
   const shapes=m.bodyChipSort();if(!shapes&&!m.bodyChipWornCount())return
   const rows=new Int32Array(m.memory.buffer,m.bodyChipDraws(),5*shapes)
   const coats=m.bodyChipSkinCount(),lines=Math.ceil(m.bodyChipRingCount()/WIDE),light=numbers(m.bodyChipLight(),16)
   let total=0,joints=0
   for(let k=0;k<shapes;k++)if(rows[5*k]===4)joints+=rows[5*k+4];else total+=rows[5*k+4]
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
   gl.activeTexture(gl.TEXTURE0+SKIN);gl.bindTexture(gl.TEXTURE_2D,skins)
   if(coats)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,7,coats,gl.RGBA,gl.FLOAT,numbers(m.bodyChipSkins(),28*coats))
   gl.activeTexture(gl.TEXTURE0+RING);gl.bindTexture(gl.TEXTURE_2D,rings)
   if(lines)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,6*WIDE,lines,gl.RGBA,gl.FLOAT,numbers(m.bodyChipRings(),24*WIDE*lines))
   // Points of clothes and heads the card has not seen yet.
   gl.activeTexture(gl.TEXTURE0+SPOT);gl.bindTexture(gl.TEXTURE_2D,spots)
   const due=[...new Int32Array(m.memory.buffer,m.bodyChipDue(),6)]
   for(let i=0;i<6;i+=2)if(due[i+1])gl.texSubImage2D(gl.TEXTURE_2D,0,0,due[i],2*SPOTS,due[i+1],gl.RGBA,gl.FLOAT,numbers(m.bodyChipSpots()+32*SPOTS*due[i],8*SPOTS*due[i+1]))
   if(joints){
    gl.bindBuffer(gl.ARRAY_BUFFER,bands)
    gl.bufferData(gl.ARRAY_BUFFER,new Int32Array(m.memory.buffer,m.bodyChipBands(),2*joints),gl.STREAM_DRAW)
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,parts)
   if(total)gl.bufferData(gl.ARRAY_BUFFER,numbers(m.bodyChipParts(),24*total),gl.STREAM_DRAW)
   gl.uniform4fv(at.partSun,light.subarray(0,4));gl.uniform3fv(shade,light.subarray(4))
   for(let k=0;k<shapes;k++){
    const [kind,sides,corners,first,count]=rows.subarray(5*k,5*k+5)
    if(kind===4){
     gl.bindVertexArray(bandArray);gl.bindBuffer(gl.ARRAY_BUFFER,bands)
     gl.enableVertexAttribArray(8);gl.vertexAttribDivisor(8,1);gl.vertexAttribPointer(8,2,gl.UNSIGNED_SHORT,false,8,8*first)
    }else{
     gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,parts)
     for(let i=0;i<6;i++){
      gl.enableVertexAttribArray(8+i);gl.vertexAttribDivisor(8+i,1)
      gl.vertexAttribPointer(8+i,4,gl.FLOAT,false,96,96*first+16*i)
     }
    }
    gl.uniform2i(at.partShape,kind+1,sides)
    gl.drawArraysInstanced(gl.TRIANGLES,0,corners,count)
   }
   drawKept()
   gl.uniform2i(at.partShape,0,0)
  }
  return {draw:()=>work.draw(gl,draw)}
 }
 return {shader,main,attach,set:work.set,get on(){return work.on}}
})()
