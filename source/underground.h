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
void ore(float x,float y,float z,U id){
 int a=fl(x),b=fl(y);if(mined(a,b)||total>=256)return;
 int kind=hash(id)%3,hits=0;
 if(sites)hits=mx(0,mineralAt(a,b).action-57);
 list[total++]={a,b,kind,z};
 if(!visible({a+.5f,b+.5f,z},1.55f))return;
 float d=root(sq(x-X)+sq(y-Y));
 LocalRig rig;
 space({a+.5f,b+.5f,z},rand1(id)*TAU,sm(60,39,d),d);
 // Match the half-metre centre used by the mining reticle.
 origin.x=(a-int(X))+.5f-(X-int(X));
 origin.y=(b-int(Y))+.5f-(Y-int(Y));
 V crystal=mineral(kind);
 int first=count;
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
  V vein=axisZ*(.24f+.4f*rand1(id+j))+axisX*(.22f*sin1(j))+axisY*(.16f*cos1(j*3));
  V color=crystal*(.82f+.3f*rand1(id+j));
  rod(p,p+vein,.113f,.084f,color,6,true);
  rod(p+vein,p+vein*1.32f,.084f,.002f,mix(color,rgb(0xf3fbff),.44f),6,true);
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
  float z=terrainZ(a,b);
  float grade=root(sq(terrainZ(a+2,b)-terrainZ(a-2,b))+sq(terrainZ(a,b+2)-terrainZ(a,b-2)))*.25f;
  float relief=mx(ab(terrainZ(a+24,b)-z),ab(terrainZ(a,b+24)-z));
  // Keep exposed veins on accessible rocky slopes and canyon ledges.
  if(grade<1.18f&&(grade>.26f||relief>7||habitat(a,b).kind==1||z>90&&grade>.08f))
   ore(a,b,drawHeight(double(fl(a))+.5,double(fl(b))+.5),id);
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
