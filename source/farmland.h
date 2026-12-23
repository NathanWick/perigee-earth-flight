// Working countryside beside the village. public/farmland.js supplies the
// pad and its plots before any edits replay. Height, water, soil colour,
// crops and fences all read this one plan, so they cannot disagree.
// Distances run u metres north of the gate and v metres east of the lane.
namespace farmland {
enum Kind {Pasture,Yard,Lane,Pond,Orchard,Rice,Tea,Wheat,Millet,Cabbage,Carrot,Pumpkin,Sunflower,Lavender,Corn,Kinds};
constexpr float length=252,width=128,shelf=88,run=18,rise=.8f,edgeWater=.4f;
struct Plot {float u,v,w,d,level,margin;int kind;};
constexpr int capacity=64;
Plot plots[capacity];
int count,site=-1;
float X0,Y0,Z0;
B zone[int(length)*int(width)*2]; // plot index + 1 for each square metre
extern int nFlocks;extern float wheelAt[5];
void clear();
bool inside(float u,float v){return u>=0&&u<length&&v>=-width&&v<width;}
int plotAt(float u,float v){return inside(u,v)?zone[int(u)+int(length)*int(v+width)]-1:-1;}
// Contour lines wander across the hillside. The same station places the
// risers, the banks of the paddies and the curved rows of tea.
float station(float u,float v){return (u-shelf+7*sin1(.041f*v+.6f)+3.2f*sin1(.103f*v+2))/run;}
float stairs(float s){float n=fl(s);return n+sm(1-1.5f/run,1,s-n);}
// Terraces east of the lane and at the head of the western fields.
float stepped(float u,float v){
 return sm(84,91,u)*mx(sm(20,26,v)*sm(1.2f,2.6f,ab(v-72)),sm(-64,-70,v));
}
float slope(float u){return .75f+.018f*mn(u,shelf)+rise/run*mx(0,u-shelf);}
// Negative inside water. Banks between neighbouring paddies follow the
// contours, with a cross bank where two families' holdings meet.
float paddy(float u,float v){
 if(u<shelf+8||u>length-8||v<27||v>width-6)return 99;
 float s=station(u,v),n=fl(s),f=(s-n)*run;
 float bank=mx(1.1f-f,f-(run-2.1f));
 float cell=(v-27+9*sin1(n*2.4f))/31,c=ab(cell-fl(cell+.5f))*31;
 bank=mx(bank,.75f-c);
 bank=mx(bank,2.7f-ab(v-72));
 bank=mx(bank,mx(28-v,mx(shelf+9-u,mx(u-length+9,v-width+7))));
 return bank;
}
float pond(const Plot &p,float u,float v){
 float a=(u-p.u)/p.w,b=(v-p.v)/p.d,r=root(a*a+b*b);
 return (r-1)*mn(p.w,p.d)-.35f*sin1(3*a+5*b);
}
int pondIndex=-1;
float bank(float x,float y){
 if(site<0)return 9999;
 float u=y-Y0,v=x-X0;
 if(!inside(u,v))return 9999;
 float d=9999;
 // Paddies are ankle deep. The bank distance is the only depth input.
 if(v>26&&u>shelf){d=paddy(u,v);if(d<0)d=mx(d,-edgeWater);}
 if(pondIndex>=0)d=mn(d,pond(plots[pondIndex],u,v));
 return d;
}
float level(float x,float y){
 float u=y-Y0,v=x-X0;
 u=mx(0,mn(length,u));v=mx(-width,mn(width,v));
 float z=slope(u),k=stepped(u,v);
 if(k>0)z=mix(z,slope(shelf)+rise*(stairs(mx(0,station(u,v)))+.5f*sat(station(u,v))),k);
 else z+=.35f*(noise(u*.045f,v*.045f)-.5f)*sm(4,12,ab(v));
 for(int i=0;i<count;i++){
  auto &p=plots[i];
  if(p.margin<=0)continue;
  float d=mx(ab(u-p.u)-p.w,ab(v-p.v)-p.d);
  if(d<p.margin)z=mix(z,p.level,sm(p.margin,0,d));
 }
 float b=bank(x,y);
 if(b<1.2f)z-=(v<26?.36f:.13f)*sm(1.2f,0,b);
 return Z0+z;
}
bool flooded(float x,float y){
 float u=y-Y0,v=x-X0;
 return site>=0&&v>26&&u>shelf&&inside(u,v);
}
// Warm springs feed the fields, so little of the winter snow settles. The
// edge breaks up into drifts where the forest and the village begin.
float thaw(float x,float y){
 if(site<0)return 1;
 float u=y-Y0,v=x-X0,e=mn(mn(u,length-u),width-ab(v));
 if(e<-3)return 1;
 return mix(1,.06f,sm(-3,11,e+7*(noise(x*.13f,y*.13f)-.5f)));
}
V soil(float x,float y,V base){
 float u=y-Y0,v=x-X0,n=noise(x*.42f,y*.42f),broad=noise(x*.06f,y*.06f);
 V grass=mix(rgb(0x4d7a35),rgb(0x8fa84a),.25f+.6f*broad);
 V color=grass,earth=mix(rgb(0x6d5034),rgb(0x8d6a45),n);
 // Leaf litter tints the beds, so distant fields keep the crop's colour.
 int k=plotAt(u,v);
 if(k>=0){
  auto &p=plots[k];
  constexpr U crop[]={0,0,0,0,0,0x5a6b34,0x3f6a2c,0xcaa043,0x94583a,0x77a05a,0x5f8c34,0x5b7a34,0xa8983a,0x8468a8,0x6f8a38};
  float d=mx(ab(u-p.u)-p.w,ab(v-p.v)-p.d);
  if(p.kind==Yard||p.kind==Lane){
   // Trodden earth, with grass creeping back in from the verges.
   float worn=sm(.2f,-1.1f,d+1.1f*(noise(x*.9f,y*.9f)-.5f));
   color=mix(grass,mix(rgb(0x9a7a52),rgb(0xc0a273),n),worn);
   if(p.kind==Lane&&p.w>8){float rut=ab(ab(v-p.v)-.95f);color=color*(.86f+.14f*sm(.12f,.42f,rut));}
  }else if(p.kind>=Wheat)color=mix(earth,rgb(crop[p.kind]),.62f);
  else if(p.kind==Tea)color=mix(earth,rgb(crop[Tea]),.8f);
  else if(p.kind==Rice){
   float w=paddy(u,v);
   color=w<0?mix(rgb(0x5a4a33),rgb(0x6f7a3c),.5f):mix(rgb(0x6f8a3e),earth,.22f*n);
  }
 }
 // Cut banks between the terraces: turf above, damp moss in the shade.
 float s=station(u,v),f=(s-fl(s))*run;
 float cut=stepped(u,v)*sm(run-1.9f,run-1.1f,f)*(u>shelf?1:0);
 if(cut>0)color=mix(color,mix(rgb(0x4b5e30),rgb(0x726b4f),n),.8f*cut);
 return mix(base,color*(.9f+.18f*n),sm(0,3,mn(mn(u,length-u),width-ab(v))));
}
// Natural grass and flowers belong in the pens, verges and orchard.
bool meadow(float x,float y){
 if(site<0)return false;
 float u=y-Y0,v=x-X0;
 if(!inside(u,v)||bank(x,y)<.35f)return false;
 int k=plotAt(u,v);
 return k<0||plots[k].kind==Pasture||plots[k].kind==Orchard||(plots[k].kind==Rice&&paddy(u,v)>.3f);
}
// The vertical datum is fixed when a pad is opened, then plots are laid.
API(farmOpen) void farmOpen(int index,float x,float y,float z){
 clear();memset(zone,0,sizeof zone);
 site=index;X0=x;Y0=y;Z0=z;pondIndex=-1;
}
// A positive margin grades the plot to one level, blending into the hill.
API(farmPlot) int farmPlot(int kind,float u,float v,float w,float d,float margin){
 if(site<0||count>=capacity||U(kind)>=Kinds||w<=0||d<=0)return 0;
 auto &p=plots[count];p={u,v,w,d,0,0,kind};
 if(kind==Pond)pondIndex=count;
 if(margin>0){float z=level(X0+v,Y0+u)-Z0;p.level=z;p.margin=margin;}
 ++count;
 for(int j=mx(0,fl(v-d+width));j<mn(2*width,v+d+width);j++)for(int i=mx(0,fl(u-w));i<mn(length,u+w);i++){
  float a=i+.5f-u,b=j+.5f-width-v;
  if(ab(a)<=w&&ab(b)<=d)zone[i+int(length)*j]=B(count);
 }
 return count;
}
API(farmLevel) float farmLevel(float x,float y){return level(x,y);}
}
