namespace winter {
// Faceted jewel lights and a dimensional, eight-point tree topper.
void jewel(V p,float r,U color){
 V e={r,0,0},n={0,r,0},u={0,0,r};
 // A tiny distant bulb is smaller than the facets of an octahedron.
 // Keep its center and emissive material, using four faces instead.
 if(quick&&!shadowPass&&!grove::bend&&dot(p-eye,p-eye)>sq(fov*r*.52f)){
  U hi=(pack(rgb(color)*1.22f)&0xffffff)|0x40000000,lo=(pack(rgb(color))&0xffffff)|0x40000000;
  V a=p+u,b=p+e-u*.7f,c=p+n-e*.7f-u*.7f,d=p-n-e*.7f-u*.7f;
  face(a,b,c,hi);face(a,c,d,hi);face(a,d,b,hi);face(b,d,c,lo);return;
 }
 for(int j=0;j<4;j++){
  face(p+e,p+n,p+u,(pack(rgb(color)*1.28f)&0xffffff)|0x40000000);
  face(p+n,p+e,p-u,(pack(rgb(color)*.92f)&0xffffff)|0x40000000);
  V tmp=e;e=n;n=tmp*(-1);
 }
}
void ornaments(float x,float y,float z,float ht,U id,float d){
 if(params[131]||shadowPass||d>166||h>100)return;
 if((ab(x)>46||ab(y)>57)&&id%5!=0&&!(x==-11&&y==13)&&!(x==18&&y==22))return;
 float glow=sm(166,94,d)*sm(100,62,h);
 constexpr U bulbs[]={0xff3851,0xffdd47,0x54faff,0xff79cf,0xffed96};
 for(int j=0;j<76;j++){
  float u=j/76.f,a=u*TAU*5+id%5,k=ht*(.194f-.156f*u);
  V p={x+k*cos1(a),y+k*sin1(a),z+ht*(.191f+u*.69f)+.16f*sin1(a*4)};
  jewel(p,ht*glow*(j%4?.0105f:.016f),bulbs[j%5]);
 }
 V c={x,y,z+ht*1.043f};
 for(int j=0;j<8;j++){
  float a=j*PI*.25f;
  V tip=c+V{cos1(a),0,sin1(a)}*(ht*.082f*glow);
  V r={0,.014f*ht*glow,0},v=V{-sin1(a),0,cos1(a)}*(.017f*ht*glow);
  face(c+r,c+v,tip,0xff48dfff);face(c+r,c-v,tip,0xff94ffff);
  face(c-r,c+v,tip,0xff94ffff);face(c-r,c-v,tip,0xff48dfff);
 }
}
// The save owns the full set. JS keeps only collected IDs in this
// neighbourhood, enough for the 5 by 5 view and camera pullback.
constexpr int eggCount=1+9*9,eggType=512;
U localEggs[eggCount];
U seedEgg(int i,int j){return seed(i,j)^0x65b216u;}
API(eggBuffer) U* eggBuffer(){return localEggs;}
API(eggPage) int eggPage(int u,int v){
 localEggs[0]=bonds::key(91,eggType);
 int k=1;
 for(int j=v-4;j<=v+4;j++)for(int i=u-4;i<=u+4;i++)
  localEggs[k++]=bonds::key(seedEgg(i,j),eggType);
 return k;
}
void egg(float x,float y,U n){
 float d=root(sq(x-X)+sq(y-Y));
 if(d>54||impactArea(x,y)||modified(fl(x),fl(y))||shoreDistance(x,y)<0||land(x,y)<.5f)return;
 U id=bonds::key(n,eggType);
 for(U key:localEggs)if(key==id)return;
 V base={x,y,elevation(x,y)};
 if(!visible(base,.92f))return;
 float k=.38f*sm(54,28,d);
 LocalRig rig;
 space(base,0,k,d);
 contact(x,y,k*.85f,k*.65f,d,base.z,rgb(0x4f4f2f));
 bonds::Capture record(n,eggType,x,y,k,0);if(record.skip)return;
 constexpr U colors[]={0xfc4779,0x8451e7,0x07cca9,0x428fff,0xff8731};
 V tint=rgb(colors[n%5]);
 auto outline=[](float a,float t){
  float radius=(.82f-.19f*t)*root(mx(0,1-t*t));
  return pos(radius*cos1(a),radius*sin1(a),1+t);
 };
 for(int row=0;row<12;row++){
  V col=row==4||row==8?rgb(0xffed7a):row==6?rgb(0xf0fffe):tint;
  for(int j=0;j<14;j++){
   float a=j*TAU/14,b=(j+1)*TAU/14,l=row/6.f-1,u=(row+1)/6.f-1;
   V p=outline(a,l),q=outline(b,l),r=outline(b,u),s=outline(a,u);
   surface(p,q,r,col);surface(r,s,p,col);
  }
 }
 for(int j=0;j<4;j++){
  float t=T*1.7f+j*1.57f;
  jewel(pos(.7f*cos1(t),.7f*sin1(t),2.52f+.28f*sin1(2*t+j)),k*.086f,0xffef89);
 }
}
bool eggsEnabled=true;
API(paintedEggs) void paintedEggs(int active){eggsEnabled=active!=0;}
void hunt(){
 if(!eggsEnabled)return;
 egg(2.65f,7.4f,91);
 int u=fl(X/36),v=fl(Y/36);
 for(int j=v-2;j<=v+2;j++)for(int i=u-2;i<=u+2;i++){
  U id=seedEgg(i,j);
  if(id%4)continue;
  float x=(i+.1f+rand1(id)*.8f)*36,y=(j+.1f+rand1(id+1)*.8f)*36;
  if(ab(x)<46&&ab(y)<56)continue;
  egg(x,y,id);
 }
}
}
