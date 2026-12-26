// Fuel and flames for the spreading fire in public/wildfire.js. The model
// owns ignition and spread. The engine reports what can burn at a site and
// draws flames on the same trees the player sees, in the opaque world pass.
namespace wildfire {
constexpr int treeLimit=6,flameLimit=260;
// Tree count, height sum, grass 0-1, ground height, then x, y, h per tree.
// The last value is how far the grass has cured, 0-1.
float fuel[5+3*treeLimit];
float grass(float x,float y){
 if(!grassGround(x,y)||regions::cover(x,y))return 0;
 float z=terrainZ(x,y);
 float w=sm(.1f,.35f,land(x,y))*sm(535,260,z)*(1-winterCover(x,y,z));
 Habitat b=habitat(x,y);
 if(b.w>.5f){
  if(stream(b)<.3f||b.kind==4)return 0;
  if(b.kind==1||b.kind==7)w*=.08f;
 }else if(district::ready){
  auto a=district::weatherAt(x,y);
  float bare=mx(polar(y),sm(frostLine(y)-320,frostLine(y)+120,a.elevation));
  w*=mix(1,(1-bare)*(.013f+.987f*sm(.055f,.405f,a.wet)),district::earthWeight(x,y));
  w*=1-.93f*district::weight(x,y);
 }
 return sat(w);
}
// The same drought that turns a meadow yellow makes it burn.
float cured(float x,float y,float z){
 if(!climate::enabled)return sat(dryland(x,y));
 auto sky=succession::response(x,y,z);
 return sat(mx(dryland(x,y),sm(.75f,.13f,sky.growth)*sm(12,26,sky.temperature)));
}
API(fireFuel) float* fuelAt(float x,float y,float half){
 for(float &v:fuel)v=0;
 fuel[3]=groundAt(x,y);
 if(planet::barren()||waterDepth(x,y)>.04f)return fuel;
 int n=0;
 auto add=[&](Fir t){
  if(ab(t.x-x)>half||ab(t.y-y)>half||t.h<1)return;
  // Felled wood burns where it lies, with low flames. Below five metres nobody
  // takes it for a tree that the wind can still snap (camp.js).
  const auto fate=history::tree(t.x,t.y);
  if(fate.laid>=0&&!fate.charred&&waterDepth(t.x,t.y)<=.04f&&!(grove::total&&grove::cell(fl(t.x),fl(t.y)).used)){
   if(n<treeLimit){float *p=fuel+4+3*n;p[0]=t.x;p[1]=t.y;p[2]=mn(4.9f,.35f*t.h);}
   n++;fuel[1]+=t.h;return;
  }
  if(grove::gone(t.x,t.y)||
     history::charred(t.x,t.y)||weather::bare(t.x,t.y)||waterDepth(t.x,t.y)>.04f)return;
  if(n<treeLimit){float *p=fuel+4+3*n;p[0]=t.x;p[1]=t.y;p[2]=t.h;}
  n++;fuel[1]+=t.h;
 };
 woodland::every(x,y,half*1.42f,[&](Fir t,U){add(t);return n>=treeLimit;});
 // Giants stand far apart. What carries a fire from one to the next is the
 // deep litter of needles and shed boughs under their crowns.
 if(!n)sequoia::visit(x,y,half+11,[&](Fir t,U){
  if(ab(t.x-x)<=half&&ab(t.y-y)<=half||sq(t.x-x)+sq(t.y-y)>sq(half+11)||grove::gone(t.x,t.y)||history::charred(x,y))return false;
  fuel[1]=mx(fuel[1],.3f*t.h);return false;
 });
 // Garden beds burn like the bushes they are.
 if(x*x+y*y<sq(95+half))woodland::gardenNear(x,y,half*1.42f,[&](const garden::Plant &t){
  if(t.n>=garden::manor||ab(t.p.x-x)>half||ab(t.p.y-y)>half)return;
  if(n<treeLimit){float *p=fuel+4+3*n;p[0]=t.p.x;p[1]=t.p.y;p[2]=1.7f*t.r;}
  n++;fuel[1]+=1.7f*t.r;
 });
 fuel[0]=n;fuel[2]=grass(x,y);fuel[4+3*treeLimit]=cured(x,y,fuel[3]);
 return fuel;
}
// Count and wind lean, then x, y, ground, height, strength and climb for
// each flame. A negative height marks a ground fire.
float flames[3+6*flameLimit];
API(flameBuffer) float* flameBuffer(){return flames;}
U glow(V c){return (pack(c)&0xffffff)|0x40000000;}
// One licking tongue. It leans with the wind, narrows upwards and cools
// from a pale root through orange to a red tip that keeps breaking away.
void tongue(V p,float len,float w,float seed,V lean,int detail){
 float beat=T*(5.2f+2.3f*rand1(U(seed*97)+5))+seed*6.3f;
 float reach=len*(.74f+.2f*sin1(beat)+.13f*sin1(beat*1.9f+seed));
 if(bodyChip::open()){
  auto turn=[](float a){return a-TAU*fl(a/TAU);};
  bodyChip::flame(p,lean,reach,len,w,turn(seed),turn(beat*.8f),turn(beat*.7f+seed),turn(beat*1.7f),.93f+.12f*rand1(U(seed*53)+3),detail);return;
 }
 const int rows=detail>1?7:detail?4:3,sides=detail>1?5:3;
 V last[5]={};U before=0;
 for(int r=0;r<rows;r++){
  float u=r/float(rows-1),sway=u*u*len;
  // Two bends travel up the tongue, so it whips instead of standing rigid.
  float bend=.11f*len*root(u);
  V c=p+V{0,0,reach*u}+lean*sway+V{bend*sin1(beat*.8f-5.2f*u),bend*cos1(beat*.7f-4.6f*u+seed),0};
  float wide=w*(r==rows-1?0:(.55f+1.5f*u)*(1-u)*(1.12f+.1f*sin1(beat*1.7f-6*u)));
  V col=u<.34f?mix(rgb(0xffd45e),rgb(0xffa02c),u*2.95f):
        u<.7f?mix(rgb(0xffa02c),rgb(0xf4601a),(u-.34f)*2.78f):mix(rgb(0xf4601a),rgb(0xb82a10),(u-.7f)*3.33f);
  U tone=glow(col*(.93f+.12f*rand1(U(seed*53)+3)));
  V ring[5];
  for(int j=0;j<sides;j++){
   float a=TAU*j/sides+seed+1.6f*u;
   ring[j]=c+V{cos1(a),sin1(a),0}*wide;
  }
  if(r)for(int j=0;j<sides;j++){
   int i=(j+1)%sides;
   tri(modelCam(last[j]),modelCam(ring[j]),modelCam(last[i]),before,tone,before);
   if(r<rows-1)tri(modelCam(last[i]),modelCam(ring[j]),modelCam(ring[i]),before,tone,tone);
  }
  for(int j=0;j<sides;j++)last[j]=ring[j];
  before=tone;
 }
}
void ember(V p,float h,float seed,V lean){
 float t=T*(.23f+.2f*rand1(U(seed*31)+9))+seed;t-=fl(t);
 V c=p+V{.3f*sin1(seed*9+t*5),.3f*cos1(seed*7+t*4),0}*(h*(.2f+.5f*t))+V{0,0,h*(.5f+1.5f*t)}+lean*(h*1.6f*t*t);
 float w=h*.011f*(1-t);
 rod(c,c+V{0,0,w*3},w,.001f,rgb(0xffb04a),3);
}
void draw(){
 int n=mn(flameLimit,int(flames[0]));
 if(!n)return;
 LocalRig rig;
 V lean={flames[1],flames[2],0};
 float gust=root(dot(lean,lean));
 if(gust>.55f)lean=lean*(.55f/gust);
 fade=0;
 bodyChip::Open parts(true,false);
 for(int i=0;i<n;i++){
  float *f=flames+3+6*i;
  if(count>vertexLimit-14000)return;
  V base={f[0],f[1],f[2]};
  float h=ab(f[3]),power=f[4],climb=f[5];
  if(power<.02f||!visible(base+V{0,0,h*.6f},h*1.5f))continue;
  float d=root(dot(base-eye,base-eye)),seed=rand1(U(int(f[0]*8))*7919u+U(int(f[1]*8)))*7;
  V p=base-modelTile;
  // Flames against the lens would fill the view with flat colour.
  auto clear=[&](V o){V v=o+modelTile-eye;return d>40?1:sm(1.2f,6,root(dot(v,v)));};
  // The list arrives nearest first. Flames behind the front rows are mostly
  // hidden, so their share of the frame falls with rank as well as distance.
  int fine=d<45&&i<14?2:d<170&&i<70;
  if(f[3]<0){
   int m=d<25&&i<20?15:d<60&&i<60?9:d<200&&i<140?4:2;
   for(int j=0;j<m;j++){
    float a=2.4f*j+seed,u=root((j+.3f)/m),r=h*.8f*u;
    V o=p+V{r*cos1(a),r*sin1(a),-.06f*h};
    float k=clear(o);
    if(k<.05f)continue;
    tongue(o,h*power*k*(1.2f-.75f*u)*(.75f+.5f*rand1(j+int(seed*40))),
     h*k*(m>8?.085f:m>4?.12f:.24f)*(.5f+.5f*power),seed+j*1.37f,lean,fine);
   }
   continue;
  }
  // Fire climbs the stem, then wraps the crown.
  int m=d<30&&i<10?46:d<90&&i<36?24:d<260&&i<110?11:d<800?6:3;
  float bulk=m>40?.62f:m>20?.85f:m>10?1.25f:m>4?1.7f:2.9f;
  for(int j=0;j<m;j++){
   float v=(j+.35f)/m;
   if(v>climb)break;
   float a=2.4f*j+seed,r=h*(v<.18f?.032f:.27f*(1.12f-v))*(.6f+.55f*rand1(j+int(seed*31)));
   float len=h*(.15f+.15f*(1-v)+.13f*rand1(j+int(seed*50)))*(.35f+.65f*power)*root(bulk);
   V o=p+V{r*cos1(a),r*sin1(a),h*v*.96f};
   float k=clear(o);
   if(k<.05f)continue;
   tongue(o,len*k,h*k*.036f*bulk*(.4f+.6f*power),seed+j*1.37f,lean,fine);
  }
  if(d<160){
   int start=count;
   for(int j=0;j<5;j++)ember(p,h*climb,seed+j*.77f,lean);
   for(int j=start;j<count;j++)verts[j].c=(verts[j].c&0xffffff)|0x40000000;
  }
 }
}
}
