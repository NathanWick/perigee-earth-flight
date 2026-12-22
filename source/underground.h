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
float lodeScale(U id){return 1.39f+.44f*rand1(id+913);}
float lodeSize[256];
API(oreScale) float oreScale(int i){return i>=0&&i<total?lodeSize[i]:0;}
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
// A buried foot, chipped rim and slanting cap. Use the same number
// of faces as the low-detail ellipsoid but vary the breaks in the rock.
void boulder(V center,V size,V color,U seed,int n){
 V foot=center-axisZ*size.z;
 V top=center+axisZ*size.z+axisX*(size.x*.19f)+axisY*(size.y*.12f);
 V prev={},lip={};
 float spin=TAU*rand1(seed+102);
 for(int i=0;i<=n;i++){
  U k=seed+13*(i%n);
  float a=spin+TAU*((i%n)+.24f*rand1(k+1))/n;
  V side=axisX*(size.x*cos1(a))+axisY*(size.y*sin1(a));
  V lo=center+side*(.84f+.26f*rand1(k+2))-axisZ*(size.z*(.12f+.36f*rand1(k+3)));
  V hi=center+side*(.5f+.36f*rand1(k+4))+axisZ*(size.z*(.34f+.39f*rand1(k+5)));
  if(i){
   V tone=color*(.77f+.32f*rand1(k+6));
   surface(foot,lo,prev,tone*.71f);
   surface(prev,lo,hi,tone);surface(prev,hi,lip,tone*1.09f);
   surface(lip,hi,top,tone*1.19f);
  }
  prev=lo;lip=hi;
 }
}
void ore(float x,float y,float z,U id,float dx=0,float dy=0){
 int a=fl(x),b=fl(y);if(mined(a,b)||total>=256)return;
 int kind=hash(id)%3,hits=0;
 if(sites)hits=mx(0,mineralAt(a,b).action-57);
 int n=variation::crystals(id),remaining=mx(1,n-hits);
 float bulk=lodeScale(id)*(1-hits*.14f);
 lodeSize[total]=bulk;
 tips[total]=remaining;
 list[total++]={a,b,kind,z};
 if(!visible({a+.5f,b+.5f,z},1.65f*bulk))return;
 float d=root(sq(x-X)+sq(y-Y));
 LocalRig rig;
 space({a+.5f,b+.5f,z},rand1(id)*TAU,bulk*sm(60,39,d),d);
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
 float side=.46f+.125f*rand1(id+611);
 V matrix=mix(rgb(0x343544),rgb(0x645a67),rand1(id+604));
 boulder(pos(0,0,.16f),{.77f,side,.46f},matrix,id,8);
 // Interlocking shoulders grow from the same stone. Their exposed
 // facets and the crystals all come from this deposit's one mineral.
 int slabs=4+hash(id+720)%3;
 for(int j=0;j<slabs;j++){
  float turn=TAU*j/slabs+rand1(id+41+j)*.38f;
  float radius=.24f+.13f*rand1(id+47+j);
  float a=cos1(turn),b=sin1(turn);
  V socket=pos(.55f*a,side*.83f*b,.09f+.09f*rand1(id+58+j));
  boulder(socket,{radius,.89f*radius,radius*1.15f},matrix*(.69f+.39f*rand1(id+79+j)),id+81*j,5);
  V band=socket+axisZ*(radius*.77f);
  V tangent=axisX*b-axisY*a;
  boulder(band,{radius*.84f,radius*.72f,radius*.67f},mix(matrix,crystal,.88f),id+630+17*j,5);
  if(d<27)for(int k=0;k<3;k++){
   V nub=band+tangent*((k-1)*.083f)+axisZ*(radius*.39f);
   oval(nub,{.056f,.063f,.037f},mix(crystal,rgb(0xfffaf2),rand1(id+7*j+k)*.5f),4);
  }
 }
 // Smaller pieces of country rock along the exposed edge. The taper
 // removes them before a distant seam becomes a few pixels across.
 float detail=sm(27,10,d);
 if(detail>.001f)for(int j=0;j<5;j++){
  float a=j*2.4f+.48f*rand1(id+630+j),w=(.073f+.09f*rand1(id+j+687))*detail;
  V point=pos(.56f*cos1(a),.83f*side*sin1(a),.21f+.15f*rand1(id+658+j));
  oval(point,{1.15f*w,w,.92f*w},mix(matrix,crystal,.035f+.23f*rand1(id+697+j)),4);
 }
 for(int k=0;k<hits;k++){
  V last=pos(0,0,.61f);
  for(int j=1;j<=5;j++){
   float a=k*3.4f+.73f*sin1(j*7.f);
   V next=pos(cos1(a)*.134f*j,sin1(a)*.093f*j,.62f-.013f*j*j);
   rod(last,next,.039f,.024f,rgb(0x21191d),4);last=next;
  }
 }
 // The tallest crystal survives until the seam breaks. Chips change the
 // silhouette but never the composition, number of strikes or material yield.
 for(int j=0;j<remaining;j++){
  U seed=hash(id+113*j);
  float t=TAU*j/n+.56f*rand1(seed+1),c=cos1(t),s=sin1(t);
  float radius=(.103f+.062f*rand1(seed+2))*(j?.88f:1.12f);
  float reach=(j?.32f+.10f*rand1(seed+3):.125f);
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
// Rendering and contact use the same half-metre site, exposure,
// strike count and removal journal, including outside the camera frustum.
bool outcrop(int i,int j,double x,double y,float radius,float &a,float &b,U &id,float &dx,float &dy){
  id=seed(i,j);if(rand1(id+702)>.39f)return false;
  a=(i+rand1(id+282))*13;b=(j+rand1(id+27))*13;
  if(sq(x-a)+sq(y-b)>radius*radius||highways::lane(a,b)||modified(fl(a),fl(b))||land(a,b)<.9f||shoreDistance(a,b)<1)return false;
  a=fl(a)+.5f;b=fl(b)+.5f;
  if(impactArea(a,b))return false;
  float z=terrainZ(a,b);
  dx=(terrainZ(a+2,b)-terrainZ(a-2,b))*.25f;
  dy=(terrainZ(a,b+2)-terrainZ(a,b-2))*.25f;
  float grade=root(dx*dx+dy*dy);
  // Exposure, not altitude or a whole biome, uncovers veins. A broad
  // folded seam concentrates outcrops across a slope. Leave occasional
  // loose pieces on flatter ground. Never retire an unfinished strike.
  bool struck=sites&&mineralAt(fl(a),fl(b)).action>=57;
  if(!struck){
   if(grade>4.5f)return false;
   float relief=mx(ab(terrainZ(a+24,b)-terrainZ(a-24,b)),ab(terrainZ(a,b+24)-terrainZ(a,b-24)));
   float exposed=sm(.18f,.53f,grade)*(.27f+.73f*sm(5,20,relief));
   float seam=sm(.22f,.68f,noise(a*.021f+z*.032f,b*.022f-z*.018f));
   float chance=.009f+exposed*(.26f+.63f*seam);
   if(rand1(id+704)>=chance)return false;
  }
  return !mined(fl(a),fl(b));
}
// Put the socket in the lower wall, pointing into open air. Where
// two passages merge only the two outside faces contain intact rock.
struct Pocket {float x,y,z,slope;U id;};
bool wallPocket(Site p,float x0,float y0,int j,int lane,Pocket &o){
 float m=axis(j,p),split=offset(j,p.id),r=width(j,p.id);
 U id=p.id+j+17*lane;
 if(lane)m+=split;
 float side=lane?(split<0?-1:1):(split<0?1:-1);
 if(ab(split)>2*r+4&&rand1(id+46)<.5f)side=-side;
 float x=x0+m+side*(r-.42f),y=y0+j;
 // Old saves keyed strikes on the passage floor. Leave an unfinished
 // seam there until the player takes the last piece.
 if(sites){
  float legacy=x0+m+r*.64f;
  int state=mineralAt(fl(legacy),fl(y)).action;
  if(state==55)return false;
  if(state>=57&&fl(legacy)!=fl(x)){
   o={fl(legacy)+.5f,fl(y)+.5f,floor(j,p,lane),0,id};
   return !strata::cut(legacy,y);
  }
 }
 x=fl(x)+.5f;y=fl(y)+.5f;
 if(mined(fl(x),fl(y))||strata::cut(x,y))return false;
 // A side chamber can cut through an otherwise valid tube wall.
 // Check at the rendered socket, including the half-cell rounding.
 Site backing=p;backing.x=x-x0+side*1.1f;backing.y=y-y0;
 if(inside(backing)||strata::cut(x+side*1.1f,y))return false;
 o={x,y,floor(j+.5f,p,lane)+.83f,side*3.1f,id};
 return true;
}
bool mineralBarrier(double x,double y,float z,float w){
 auto overlaps=[&](float a,float b,float h,U seed){
  float scale=sites?1-.14f*mx(0,mineralAt(fl(a),fl(b)).action-57):1;
  scale*=lodeScale(seed);
  return z<h+.99f*scale&&z+1.67f>h-.45f*scale&&sq(x-a)+sq(y-b)<sq(.76f*scale+w);
 };
 for(int i=fl((x-w-2.3)/13);i<=fl((x+w+2.3)/13);i++)
 for(int j=fl((y-w-2.3)/13);j<=fl((y+w+2.3)/13);j++){
  float a,b,dx,dy;U id;
  if(outcrop(i,j,x,y,w+2.3f,a,b,id,dx,dy)&&overlaps(a,b,terrainZ(a,b),id))return true;
 }
 // Cave veins are emitted at both sides of each 24 m cross-section.
 auto p=site(x,y);
 if(!zone(p)||land(x,y)<=.92f)return false;
 int j=24*int(fl((p.y+12)/24));
 if(j<0||j>=length||ab(p.y-j)>w+2.3f)return false;
 for(int k=0;k<2;k++){
  Pocket o;
  if(wallPocket(p,x-p.x,y-p.y,j,k,o)&&overlaps(o.x,o.y,o.z,o.id))return true;
 }
 return false;
}
API(oreBlock) int oreBlock(double x,double y,float z,float w){return mineralBarrier(x,y,z,w);}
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
    Pocket o;
    if(j%24==0&&ab(p.y-j)<44&&wallPocket(p,x0,y0,j,k,o))ore(o.x,o.y,o.z,o.id,o.slope);
   }
 }
 if(!params[128])return;
 if(Z>terrainZ(X,Y)-4)for(int i=int(fl(X/13))-5;i<=int(fl(X/13))+5;i++)for(int j=int(fl(Y/13))-5;j<=int(fl(Y/13))+5;j++){
  U id;float a,b,dx,dy;
  if(!outcrop(i,j,X,Y,59.16f,a,b,id,dx,dy))continue;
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
