// Temporary fixtures share the ordinary world projection, depth buffer and
// lighting. Positions and measured state come from the experiment controller.
namespace station {
float state[128];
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
void draw(){
 if(!state[0]||count>vertexLimit-12000)return;
 V at={state[1],state[2],state[3]};
 if(dot(at-eye,at-eye)>sq(180)||!visible(at,14))return;
 LocalRig tile;V old=modelTail;modelTail={};
 space(at,0,1,0);
 if(state[0]==1)wheel(state[4],state[5]);
 if(state[0]==2)garden();
 modelTail=old;
}
}
