// Static cave details share the terrain VBO. The liquid material (210–214)
// animates on the GPU without re-tessellating the floor on each frame.
namespace flowstone {
constexpr float dry=-1.e7f;
API(caveWater) float level(float x,float y,float feet){
 if(!hollows::near(x,y))return dry;
 const auto c=section(fl(x),fl(y),band(feet));
 if(c.water< -1||feet>c.line+3.5f||feet<c.line-8||modified(fl(x),fl(y)))return dry;
 return hollows::survey(hollows::site(x,y)).level;
}
V light(V rgb0,float light,float wet,float pattern,float z,V normal){
 float facing=sat(.47f+.42f*normal.z+.26f*normal.y+.22f*normal.x);
 V bounce=V{.11f,.38f,.40f}*(wet*sm(13,0,ab(z))*(1-.58f*normal.z));
 V sky=V{.78f,.92f,1.05f}*(light*(.22f+facing*1.65f));
 V earth=V{1.f,.64f,.39f}*(.11f+.27f*sq(pattern))*(.76f+.48f*normal.y);
 return rgb0*(sky+bounce+earth);
}
struct LakeVertex {V p;U tint;};
// One projection per shared corner, valid for this mesh origin only.
struct Corner {U frame; LakeVertex vertex;};
Corner corners[128*128];
U stamp;
LakeVertex lake(int x,int y){
 auto &v=corners[(x&127)+128*(y&127)];
 if(v.frame==stamp)return v.vertex;
 v.frame=stamp;
 auto s=hollows::site(x,y);
 auto &r=hollows::survey(s);
 auto g=hollows::gallery(r,s.x);
 float d=sat(g.shore*.35f),source=g.light;
 V shallow={46,138,125},deep={4,52,68};
 V col=mix(shallow,deep,d)*(.39f+.88f*source+.15f*noise(.28f*x,.25f*y));
 col=col+V{30,80,83}*(source*source);
 col=mix(col,rgb(0x0b1622),sm(30,51,root(sq(x-X)+sq(y-Y))));
 return v.vertex={toCam({float(x),float(y),r.level}),U(210+4*g.stream+.5f)<<24|(pack(col)&0xffffff)};
}
void liquid(int x,int y){
 auto a=lake(x,y),b=lake(x+1,y),c=lake(x+1,y+1),d=lake(x,y+1);
 tri(a.p,b.p,c.p,a.tint,b.tint,c.tint);
 tri(c.p,d.p,a.p,c.tint,d.tint,a.tint);
}
// Washed limestone chips and cobbles on the exposed edge of the stream.
void cobbles(int x,int y,const Column &c,U id){
 float dist2=sq(x+.5f-X)+sq(y+.5f-Y);
 if(dist2>784||cut(x,y)||modified(x,y))return;
 for(int k=0;k<c.n;k++){
  float floor=c.air[k].lo;
  if(ab(floor-c.line)>1.8f||ab(Z-floor)>22)continue;
  V p={x+.5f,y+.5f,floor};
  if(!visible(p,.84f))return;
  float size=(.075f+.33f*sq(rand1(id+28)))*sm(784,338,dist2);
  V col=mix(rgb(0x51535a),rgb(0xa18b73),rand1(id+9))*(.59f+c.light*.59f);
  space(p,rand1(id+45)*TAU,1,0);
  oval(pos(0,0,-size*.13f),{size,size*.73f,size*.65f},col,6);
  if(dist2<144){
   oval(pos(.32f,.21f,-.01f),{size*.47f,size*.57f,size*.34f},col*1.3f,5);
   oval(pos(.38f,-.15f,-.01f),{size*.4f,size*.28f,size*.29f},col*.81f,5);
  }
  return;
 }
}
// Fluted, tapered spires. Stalactites root into the actual limestone roof
// and reserve headroom. Low drip deposits grow towards them from the bed.
void spire(V base,float height,float radius,U id,float skylight,bool lava){
 float dist=root(sq(base.x-X)+sq(base.y-Y)+sq(base.z-Z+height*.5f));
 if(dist>49||!visible(base+V{0,0,.5f*height},ab(height)*.57f+radius))return;
 float fade=sm(49,36,dist);
 int n=dist<14?9:dist<27?7:5;
 int bands=dist<20?6:4;
 float phase=rand1(id)*TAU;
 V stone=lava?mix(rgb(0x524044),rgb(0xc37244),rand1(id+3)):mix(rgb(0x887764),rgb(0xe1d0ab),rand1(id+3));
 V ring[2][10];U tint[2][10];
 float lean=radius*(rand1(id+22)-.5f)*.67f;
 for(int j=0;j<=bands;j++){
  float t=float(j)/bands,rad=radius*(.018f+sq(1-t)*.63f+.35f*(1-t)+.04f*sin1(13*t)*sm(1,.55f,t));
  int now=j&1,last=1-now;
  for(int i=0;i<n;i++){
   float a=i*TAU/n+phase;
   float flute=.73f+.41f*rand1(id+i*3)+.095f*sin1(phase+.81f*j+2*i);
   float ca=cos1(a),sa=sin1(a);
   V p=base+V{ca*rad*flute+lean*t,sa*rad*flute+lean*sin1(t*3),height*t};
   V normal=norm({ca,sa,(height>0?1.f:-1.f)*(.18f+.6f*sq(1-t))});
   float facing=sat(.42f-.36f*ca+.22f*sa+.24f*normal.z);
   V col=stone*((.15f+.26f*facing+skylight*.68f)*(.77f+.5f*rand1(id+i+20))*(.87f+.27f*t));
   col=col+V{7,21,30}*((.4f+.6f*t)*facing);
   if(lava)col=col+V{37,8,2}*sat(.22f+.56f*t);
   ring[now][i]=toCam(p);
   tint[now][i]=(pack(mix(lava?rgb(0x0b101b):rgb(0x162431),col,.27f+.73f*fade))&0xffffff)|0xd8000000;
  }
  if(!j)continue;
  for(int i=0;i<n;i++){
   int k=(i+1)%n;
   tri(ring[last][i],ring[last][k],ring[now][i],tint[last][i],tint[last][k],tint[now][i]);
   tri(ring[now][i],ring[last][k],ring[now][k],tint[now][i],tint[last][k],tint[now][k]);
  }
 }
}
void deposits(int x,int y,const Column &c,U id,float bed){
 if(c.breach||cut(x,y)||modified(x,y))return;
 float roof=-1e6f,lo=0;
 for(int k=0;k<c.n-1;k++)if(ab(c.air[k].lo-bed)<9){
  roof=c.air[k].hi;lo=c.air[k].lo;
 }
 if(roof-lo<3.7f||ab(roof-Z)>43||c.skin-roof<1.4f)return;
 // Link each cluster to the highest adjacent roof sample, even where
 // relaxation softened the boundary between two different roof heights.
 float rootZ=roof;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  const auto &column=load(x+i,y+j);
  if(column.breach)return;
  for(int q=0;q<column.n-1;q++){
   auto span=column.air[q];
   if(ab(span.lo-lo)<2.2f)rootZ=mx(rootZ,mn(span.hi,roof+3));
  }
 }
 rootZ=mn(c.skin-.43f,rootZ+.89f);
 float voidHeight=roof-lo;
 float size=(.12f+.62f*sq(rand1(id+392)))*mn(14,voidHeight-2.85f);
 int n=1+int(3.6f*rand1(id+331));
 for(int k=0;k<n;k++){
  U code=hash(id+k);
  float dx=k?.75f*(rand1(code+26)-.5f):0,dy=k?.83f*(rand1(code+49)-.5f):0;
  float height=size*(k?.26f+.66f*rand1(code+2):1);
  float width=mn(.92f,.065f+height*(.067f+.092f*rand1(code+33)));
  spire({x+.5f+dx,y+.5f+dy,rootZ},roof-height-rootZ,width*1.34f,code,c.light,c.lava);
  if(c.water<0&&rand1(code+45)<.51f){
   float tip=mn(.7f,height*.36f);
   spire({x+.5f+dx,y+.5f+dy,lo-.18f},tip+.18f,mn(.48f,width),code+47,c.light,c.lava);
  }
 }
}
}
