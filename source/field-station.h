// Temporary fixtures share the ordinary world projection, depth buffer and
// lighting. Positions and measured state come from the experiment controller.
namespace station {
API(stationData) float* stationData(){return state;}
void plank(V p,V x,V y,V z,V c){
 auto side=[&](V n,V a,V b){
  V q=p+n;
  surface(q-a-b,q+a-b,q+a+b,c);surface(q-a-b,q+a+b,q-a+b,c);
 };
 side(x,y,z);side(x*-1,z,y);side(y,z,x);side(y*-1,x,z);side(z,x,y);side(z*-1,y,x);
}
void wheel(float angle,float lit){
 V wood=rgb(0x8c4825),oak=rgb(0xd18743),iron=rgb(0x334453),brass=rgb(0xffbc53);
 V c=pos(0,0,0);
 for(int k=-1;k<=1;k+=2){
  float y=k*2.2f;
  for(int j=-1;j<=1;j+=2){
   V foot=pos(j*1.37f,y,state[k<0?6:7]-.22f);
   rod(foot,pos(0,y,.12f),.21f,.16f,wood,8);
   rod(pos(j*1.37f,y,state[k<0?6:7]),pos(j*1.37f,y,state[k<0?6:7]+.19f),.23f,.23f,iron,8);
  }
  rod(pos(0,y-.2f,0),pos(0,y+.2f,0),.31f,.31f,brass,12);
 }
 rod(pos(0,-2.55f,0),pos(0,2.55f,0),.2f,.2f,iron,12);
 for(int i=0;i<14;i++){
  float a=angle+i*TAU/14,b=a+TAU/14;
  V u={cos1(a),0,sin1(a)},v={cos1(b),0,sin1(b)},t={-u.z,0,u.x};
  for(int k=-1;k<=1;k+=2){
   V hub=pos(0,k*1.19f,0);
   if(i%2==0)rod(hub,hub+u*1.89f,.115f,.086f,oak,7);
   rod(hub+u*1.84f,hub+v*1.84f,.133f,.133f,wood,7);
   oval(hub+u*1.84f,{.086f,.16f,.086f},brass,6);
  }
  plank(c+u*1.98f,t*.051f,axisY*1.31f,u*.25f,i%2?oak:rgb(0xb56130));
 }
 for(int k=-1;k<=1;k+=2)oval(pos(0,k*2.55f,0),{.215f,.102f,.215f},brass,9);
 // A copper lead from the bearing to the lantern on the near bank.
 V base=pos(2.6f,-2.8f,state[8]),top=base+axisZ*3;
 rod(base-axisZ*.35f,top,.159f,.12f,wood,10);
 rod(pos(0,-2.4f,0),base+axisZ*.52f,.053f,.053f,brass,6);
 rod(top-axisZ*.18f,top,.29f,.51f,iron,8);
 rod(top+axisZ*.84f,top+axisZ*1.22f,.63f,.09f,iron,8);
 oval(top+axisZ*1.22f,{.11f,.11f,.14f},brass,7);
 U glow=lit>0?((pack(mix(rgb(0xff8624),rgb(0xfffba6),lit))&0xffffff)|0x40000000):tint(rgb(0x4c737c),.4f);
 for(int i=0;i<8;i++){
  V a=top+V{cos1(i*TAU/8),sin1(i*TAU/8),0}*.45f;
  V b=top+V{cos1((i+1)*TAU/8),sin1((i+1)*TAU/8),0}*.45f;
  V z=axisZ*.85f;
  face(a,b,b+z,glow);face(a,b+z,a+z,glow);
  if(i%2==0)rod(a,a+z,.045f,.045f,iron,5);
 }
}
void garden(){
 for(int i=0;i<16;i++){
  auto r=state+4+6*i;
  float wet=r[3],g=r[4],a=r[5];
  V p=pos(r[0],r[1],r[2]),dirt=mix(rgb(0xb5814c),rgb(0x493123),wet);
  plank(p,axisX*.83f,axisY*.57f,axisZ*.09f,dirt);
  V leaf=mix(rgb(0x928b6c),rgb(0x63c143),wet);
  V bud=p+V{.045f*sin1(a),0,.27f+g*.82f};
  rod(p,bud,.045f,.033f,leaf);
  for(int j=0;j<5;j++){
   float b=i*3+j*2.4f;
   V end=bud+V{cos1(b),sin1(b),0}*(.12f+.26f*g)+axisZ*(wet*.19f-.05f-j*.06f);
   V at=bud-axisZ*(j*.042f);
   rod(at,end,.035f,.073f,leaf,5);
   oval(end,{.094f+g*.08f,.09f,.052f+g*.054f},j%2?leaf:leaf*.8f,6);
  }
  if(g>.44f){
   float s=sm(.44f,.95f,g);
   if(i%2){
    for(int j=0;j<5;j++)oval(bud+V{cos1(j*TAU/5),sin1(j*TAU/5),1}*(.15f*s),V{.126f,.126f,.136f}*s,rgb(0xffba27),6);
    oval(bud+axisZ*(.22f*s),V{.15f,.15f,.12f}*s,rgb(0x86422f),7);
   }else for(int j=-1;j<=1;j+=2)oval(bud+V{j*.22f,-.13f,-.19f}*s,V{.18f,.18f,.19f}*s,rgb(0xf04a2c),7);
  }
 }
}
namespace yard {
// Fixtures use station-local positions, measured in metres.
void crate(V center,V half,V color){
 plank(center,axisX*half.x,axisY*half.y,axisZ*half.z,color);
}
void panel(V a,V b,V c,V d,V color){
 surface(a,b,c,color);surface(a,c,d,color);
}
// Clear panes leave the scene unobstructed in both depth-only renderers.
// The edges, reflections and gauge are fixed to glass, not the water line.
void vessel(float x,float y,float z,float w,float d,float capacity,float fill,V trim,bool close){
 const V steel=rgb(0x273f50),alloy=rgb(0x7396a4),edge=rgb(0xc8f5f8);
 V base=pos(x,y,z),rim=base+axisZ*capacity;
 crate(base-axisZ*.065f,{w+.095f,d+.095f,.065f},steel);
 for(int k=-1;k<=1;k+=2){
  crate(rim+axisX*(k*(w+.033f)),{.052f,d+.073f,.048f},alloy);
  crate(rim+axisY*(k*(d+.033f)),{w+.077f,.052f,.048f},trim);
  for(int j=-1;j<=1;j+=2){
   V post=base+V{k*(w+.036f),j*(d+.036f),0};
   crate(post+axisZ*(capacity*.5f),{.046f,.046f,capacity*.5f},alloy);
   if(close){
    for(int side=0;side<2;side++){
     V dir=side?axisX*(-k):axisY*(-j);
     V from=post+dir*.11f+axisZ*(capacity*.62f);
     for(float r=.0f;r<.14f;r+=.09f){
      V a=from+dir*r,b=a+dir*.21f+axisZ*.24f;
      panel(a,b,b+dir*.026f,a+dir*.026f,edge);
     }
    }
   }
  }
 }
 fill=mn(capacity,mx(0,fill));
 if(fill>.001f){
  V top=base+axisZ*fill;
  for(int k=-1;k<=1;k+=2){
   for(int i=0;i<2;i++){
    V near=base+(i?axisX*(k*w):axisY*(k*d)),r=i?axisY*(k*d):axisX*(-k*w);
    V a=near-r,b=near+r,c=b+axisZ*fill,e=a+axisZ*fill;
    V l=mix(a,e,.76f),h=mix(b,c,.76f);
    panel(a,b,h,l,rgb(0x0979a0));
    panel(l,h,c,e,rgb(0x1dbbd5));
    if(close){
     V bias=(i?axisX:axisY)*(.004f*k);
     V dz=axisZ*mn(fill,.033f);
     panel(c+bias,e+bias,e+bias-dz,c+bias-dz,edge);
    }
   }
  }
  V u=axisX*w,v=axisY*d;
  panel(top-u-v,top+u-v,top+u+v,top-u+v,rgb(0x3ecfeb));
  if(close)for(int i=0;i<9;i++){
   V a=top+u*(rand1(i+287)*1.45f-.89f)+v*(rand1(i+951)*1.83f-.93f)+axisZ*.005f;
   V s=axisX*(.12f+rand1(i+43)*.27f),l=axisY*.021f;
   panel(a,a+s,a+s+l,a+l,rgb(0x96f4f5));
  }
 }
}
// The same outgoing speed drives the stream, its taper by continuity,
// and the first impact at the current receiving surface.
void stream(float x,const float* r,bool close){
 float v=r[2],flow=r[7];
 if(!r[4]||v<=.001f||flow<=0||r[6]<=0)return;
 float g=orifice::gravity,fall=mx(0,outletZ-lowerZ-r[1]),flight=root(2*fall/g),end=mn(r[6],flight);
 if(end<=0)return;
 auto path=[&](float t){return pos(x,inlet-v*t,outletZ-.5f*g*t*t);};
 auto size=[&](float t){return root(flow/(PI*root(v*v+sq(g*t))));};
 V previous=path(0);float a=size(0);
 int steps=close?13:7;
 for(int i=1;i<=steps;i++){
  float t=end*i/steps,b=size(t);
  V next=path(t);
  rod(previous,next,a,b,rgb(0x46d7f9),close?7:4,true);
  previous=next;a=b;
 }
 if(!close)return;
 for(int j=0;j<6;j++){
  float t=r[6]/flight+j/6.f;t=(t-fl(t))*flight;
  if(t>=end)continue;
  V offset=axisX*(size(t)*.89f*(j&1?1:-1));
  rod(path(t)+offset,path(t+.009f)+offset,.016f,.009f,rgb(0xd6fcff),3);
 }
 if(r[6]<flight)return;
 V foam=path(flight);
 oval(foam,{a*1.8f,a*1.9f,.051f},rgb(0xc3f9fe),6);
 for(int j=0;j<8;j++){
  float t=r[6]*3.3f+j*.379f;t-=fl(t);
  V dir={cos1(2.4f*j),sin1(2.4f*j),0};
  V bead=foam+dir*(t*(.21f+a))+axisZ*(t*(1-t)*(.36f+3*a));
  oval(bead,{.027f,.027f,.043f},rgb(0xd9fbff),4);
 }
}
void console(float x,bool selected,bool open,V trim){
 V dark=rgb(0x233747),metal=rgb(0x91aab2),gold=rgb(0xffaf21),white=rgb(0xeeffff);
 V p=pos(x+controlsX,controlsY,0);
 crate(p+axisZ*.05f,{.48f,.35f,.12f},dark);
 crate(p+axisZ*.47f,{.16f,.17f,.47f},metal);
 crate(p+axisZ*.92f,{.55f,.34f,.125f},dark);
 crate(p+axisZ*.875f,{.559f,.348f,.025f},selected?gold:trim);
 // Orange throw lever, latched forward when open.
 V socket=p+V{-.26f,0,1.05f},tip=socket+V{0,open?.2f:-.2f,.24f};
 crate(socket,{.14f,.24f,.022f},metal);
 rod(socket,tip,.049f,.04f,dark,7);
 rod(tip-axisX*.17f,tip+axisX*.17f,.075f,.075f,open?rgb(0x42ee78):gold,10);
 // Mushroom reset with a raised white return arrow.
 V reset=p+V{.26f,0,1.048f};
 rod(reset,reset+axisZ*.048f,.209f,.209f,metal,12);
 rod(reset+axisZ*.045f,reset+axisZ*.117f,.184f,.184f,rgb(0xdc3125),14);
 reset=reset+axisZ*.117f;
 rod(reset,reset+axisZ*.003f,.184f,0,rgb(0xff4731),14);
 V last=reset+V{.098f,0,.009f};
 for(int i=1;i<=9;i++){
  float angle=i*TAU/12;
  V corner=reset+V{.098f*cos1(angle),.098f*sin1(angle),.009f};
  rod(last,corner,.014f,.014f,white,4);last=corner;
 }
 panel(last+V{.069f,0,0},last+V{-.017f,.051f,0},last+V{-.017f,-.051f,0},last+V{.06f,-.01f,0},white);
}
void draw(){
 const V steel=rgb(0x2b4454),metal=rgb(0x89a9b6),brass=rgb(0xe69536);
 const U colors[]={0x28c7bc,0x299ae2,0xab7af7,0xffb221,0xf56a4b,0x75c958};
 for(int i=0;i<lanes();i++){
  float x=laneX(i),cap=capacity(i);
  V at=origin+modelTile+V{x,0,2};
  if(!visible(at,7))continue;
  bool close=dot(at-eye,at-eye)<sq(40);
  const float *r=lane(i);
  V trim=rgb(colors[i]);
  for(int k=-1;k<=1;k+=2){
   for(int j=-1;j<=1;j+=2){
    V foot=pos(x+k*.93f,upperY+j*.93f,0);
    crate(foot+axisZ*1.09f,{.095f,.095f,1.33f},steel);
    crate(foot,{.18f,.18f,.14f},metal);
   }
   // Short gussets leave a walkable opening below the tank.
   for(int j=-1;j<=1;j+=2)
    rod(pos(x+k*.93f,upperY+j*.93f,1.9f),pos(x+k*.54f,upperY+j*.93f,2.38f),.067f,.067f,trim,4);
  }
  vessel(x,upperY,upperZ,1,1,cap,r[0],trim,close);
  vessel(x,lowerY,lowerZ,lowerW,lowerD,lowerDepth,r[1],trim,close);
  if(close){
   // Repeat a full-width reference mark at every half metre.
   for(int k=1;k*.25f<cap;k++){
    V tick=pos(x-.99f,upperY-1.027f,upperZ+k*.25f);
    float length=k%2?.092f:.176f;
    crate(tick+axisX*length,{length,.014f,.018f},rgb(0xefffff));
   }
   for(int k=1;k<=5;k++)
    crate(pos(x-lowerW+.18f,lowerY-lowerD-.022f,lowerZ+k*.25f),{.16f,.014f,.014f},rgb(0xefffff));
  }
  float bore=r[3]*.5f;
  V spout=pos(x,inlet,outletZ);
  rod(spout,spout+axisY*.24f,bore+.037f,bore+.037f,metal,12);
  rod(spout,spout+axisY*.064f,bore+.066f,bore+.066f,brass,12);
  rod(spout,spout+axisY*.001f,bore+.066f,0,brass,12);
  rod(spout-axisY*.004f,spout,bore,0,r[4]?steel:rgb(0xaa3526),12);
  stream(x,r,close);
  console(x,state[5]==i,r[4],trim);
 }
}
}
void draw(){
 if(!state[0]||count>vertexLimit-12000)return;
 V at={state[1],state[2],state[3]};
 if(dot(at-eye,at-eye)>sq(180)||!visible(at,state[0]==3?20:14))return;
 LocalRig tile;V old=modelTail;modelTail={};
 space(at,0,1,0);
 if(state[0]==1)wheel(state[4],state[5]);
 if(state[0]==2)garden();
 if(state[0]==3)yard::draw();
 modelTail=old;
}
}
