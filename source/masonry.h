// Boundary faces only. Fill the outer walls of cuts up to the original
// smooth land so the sides of a pit meet the slope along its rim.
V material(int m,int x,int y,int z){
 constexpr U colors[]={0,0x86af47,0x94a2af,0xc68b51,0xc95638,0x39c2c4,0x97603c,0x655c59};
 return rgb(colors[m])*(.89f+.17f*rand1(seed(x,y)+U(z)*73));
}
void panel(V a,V b,V c,V d,V n,V color,float dist){
 float k=sat(dot(n,sun)*.83f+.17f);
 V base=mix(light(color,.17f+.83f*k),haze,fog(dist));
 if(shadowPass){castFace(a,b,c);castFace(c,d,a);return;}
 auto quad=[](V a,V b,V c,V d,V col){
  U u=pack(col);face(a,b,c,u);face(c,d,a,u);
 };
 quad(a,b,c,d,base);
 if(dist>40)return;
 // Recessed joints and a narrow sunlit lip.
 auto strip=[&](V a,V b,V v,float shade){
  V offset=n*.0025f;
  quad(a+offset,b+offset,b+offset+v,a+offset+v,base*shade);
 };
 strip(a,b,(d-a)*.032f,.64f);strip(b,c,(a-b)*.026f,.69f);
 strip(d,c,(a-d)*.022f,1.16f);strip(a,d,(b-a)*.021f,1.1f);
}
void masonry(){
 if(!used)return;
 if(!shadowPass)memset(cuts,0,sizeof cuts);
 int ox=int(fl(X)),oy=int(fl(Y));
 for(int t=0;t<used;t++){
  auto &c=columns[t];int i=c.x,j=c.y;
  int a=i-ox+256,b=j-oy+256;
  // Keep large player-built silhouettes on the skyline beyond the
  // high-resolution excavation mask.
  if(U(a)>=512||U(b)>=512){
   if(!shadowPass&&c.top>c.base){
    float dist=root(sq(i-X)+sq(j-Y));
    if(dist<1850&&visible({i+.5f,j+.5f,float(c.top)},c.top-c.base+3)){
     V p={float(i),float(j),groundAt(i+.5f,j+.5f)-.55f},e={1,0,0},n={0,1,0};
     V up={0,0,mx(0,c.top-p.z)*sm(1850,1390,dist)};
     V color=material(c.get(c.top-1),i,j,c.top-1);
     panel(p+up,p+up+e,p+up+e+n,p+up+n,{0,0,1},color,dist);
     if(X>i+1||X<i){
      V b=X>i+1?p+e:p;
      panel(b,b+n,b+n+up,b+up,e*(X>i?1:-1),color,dist);
     }
     if(Y>j+1||Y<j){
      V b=Y>j+1?p+n:p;
      panel(b,b+e,b+e+up,b+up,n*(Y>j?1:-1),color,dist);
     }
    }
   }
   continue;
  }
  float x=i,y=j,d=root(sq(x-X)+sq(y-Y));
  if(shadowPass&&d>110)continue;
  if(!shadowPass)cuts[a+512*b]=255;
  if(!shadowPass&&!visible({x+.5f,y+.5f,(c.lo+c.hi)*.5f},3+(c.hi-c.lo)*.5f))continue;
  V E={1,0,0},N={0,1,0},U0={0,0,1};
  float far=fog(d);
  for(int z=mn(c.top,c.lo)-1;z<c.top;z++){
   int m=c.get(z);if(!m)continue;
   V p={x,y,float(z)},q=p+U0;
   V col=material(m,i,j,z);
   if(!c.get(z+1))panel(q,q+E,q+E+N,q+N,U0,col,d);
   if(!c.get(z-1))panel(p,p+N,p+N+E,p+E,U0*(-1),col,d);
  }
  for(int k=0;k<4;k++){
   int dx=k==0?1:k==1?-1:0,dy=k==2?1:k==3?-1:0;
   V dir={float(dx),float(dy),0},across=dx?N:E;
   V edge={x+(dx==1),y+(dy==1),0};
   auto adj=lookup(i+dx,j+dy);
   int level=adj?adj->top:natural(i+dx,j+dy);
   int start=mn(c.lo,adj?adj->lo:level)-1;
   for(int z=start;z<mx(c.top,level);z++){
    int m=c.get(z),other=adj?adj->get(z):z<level?6:0;
    if(adj?(!m||other):(bool(m)==bool(other)))continue;
    V p=edge+V{0,0,float(z)};
    V tint=material(m?m:other,i,j,z);
    panel(p,p+across,p+across+U0,p+U0,m?dir:dir*(-1),tint,d);
    if(!shadowPass&&d<28&&m>0&&m<6){
     auto trim=[&](float u,float v,float w,float h,V color){
      V q=p+dir*.004f+across*u+U0*v;
      U ink=pack(light(color,sat(dot(dir,sun)+.31f)));
      face(q,q+across*w,q+U0*h,ink);face(q+across*w,q+U0*h,q+across*w+U0*h,ink);
     };
     if(m==4){
      for(int row=0;row<4;row++){
       trim(0,row*.25f,1,.017f,rgb(0x957969));
       trim(row&1?.25f:.7f,row*.25f,.017f,.25f,rgb(0x957969));
      }
     }else if(m==3){
      for(int j=1;j<5;j++)trim(0,j*.2f,1,.014f,tint*.42f);
     }else if(m==5){
      trim(.13f,.79f,.74f,.047f,rgb(0xabfdf2));trim(.13f,.14f,.74f,.024f,tint*.51f);
     }else if(m==1)trim(0,0,1,.72f,rgb(0x936948));
    }
   }
   if(!adj){
    V p=edge+V{0,0,float(level)},q=p+across;
    V u=p,v=q;u.z=groundAt(u.x,u.y);v.z=groundAt(v.x,v.y);
    if(ab(u.z-p.z)+ab(v.z-p.z)>.001f){
     U col=pack(mix(rgb(0x825634),haze,far));
     face(p,q,v,col);face(p,v,u,col);
    }
   }
  }
 }
}

// Transient chips get the same perspective and depth test as the rest
// of the scene. The browser supplies ballistic centres and rotation.
struct Chip {float x,y,z,size,angle,tone;};
Chip chips[192];
API(chips) Chip* chipData(){return chips;}
void rubble(){
 for(int i=0;i<params[122]&&i<192;i++){
  auto &b=chips[i];
  float c=cos1(b.angle),s=sin1(b.angle),k=b.size*.5f;
  V x={c*k,s*k,0},y={-s*c*k,c*c*k,s*k},z={s*s*k,-s*c*k,c*k};
  V p={b.x,b.y,b.z},v[8];
  for(int j=0;j<8;j++)v[j]=p+x*(j&1?1:-1)+y*(j&2?1:-1)+z*(j&4?1:-1);
  V color=rgb(b.tone==2?0xffbc43:b.tone==1?0xa17e5f:0x634733);
  auto side=[&](int a,int b,int c,int d,float l){
   U col=pack(color*l);face(v[a],v[b],v[c],col);face(v[a],v[c],v[d],col);
  };
  side(0,1,3,2,.6f);side(4,5,7,6,1.3f);side(1,5,7,3,.85f);
  side(0,4,6,2,1);side(2,3,7,6,.71f);side(0,1,5,4,1.14f);
 }
}
