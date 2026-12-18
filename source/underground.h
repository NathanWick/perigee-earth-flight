namespace hollows {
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
void ore(float x,float y,float z,U id){
 int a=fl(x),b=fl(y);if(mined(a,b)||total>=256)return;
 int kind=hash(id)%3;
 list[total++]={a,b,kind,z};
 if(!visible({a+.5f,b+.5f,z},1.55f))return;
 float d=root(sq(x-X)+sq(y-Y));
 space({a+.5f,b+.5f,z},rand1(id)*TAU,sm(60,39,d),d);
 V crystal=kind==0?rgb(0xef9866):kind==1?rgb(0xc2d3e3):rgb(0x78ead9);
 oval(pos(0,0,.16f),{.72f,.53f,.44f},rgb(0x414354),6);
 for(int j=0;j<8;j++){
  V p=pos(.46f*cos1(j*2.4f),.36f*sin1(j*2.4f),.25f);
  rod(p,p+axisZ*(.17f+.34f*rand1(id+j))+axisX*(.22f*sin1(j)),.128f,.048f,crystal*(.82f+.3f*rand1(id+j)),5);
 }
}
void draw(){
 total=0;if(!params[128]||h>50)return;
 Site p=site(X,Y);float x0=X-p.x,y0=Y-p.y;
 bool cave=zone(p)&&land(X,Y)>.92f;
 if(cave){
  int first=mx(0,fl((p.y-96)/2)*2),end=mn(length,p.y+96);
  // Triangulate the union of both routes. No end caps at the streaming radius.
  auto panel=[](V a,V b,V c,V d,V col){
   U v=pack(col);face(a,b,c,v);face(c,d,a,v);
  };
  for(int j=first;j<end;j+=2){
   float s=spine(j,p.id),u=offset(j,p.id);
   float r=width(j,p.id);
   float z=floor(j),zz=floor(j+2);
   for(int k=0;k<2;k++){
    float m=s+(k?u:0),n=spine(j+2,p.id)+(k?offset(j+2,p.id):0);
    if(ab(p.x-m)>96)continue;
    float w=width(j+2,p.id),du=offset(j+2,p.id);
    V rock=p.lava?rgb(0x413438):rgb(0x536877);
    V gravel=p.lava?rgb(0x53423c):rgb(0x57605c);
    fade=fog(18);
    auto pt=[&](float a,int row,float top){
     float y=j+row*2,b=row?n:m;
     Site q={b+a*(row?w:r),y,p.id,p.lava};
     float t=row?zz:z;
     return V{x0+q.x,y0+y,mix(t,roof(q),top)};
    };
    // A common floor at the junction keeps the two tunnels connected.
    float l=-1,f=1,ll=-1,ff=1;
    if(ab(u)<2*r||ab(du)<2*w){
     if((u>=0)!=bool(k)){f=mn(1,ab(u)/2/r);ff=mn(1,ab(du)/2/w);}
     else{l=-mn(1,ab(u)/2/r);ll=-mn(1,ab(du)/2/w);}
    }
    V floorCol=gravel*(.81f+.21f*rand1(p.id+j));
    panel(pt(l,0,0),pt(f,0,0),pt(ff,1,0),pt(ll,1,0),floorCol);
    for(int i=0;i<6;i++){
     float a=i/6.f,b=(i+1)/6.f;
     V A=pt(mix(l,f,a),0,1),B=pt(mix(l,f,b),0,1),C=pt(mix(ll,ff,b),1,1),D=pt(mix(ll,ff,a),1,1);
     panel(A,D,C,B,rock*(.42f+.26f*rand1(p.id+j+i)));
     if(j==0||j>=length-2){
      if(j){A=D;B=C;}
      panel(A,B,V{B.x,B.y,terrainZ(B.x,B.y)+.08f},V{A.x,A.y,terrainZ(A.x,A.y)+.08f},rock*.72f);
     }
    }
    for(int side=-1;side<=1;side+=2){
     if((side<0?l>-.999f:f<.999f))continue;
     V a=pt(side,0,0),b=pt(side,1,0),c=pt(side,1,1),d=pt(side,0,1);
     V shift={side*(.24f+.55f*rand1(p.id+j)),0,0};
     V e=mix(a,d,.42f)+shift,g=mix(b,c,.42f)+V{side*(.24f+.55f*rand1(p.id+j+2)),0,0};
     panel(a,b,g,e,rock*(.8f+.32f*rand1(j+3)));panel(e,g,c,d,rock*.68f);
     if(p.lava){
      V v={0,0,.07f};
      int start=count;
      panel(a+v,b+v,b+v-V{side*.54f,0,0},a+v-V{side*.61f,0,0},rgb(0xff6a16)*(1+.15f*sin1(T+j)));
      for(int t=start;t<count;t++)verts[t].c=(verts[t].c&0xffffff)|0x40000000;
     }
    }
    if(j%24==0&&ab(p.y-j)<44)ore(x0+m+r*.64f,y0+j,z,p.id+j+17*k);
   }
  }
 }
 if(Z>terrainZ(X,Y)-4)for(int i=int(fl(X/13))-5;i<=int(fl(X/13))+5;i++)for(int j=int(fl(Y/13))-5;j<=int(fl(Y/13))+5;j++){
  U id=seed(i,j);if(rand1(id+702)>.39f)continue;
  float a=(i+rand1(id+282))*13,b=(j+rand1(id+27))*13;
  if(sq(X-a)+sq(Y-b)>3500||modified(fl(a),fl(b))||land(a,b)<.9f||shoreDistance(a,b)<1)continue;
  float z=terrainZ(a,b);
  if(z>66||ab(terrainZ(a+2,b)-z)>.6f||habitat(a,b).kind==1)ore(a,b,z,id);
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
