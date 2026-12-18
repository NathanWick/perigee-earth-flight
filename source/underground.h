namespace hollows {
API(caveMouth) int caveMouth(int i,int j){
 auto m=mouth(i,j);params[162]=m.x;params[163]=m.y;return m.valid?1+m.lava:0;
}

struct Deposit{int x,y,kind;float z;};
Deposit list[256];int total;
API(oreList) Deposit* oreList(){return list;}
API(oreCount) int oreCount(){return total;}
struct Change{int x,y,action;};
Change edits[8192];int edited=0;
API(clearField) void clearField(){edited=0;}
API(fieldEdit) void fieldEdit(int x,int y,int op){if(edited<8192)edits[edited++]={x,y,op};}
bool mined(int x,int y){
 for(int i=0;i<edited;i++)if(edits[i].action==55&&edits[i].x==x&&edits[i].y==y)return true;
 return false;
}
float impact[5]={0,0,0,-1,0};
API(rockStrike) void rockStrike(float x,float y,float z,float t,int kind){
 impact[0]=x;impact[1]=y;impact[2]=z;impact[3]=t;impact[4]=kind;
}
V mineral(int k){return k==0?rgb(0xef9866):k==1?rgb(0xc2d3e3):rgb(0x78ead9);}
void ore(float x,float y,float z,U id){
 int a=fl(x),b=fl(y);if(mined(a,b)||total>=256)return;
 int kind=hash(id)%3,hits=0;
 for(int j=0;j<edited;j++)if(edits[j].x==a&&edits[j].y==b&&edits[j].action>=58)hits=mx(hits,edits[j].action-57);
 list[total++]={a,b,kind,z};
 if(!visible({a+.5f,b+.5f,z},1.55f))return;
 float d=root(sq(x-X)+sq(y-Y));
 space({a+.5f,b+.5f,z},rand1(id)*TAU,sm(60,39,d),d);
 V crystal=mineral(kind);
 float scale=1-hits*.14f;
 axisZ=axisZ*scale;
 oval(pos(0,0,.16f),{.72f*scale,.53f*scale,.44f},rgb(0x414354),6);
 for(int k=0;k<hits;k++){
  V last=pos(0,0,.61f);
  for(int j=1;j<=5;j++){
   float a=k*3.4f+.73f*sin1(j*7.f);
   V next=pos(cos1(a)*.134f*j*scale,sin1(a)*.093f*j*scale,.62f-.013f*j*j);
   rod(last,next,.039f,.024f,rgb(0x21191d),4);last=next;
  }
 }
 for(int j=hits*2;j<8;j++){
  V p=pos(.46f*scale*cos1(j*2.4f),.36f*scale*sin1(j*2.4f),.25f);
  rod(p,p+axisZ*(.17f+.34f*rand1(id+j))+axisX*(.22f*sin1(j)),.128f,.048f,crystal*(.82f+.3f*rand1(id+j)),5);
 }
}
// Immutable vault vertices are expensive to survey. Keep a small
// rolling window, applying the current edit field on every draw.
struct CapPoint {V p;float cover,limit;};
struct CapPatch {U id;int j;CapPoint nodes[5][9];};
CapPatch vaults[96][2][6];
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
  int first=mx(0,fl((p.y-96)/2)*2),end=mn(length,p.y+96);
  float ventY=saddle(p),ventX=x0+axis(ventY,p);
  bool daylight=ab(p.y-ventY)<114&&rockCover(ventX,y0+ventY)<=0;
  // Darkness beyond the torch range obscures only the unloaded continuation.
  auto panel=[&](V a,V b,V c,V d,V col){
   V mid=(a+b+c+d)*.25f;
   float d2=dot(mid-eye,mid-eye),flame=params[180]>0?1:0;
   float rim=sm(24,0,mn(mid.y-y0,length-(mid.y-y0)));
   float look=ab(dot(norm(cross(b-a,c-a)),norm(eye-mid)));
   float light=(.14f+.24f*rim+(.43f+.94f*flame)/(1+.022f*d2))*(.68f+.35f*look);
   float shaft=daylight?sm(23,0,root(sq(mid.y-y0-ventY)+sq(mid.x-ventX))):0;
   V rock=col*V{1,.87f,.72f}*(light+shaft*.75f);
   if(p.lava)rock=rock+V{61,12,2}*(sm(1.8f,-.3f,mid.z-floor(mid.y-y0,p,0))*(.6f+.4f*sin1(mid.y*.93f)));
   U v=pack(mix(rock,rgb(0x090911),sm(1050,5950,d2)));face(a,b,c,v);face(c,d,a,v);
  };
  for(int j=first;j<end;j+=2){
   float s=axis(j,p),u=offset(j,p.id);
   float r=width(j,p.id);
   for(int k=0;k<2;k++){
    float z=floor(j,p,k),zz=floor(j+2,p,k);
    float m=s+(k?u:0),n=axis(j+2,p)+(k?offset(j+2,p.id):0);
    if(ab(p.x-m)>96)continue;
    float w=width(j+2,p.id),du=offset(j+2,p.id);
    V rock=p.lava?rgb(0x413438):rgb(0x536877);
    V gravel=p.lava?rgb(0x53423c):rgb(0x57605c);
    fade=fog(18);
    auto pt=[&](float a,int row,float top){
     float y=j+row*2,b=row?n:m;
     Site q={b+a*(row?w:r),y,p.id,p.lava,p.i,p.j};
     float t=row?zz:z;
     return V{x0+q.x,y0+y,top?mix(t,roof(q,k),top):t};
    };
    // A common floor at the junction keeps the two tunnels connected.
    float l=-1,f=1,ll=-1,ff=1;
    if(separation(j)<.01f&&(ab(u)<2*r||ab(du)<2*w)){
     if((u>=0)!=bool(k)){f=mn(1,ab(u)/2/r);ff=mn(1,ab(du)/2/w);}
     else{l=-mn(1,ab(u)/2/r);ll=-mn(1,ab(du)/2/w);}
    }
    if(j==0||j==length-2){
     int endRow=j?1:0;
     for(int u=0;u<12;u++){
      V a=pt(mix(j?ll:l,j?ff:f,u/12.f),endRow,0),b=pt(mix(j?ll:l,j?ff:f,(u+1)/12.f),endRow,0);
      V delta={0,j?2.2f:-2.2f,-.11f};
      panel(a,b,b+delta,a+delta,gravel);
     }
    }
    if((j==first&&j>0)||(j==end-2&&j<length-2)){
     int row=j==first?0:1;
     for(int i=0;i<6;i++){
      float a=mix(row?ll:l,row?ff:f,i/6.f),b=mix(row?ll:l,row?ff:f,(i+1)/6.f);
      panel(pt(a,row,0),pt(b,row,0),pt(b,row,1),pt(a,row,1),rgb(0x090911));
     }
    }
    V floorCol=gravel*(.89f+.058f*rand1(p.id+j));
    // Stratified ledges and veins follow the branch cross section.
    for(int i=0;i<5;i++){
     float a=i*.2f,b=a+.2f;
     panel(pt(mix(l,f,a),0,0),pt(mix(l,f,b),0,0),pt(mix(ll,ff,b),1,0),pt(mix(ll,ff,a),1,0),floorCol*(.91f+.12f*rand1(p.id+5*j+i)));
    }
    for(int i=0;i<6;i++){
     float a=i/6.f,b=(i+1)/6.f;
     V A=pt(mix(l,f,a),0,1),B=pt(mix(l,f,b),0,1),C=pt(mix(ll,ff,b),1,1),D=pt(mix(ll,ff,a),1,1);
     V tint=rock*(.42f+.26f*rand1(p.id+j+i));
     // Refine only roofs that can intersect exposed ground. In a
     // stacked crossing a cut in the upper roof cannot remove the lower.
     bool nearCut=sculpt::nearby(A.x,A.y)&&(
       sculpt::offset(A.x,A.y)<-1||sculpt::offset(B.x,B.y)<-1||
       sculpt::offset(C.x,C.y)<-1||sculpt::offset(D.x,D.y)<-1);
     if((ab(j-ventY)<=12||nearCut)&&visible((A+C)*.5f,14)){
      auto &patch=vaults[(j/2)%96][k][i];
      if(patch.id!=p.id||patch.j!=j){
       patch.id=p.id;patch.j=j;
       for(int v=0;v<=4;v++)for(int h=0;h<=8;h++){
        V point=mix(mix(A,B,h/8.f),mix(D,C,h/8.f),v/4.f);
        Site section={point.x-x0,point.y-y0,p.id,p.lava,p.i,p.j};
        int lane=upper(section);
        float limit=64,cover=64;
        if(lane>=0&&(lane==k||separation(section.y)<.01f)){
         float vault=roof(section,lane);
         // Match the perimeter of the coarser wall panels exactly.
         float refine=sm(0,1.05f,-gap(section))*sm(12,10,ab(section.y-ventY));
         point.z=mix(point.z,vault,refine);
         cover=surface(point.x,point.y,countryRock(point.x,point.y),section)-vault;
         limit=thickness(section,lane,-.35f);
        }
        patch.nodes[v][h]={point,cover,limit};
       }
      }
      Grid row[9]={};
      for(int v=0;v<=4;v++){
       Grid left={},prev={};
       for(int h=0;h<=8;h++){
        auto sample=patch.nodes[v][h];
        V point=sample.p;
        float thickness=mx(sample.limit,sample.cover+sculpt::offset(point.x,point.y));
        float d=dot(point-eye,point-eye);
        V tone=mix(tint*(.38f+sm(2,0,thickness)*.8f+(.4f+.7f*(params[180]>0))/(1+.02f*d)),rgb(0x090911),sm(1050,5950,d));
        Grid here={toCam(point),tone,point,thickness};
        if(h&&v){
         clipRock(prev,left,here);clipRock(prev,here,row[h]);
        }
        prev=row[h];row[h]=here;left=here;
       }
      }
     }else panel(A,D,C,B,tint);
     if(j==0||j>=length-2){
      if(j){A=D;B=C;}
      panel(A,B,V{B.x,B.y,terrainZ(B.x,B.y)+.08f},V{A.x,A.y,terrainZ(A.x,A.y)+.08f},rock*.72f);
     }
    }
    for(int side=-1;side<=1;side+=2){
     if((side<0?l>-.999f:f<.999f))continue;
     V a=pt(side,0,0),b=pt(side,1,0),c=pt(side,1,1),d=pt(side,0,1);
     // Fractured strata, fractured basalt and rock fans at the foot.
     auto lip=[&](V lo,V hi,int row,int band){
      float q=.2f*band,seed=rand1(p.id+row*33+band+side);
      float jut=sin1(PI*q);
      V edge=mix(lo,hi,q+.13f*(seed-.5f)*jut);
      edge.x+=side*jut*(.9f*seed+.36f*sin1(row*.4f+band));
      return edge;
     };
     for(int band=0;band<5;band++){
      V l0=lip(a,d,j,band),l1=lip(b,c,j+2,band),h1=lip(b,c,j+2,band+1),h0=lip(a,d,j,band+1);
      V strata=rock*(.72f+.51f*rand1(p.id+band*719+j/6));
      panel(l0,l1,h1,h0,strata);
      if(!band&&rand1(p.id+17*j+side)<.82f){
       float f=rand1(p.id+j*19+side+band);
       V center=mix(l0,l1,f)+(band?V{0,0,.95f}:V{0,0,.22f});
       space(center,rand1(p.id+j+side)*TAU,1,0);
       float w=.33f+f*1.28f;
       V tone=mix(strata*(.36f+.56f*f),rgb(0x090911),sm(15,72,ab(j-p.y)));
       oval(origin,{w,w*.81f,w*(band?.75f:.82f)},tone,5);
       if(!band){
        for(int chip=0;chip<5;chip++){
         float size=.06f+.5f*rand1(j+chip+side);
         V o=mix(a,b,chip*.2f)-V{side*(w+.4f+rand1(chip+j)),0,-.06f};
         oval(o,{size,size*.88f,size*.72f},tone,4);
        }
       }
      }
     }
     if(ab(j-p.y)<40){
      for(int chip=0;chip<6;chip++){
       U id=p.id+chip*37+j*117+side;
       float part=rand1(id+10),size=.04f+.24f*sq(rand1(id+55));
       V o=mix(a,b,part)-V{side*(1.5f+rand1(id)*r*.72f),0,0};
       space(o,TAU*part,1,0);
       oval(origin,{size,size*.78f,size*.43f},rock*(.4f+.55f*part),4);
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
    if(j%24==0&&ab(p.y-j)<44)ore(x0+m+r*.64f,y0+j,z,p.id+j+17*k);
   }
  }
 }
 if(!params[128])return;
 if(Z>terrainZ(X,Y)-4)for(int i=int(fl(X/13))-5;i<=int(fl(X/13))+5;i++)for(int j=int(fl(Y/13))-5;j<=int(fl(Y/13))+5;j++){
  U id=seed(i,j);if(rand1(id+702)>.39f)continue;
  float a=(i+rand1(id+282))*13,b=(j+rand1(id+27))*13;
  if(sq(X-a)+sq(Y-b)>3500||modified(fl(a),fl(b))||land(a,b)<.9f||shoreDistance(a,b)<1)continue;
  float z=terrainZ(a,b);
  float grade=root(sq(terrainZ(a+2,b)-terrainZ(a-2,b))+sq(terrainZ(a,b+2)-terrainZ(a,b-2)))*.25f;
  float relief=mx(ab(terrainZ(a+24,b)-z),ab(terrainZ(a,b+24)-z));
  // Keep exposed veins on accessible rocky slopes and canyon ledges.
  if(grade<1.18f&&(grade>.26f||relief>7||habitat(a,b).kind==1||z>90&&grade>.08f))
   ore(a,b,terrainZ(fl(a)+.5f,fl(b)+.5f),id);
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
