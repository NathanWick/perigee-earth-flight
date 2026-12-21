namespace hollows {
API(caveMouth) int caveMouth(int i,int j){
 auto m=mouth(i,j);params[162]=m.x;params[163]=m.y;return m.valid?1+m.lava:0;
}

API(greatHall) int hall(int i,int j){
 auto m=mouth(i,j);if(!m.valid)return 0;
 for(int k=0;k<12;k++)if(giant(m.id,k)&&!(i==-8&&!j&&!k))
  return k*352+int(143+59*rand1(hash(m.id+U(k)*1597)+1));
 return 0;
}
API(cavePortal) int portalType(int i,int j){auto m=mouth(i,j);return m.valid?portal(0,m.id):-1;}
struct Deposit{int x,y,kind;float z;};
Deposit list[256];int total;
B tips[256];
API(oreCrystals) int oreCrystals(int index){return index>=0&&index<total?tips[index]:0;}
API(oreList) Deposit* oreList(){return list;}
API(oreCount) int oreCount(){return total;}
bool aiming;int aimX,aimY;
API(targetOre) void targetOre(int on,int x,int y){aiming=on;aimX=x;aimY=y;}
// Key mineral state by site instead of searching every strike in the
// lifetime of the world for each ore in view. Farm plots draw separately.
struct Change{int x,y,action;};
Change edits[65536],minerals[131072];int edited=0,sites=0;
Change& mineralAt(int x,int y){
 U i=seed(x,y)&131071;
 while(minerals[i].action&&(minerals[i].x!=x||minerals[i].y!=y))i=(i+1)&131071;
 return minerals[i];
}
API(clearField) void clearField(){
 if(sites)memset(minerals,0,sizeof minerals);
 edited=sites=0;
}
API(fieldEdit) void fieldEdit(int x,int y,int op){
 if(op==56){if(edited<65536)edits[edited++]={x,y,op};return;}
 Change &p=mineralAt(x,y);
 if(!p.action){if(sites>=98304)return;++sites;}
 if(p.action!=55&&(op==55||op>p.action))p={x,y,op};
}
bool mined(int x,int y){return sites&&mineralAt(x,y).action==55;}
float impact[5]={0,0,0,-1,0};
API(rockStrike) void rockStrike(float x,float y,float z,float t,int kind){
 impact[0]=x;impact[1]=y;impact[2]=z;impact[3]=t;impact[4]=kind;
}
V mineral(int k){return k==0?rgb(0xef9866):k==1?rgb(0xc2d3e3):rgb(0x78ead9);}
void ore(float x,float y,float z,U id,float dx=0,float dy=0){
 int a=fl(x),b=fl(y);if(mined(a,b)||total>=256)return;
 int kind=hash(id)%3,hits=0;
 if(sites)hits=mx(0,mineralAt(a,b).action-57);
 int n=variation::crystals(id),remaining=mx(1,n-hits);
 tips[total]=remaining;
 list[total++]={a,b,kind,z};
 if(!visible({a+.5f,b+.5f,z},1.55f))return;
 float d=root(sq(x-X)+sq(y-Y));
 LocalRig rig;
 space({a+.5f,b+.5f,z},rand1(id)*TAU,sm(60,39,d),d);
 // Match the half-metre centre used by the mining reticle.
 origin.x=(a-int(X))+.5f-(X-int(X));
 origin.y=(b-int(Y))+.5f-(Y-int(Y));
 // Seat the matrix in the face. Retain a little upward growth.
 if((dx||dy)&&axisZ.z>.0001f){
  float size=axisZ.z;
  axisZ=norm(V{-.82f*dx,-.82f*dy,1})*size;
  axisY=norm(cross(axisZ,axisX))*size;
  axisX=norm(cross(axisY,axisZ))*size;
 }
 V crystal=mineral(kind);
 int first=count;
 float scale=1-hits*.14f;
 axisZ=axisZ*scale;
 float side=.46f+.125f*rand1(id+611);
 V matrix=mix(rgb(0x343544),rgb(0x645a67),rand1(id+604));
 oval(pos(0,0,.16f),{.72f*scale,side*scale,.44f},matrix,6);
 // Smaller pieces of country rock along the exposed edge. The taper
 // removes them before a distant seam becomes a few pixels across.
 float detail=sm(27,10,d);
 if(detail>.001f)for(int j=0;j<5;j++){
  float a=j*2.4f+.48f*rand1(id+630+j),w=(.073f+.09f*rand1(id+j+687))*scale*detail;
  V point=pos(.56f*scale*cos1(a),.83f*side*scale*sin1(a),.21f+.15f*rand1(id+658+j));
  oval(point,{1.15f*w,w,.92f*w},mix(matrix,crystal,.035f+.23f*rand1(id+697+j)),4);
 }
 for(int k=0;k<hits;k++){
  V last=pos(0,0,.61f);
  for(int j=1;j<=5;j++){
   float a=k*3.4f+.73f*sin1(j*7.f);
   V next=pos(cos1(a)*.134f*j*scale,sin1(a)*.093f*j*scale,.62f-.013f*j*j);
   rod(last,next,.039f,.024f,rgb(0x21191d),4);last=next;
  }
 }
 // The tallest crystal survives until the seam breaks. Chips change the
 // silhouette but never the ore kind, number of strikes or material yield.
 for(int j=0;j<remaining;j++){
  U seed=hash(id+113*j);
  float t=TAU*j/n+.56f*rand1(seed+1),c=cos1(t),s=sin1(t);
  float radius=scale*(.103f+.062f*rand1(seed+2))*(j?.88f:1.12f);
  float reach=scale*(j?.32f+.10f*rand1(seed+3):.125f);
  V p=pos(reach*c,.83f*reach*s,.27f);
  V vein=axisZ*((j?.31f:.56f)+(j?.235f:.20f)*rand1(seed+4))+(axisX*c+axisY*s)*((j?.105f:.04f)+.185f*rand1(seed+5));
  V color=crystal*(.8f+.31f*rand1(seed+6));
  int sides=5+seed%3;
  // Continuous facets from the socket to a slightly off-centre point.
  // Use the same five triangles per face at every distance.
  V up=norm(vein),u=norm(cross(up,axisX)),v=cross(up,u);
  V apex=p+vein*(1.24f+.135f*rand1(seed+7))+u*(.23f*radius);
  V foot={},waist={},rim={};
  for(int k=0;k<=sides;k++){
   float a=TAU*(k%sides)/sides;
   V out=(u*cos1(a)+v*sin1(a))*radius;
   V f=p+out*.82f,b=p+vein*.56f+out,r=p+vein+out*.87f;
   if(k){
    V facet=mix(color,rgb(0xf5fbff),.28f*rand1(seed+24+k));
    V base=color*(.61f+.17f*rand1(seed+9+k));
    surface(foot,f,waist,base);surface(waist,f,b,base);
    surface(waist,b,rim,facet);surface(rim,b,r,facet*(1.04f+.16f*rand1(seed+19+k)));
    surface(rim,r,apex,mix(color,rgb(0xf3fbff),.28f+.52f*rand1(seed+34+k)));
   }
   foot=f;waist=b;rim=r;
  }
 }
 if(aiming&&a==aimX&&b==aimY)bonds::tint(first);
}
void draw(){
 total=0;if(h>140||(!params[128]&&!near(X,Y)))return;
 float t=impact[3];
 if(t>=0&&t<.65f){
  V o={impact[0],impact[1],impact[2]+.38f};
  space(o,0,1,1);
  for(int k=0;k<16;k++){
   float a=k*2.4f;
   V v={cos1(a)*1.8f,sin1(a)*1.8f,1.1f+rand1(k+511)*2};
   V q=o+v*t-V{0,0,4.91f*t*t};
   if(q.z>o.z-.36f)rod(q,q+v*.031f,.035f,.013f,k%3?mineral(int(impact[4])):rgb(0xffdf94),4);
  }
 }
 Site p=site(X,Y);float x0=X-p.x,y0=Y-p.y;
 bool cave=zone(p)&&land(X,Y)>.92f;
 if(cave){
  int first=mx(0,fl((p.y-52)/2)*2),end=mn(length,p.y+52);
  for(int j=first;j<end;j+=2)for(int k=0;k<2;k++){
    float m=axis(j,p)+(k?offset(j,p.id):0),n=axis(j+2,p)+(k?offset(j+2,p.id):0);
    float r=width(j,p.id),w=width(j+2,p.id),z=floor(j,p,k),zz=floor(j+2,p,k);
    if(ab(p.x-m)>54||ab(Z-z)>62)continue;
    for(int side=-1;side<=1;side+=2){
     if(separation(j)<.01f&&ab(offset(j,p.id))<2*r&&((side==1)==((offset(j,p.id)>=0)!=bool(k))))continue;
     V a={x0+m+side*(r-.63f),y0+j,z},b={x0+n+side*(w-.63f),y0+j+2,zz};
     // A missing bank is a junction. Keep passage mouths clear.
     if(strata::cut(a.x,a.y)||strata::cut(b.x,b.y)||(!k&&wing(site(a.x+side*1.9f,a.y))))continue;
     if(visible(a,3)){
      U id=p.id+17*j+side;
      LocalRig rig;
      space(a,rand1(id)*TAU,1,0);
      V bank={(x0-X)+m+side*(r-.63f),(y0-Y)+j,z};
      V endBank={(x0-X)+n+side*(w-.63f),(y0-Y)+j+2,zz};
      V col=mix(rgb(p.lava?0x644338:0x596677),rgb(0x090b13),sm(7,39,ab(j-p.y)));
      float size=.18f+.61f*rand1(id+14);
      oval(bank,{size,size*.87f,size*.94f},col*.72f,8);
      for(int chip=0;chip<5;chip++){
       float s=.047f+.14f*rand1(id+chip);
       V q=mix(bank,endBank,chip*.2f)-V{side*(size+rand1(id+chip)*1.37f),0,-.24f*s};
       oval(q,{s,s*.81f,s*.79f},col*(.44f+.42f*rand1(id+chip+10)),6);
      }
     }
     if(p.lava){
      auto pool=[&](V point,int row,float edge){
       float width=.77f+.66f*sin1(row*.54f)+.47f*rand1(p.id+row);
       return point+V{-side*(.78f+.35f*sin1(row*.66f)+edge*width),0,.08f};
      };
      for(int i=0;i<4;i++){
       int start=count;
       V a0=pool(a,j,i*.25f),a1=pool(a,j,(i+1)*.25f),b0=pool(b,j+2,i*.25f),b1=pool(b,j+2,(i+1)*.25f);
       U col=pack(mix(rgb(0xc32409),rgb(0xffae25),(.71f+.26f*sin1(T*1.1f+j+i))*sm(1.9f,0,ab(i-1.5f))));
       face(a0,a1,b0,col);face(b0,a1,b1,col);
       for(int t=start;t<count;t++)verts[t].c=(verts[t].c&0xffffff)|0x40000000;
      }
     }
    }
    if(j%24==0&&ab(p.y-j)<44&&!strata::cut(x0+m+r*.64f,y0+j))ore(x0+m+r*.64f,y0+j,z,p.id+j+17*k);
   }
 }
 if(!params[128])return;
 if(Z>terrainZ(X,Y)-4)for(int i=int(fl(X/13))-5;i<=int(fl(X/13))+5;i++)for(int j=int(fl(Y/13))-5;j<=int(fl(Y/13))+5;j++){
  U id=seed(i,j);if(rand1(id+702)>.39f)continue;
  float a=(i+rand1(id+282))*13,b=(j+rand1(id+27))*13;
  if(sq(X-a)+sq(Y-b)>3500||modified(fl(a),fl(b))||land(a,b)<.9f||shoreDistance(a,b)<1)continue;
  a=fl(a)+.5f;b=fl(b)+.5f;
  float z=terrainZ(a,b);
  float dx=(terrainZ(a+2,b)-terrainZ(a-2,b))*.25f;
  float dy=(terrainZ(a,b+2)-terrainZ(a,b-2))*.25f;
  float grade=root(dx*dx+dy*dy);
  // Exposure, not altitude or a whole biome, uncovers veins. A broad
  // folded seam concentrates outcrops across a slope. Leave occasional
  // loose pieces on flatter ground. Never retire an unfinished strike.
  bool struck=sites&&mineralAt(fl(a),fl(b)).action>=57;
  if(!struck){
   if(grade>1.85f)continue;
   float relief=mx(ab(terrainZ(a+24,b)-terrainZ(a-24,b)),ab(terrainZ(a,b+24)-terrainZ(a,b-24)));
   float exposed=sm(.18f,.53f,grade)*(.27f+.73f*sm(5,20,relief));
   float seam=sm(.22f,.68f,noise(a*.021f+z*.032f,b*.022f-z*.018f));
   float chance=.009f+exposed*(.26f+.63f*seam);
   if(rand1(id+704)>=chance)continue;
  }
  ore(a,b,drawHeight(double(a),double(b)),id,dx,dy);
 }
 for(int i=0;i<edited;i++){
  auto p=edits[i];if(p.action!=56||sq(X-p.x)+sq(Y-p.y)>2500)continue;
  float a=p.x+.5f,b=p.y+.5f,z=terrainZ(a,b);
  space({a,b,z+.038f},0,1,0);
  for(int j=-2;j<=2;j++){
   V l={a+j*.199f,b-.47f,0},r={l.x,b+.47f,0};
   l.z=terrainZ(l.x,l.y)+.055f;r.z=terrainZ(r.x,r.y)+.055f;
   rod(l,r,.117f,.117f,j%2?rgb(0x694630):rgb(0x805635),6);
  }
 }
}
}
