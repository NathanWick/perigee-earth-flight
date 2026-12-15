namespace weather {
float dust(){return params[134]==5?sm(80,0,params[135])*sm(-198,-88,params[135]):0;}
API(covered) int covered(float x,float y,float eyeZ){return modified(fl(x),fl(y))&&elevation(x,y)>eyeZ;}
void rain(){
 params[141]=params[142]=0;
 if(h>480||wet<.025f)return;
 bool hail=params[134]==7;
 auto wrap=[](float v){return v-22*fl((v+11)/22);};
 for(int i=0;i<4500;i++){
  U id=hash(i+341);
  if(rand1(id+5)>wet)continue;
  float x=X+wrap(22*rand1(id+1)+T*1.54f-X);
  float y=Y+wrap(22*rand1(id+2)+T*.71f-Y);
  float z=Z+wrap(22*rand1(id+3)-T*(12+6*rand1(id+7))-Z);
  V p={x,y,z},v=toCam(p);
  if(v.z<.43f||ab(v.x)>v.z*aspect||ab(v.y)>v.z*viewScale)continue;
  // The entire streak stays above the topmost solid voxel in its column.
  float floor=elevation(x,y);
  if(z<=floor+.058f){params[142]++;continue;}
  float r=(hail?.033f:.006f)*sm(.43f,2,v.z)*sm(11,8,v.z);
  V a={r,0,0};
  V end=toCam(p+V{0,0,hail?.047f:.18f+rand1(id)*.11f});
  U color=hail?0xfffffefd:0xffe2cdb5;
  tri(v-a,v+a,end+a,color,color,color);tri(end+a,end-a,v-a,color,color,color);
  params[141]++;
 }
}
void cyclone(){
 float x=params[136],y=params[137],z=terrainZ(x,y),t=T;
 if(sq(X-x)+sq(Y-y)>2000*2000)return;
 auto axis=[&](float u){return V{x+u*(13+8*sin1(u*6+t*.47f)),y+u*8*cos1(t*.36f+u*4),z+u*134};};
 V ring[29]={};
 for(int row=0;row<=38;row++){
  float u=row/38.f,r=2.2f+8*u+25*u*u*u+59*sm(.87f,1,u)+10*sm(.13f,0,u);
  V c=axis(u);V prior={},prev={};
  for(int i=0;i<=28;i++){
   float a=TAU*i/28+u*5+t*1.76f;
   float radius=r*(1+.062f*sin1(a*4+u*14-t*6)+.055f*cos1(a*7-u*22));
   V p=c+V{radius*cos1(a),radius*sin1(a),.58f*sin1(3*a+u*32)};
   V col=mix(rgb(0x594542),rgb(0x495265),sm(0,.24f,u))*(.86f+.33f*cos1(a+.5f)+.16f*sin1(48*u-t*5)+.071f*cos1(a*6-t*10));
   if(row&&i){
    face(prev,prior,p,pack(col));face(p,prior,ring[i],pack(col*1.05f));
   }
   prev=p;prior=ring[i];ring[i]=p;
  }
 }
 for(int i=0;i<540;i++){
  float u=T*.175f+rand1(i+78);u-=fl(u);
  float a=i*1.6f+T*(2+rand1(i)),r=6+16*rand1(i+201)+18*u*u;
  V p=axis(u*.52f)+V{cos1(a)*r,sin1(a)*r,0};
  float k=.18f+.78f*rand1(i+61);
  face(p,p+V{-k*sin1(a),k*cos1(a),k*.22f},p+V{0,0,k*.63f},pack(rgb(i%2?0x534234:0x888279)));
 }
}
void haboob(){
 float x=params[136],y=params[137],a=params[138],t=T;
 V f={sin1(a),cos1(a),0},r={f.y,-f.x,0};
 V center=V{x,y,terrainZ(x,y)}+f*params[135];
 if(sq(center.x-X)+sq(center.y-Y)>2500*2500)return;
 space(center,0,1,0);
 for(int row=0;row<4;row++)for(int i=-14;i<=14;i++){
  U id=hash(721+row*100+i);
  float u=i*27+row*7,depth=16*cos1(i*.62f+row)+8*sin1(t*.36f+i);
  V p=center+r*u+f*depth;
  p.z+=row*25+4*sin1(t*.54f+i)+10*rand1(id);
  float k=27+9*rand1(id+55);
  V c=mix(rgb(0x9c4e2d),rgb(0xfbd399),.21f*row+.21f*rand1(id+84));
  if(visible(p,k*2))oval(p,{k,k,k*(row?1.15f:1.76f)},c,8);
 }
}
void render(){
 if(h>1200)return;
 if(params[134]==6)cyclone();
 if(params[134]==5)haboob();
 rain();
}
}
