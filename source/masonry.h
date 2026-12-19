// Boundary faces only. Fill the outer walls of cuts up to the original
// smooth land so the sides of a pit meet the slope along its rim.
V material(int m,int x,int y,int z){
 constexpr U colors[]={0,0x86af47,0x94a2af,0xc68b51,0xc95638,0x39c2c4,0x97603c,0x655c59,0,0xffebca,0x35455a,0xffcf68,0x38824c,0x36779a,0x49d6de};
 return rgb(colors[matOf(m)])*(.89f+.17f*rand1(seed(x,y)+U(z)*73));
}
void panel(V a,V b,V c,V d,V n,V color,float dist,int m=0){
 if(shadowPass?dot(sun,n)<=0:dot(eye-a,n)<=-guard)return;
 bool cut=m>=64;
 m=matOf(m);
 float k=sat(dot(n,sun)*.83f+.17f);
 V tint=light(color,.23f+.77f*k);
 // Heated roof gardens keep their pool, sand and turf clear of snow.
 bool garden=a.z==15&&sanctuary::open()&&a.x>=215&&a.x<=345&&a.y>=-75&&a.y<=75&&
  (int(a.x)-215)%20<=10&&(int(a.y)+75)%20<=10;
 if(!garden&&n.z>0&&a.z>0&&m!=11&&winterCover(a.x,a.y)>0&&elevation(a.x+.5f,a.y+.5f)<=a.z+.02f)tint=mix(tint,rgb(0xeaf4ff),winterCover(a.x,a.y));
 if(m==11)tint=rgb(0xffde81);
 if(m==13)tint=color*(.69f+.095f*(int(a.z+1)%4));
 V base=mix(tint,haze,fog(dist));
 if(shadowPass){castFace(a,b,c);castFace(c,d,a);return;}
 auto quad=[m](V a,V b,V c,V d,V col){
  U u=pack(col);if(m==11)u&=0x7fffffff;face(a,b,c,u);face(c,d,a,u);
 };
 if(m==13&&n.z==0){
  U lo=pack(base*.78f),hi=pack(base*1.4f);
  tri(toCam(a),toCam(b),toCam(c),lo,lo,hi);
  tri(toCam(c),toCam(d),toCam(a),hi,hi,lo);
 }else quad(a,b,c,d,base);
 if(dist>(quick?15:44)||cut)return;
 // Millimetre inlays need the precision of the eye frame, even on the
 // far side of the planet. Keep the base quad's exact projected edge.
 LocalRig local;
 a=a-modelTile;b=b-modelTile;c=c-modelTile;d=d-modelTile;
 if(m==12&&n.z>=0&&dist<33){
  // Low-poly leafy sprigs and clusters of blooms on the faces of topiary.
  V u=b-a,v=d-a;
  U h=seed(fl(a.x)+47*int(a.z),fl(a.y));
  for(int j=0;j<(quick?5:14);j++){
   V p=a+u*(.1f+.8f*rand1(h+j))+v*(.1f+.8f*rand1(h+17+j))+n*.005f;
   float f=.10f*sm(33,22,dist);
   V w=(u*(j%2?1:-1)+v*.6f)*f,q=(v-u*(j%2?.6f:-.6f))*f;
   V tip=p+n*(f*.82f);
   face(p-w,p+q,tip,pack(base*1.28f));face(p-w,tip,p-q,pack(base*.79f));
   if(j%4==0){
    V petal=rgb(j==0?0xffecd5:j==4?0xff9f62:0xff5474);
    V l=tip+n*.007f;
    quad(l-w*.83f,l+q*.83f,l+w*.83f,l-q*.83f,petal);
    face(l-w*.48f,l+q*.43f,l+n*f*.53f,pack(rgb(0xffe28b)));
   }
  }
  return;
 }
 if(m==14&&n.z>0){
  V q=a+V{.11f,.18f,.004f},e={.5f,.06f,0},w={.12f,.04f,0};
  quad(q,q+e,q+e+w,q+w,base*1.22f);return;
 }
 if(m==11){
  V u=b-a,v=d-a,p=a+n*.004f;
  quad(p+u*.14f+v*.14f,p+u*.86f+v*.14f,p+u*.86f+v*.86f,p+u*.14f+v*.86f,rgb(0xfff8cd));
 }
 if(dist>(quick?9:compact?24:32)&&m!=13&&m!=11)return;
 // Recessed joints and a narrow sunlit lip.
 auto strip=[&](V a,V b,V v,float shade){
  V offset=n*.0025f;
  quad(a+offset,b+offset,b+offset+v,a+offset+v,(m==13?rgb(0x233348):m==11?rgb(0x996038):base)*shade);
 };
 strip(a,b,(d-a)*.032f,.64f);strip(b,c,(a-b)*.026f,.69f);
 strip(d,c,(a-d)*.022f,1.16f);strip(a,d,(b-a)*.021f,1.1f);
}
// A chase camera can be on the far side of a wall from its pilot.
// Cut away only the foreground cells covering the ship's projected
// silhouette. Keep them in the shadow pass, collision map and crew world.
bool obscuresShip(V center){
 if(shadowPass||params[16]!=2)return false;
 V v=toCam(center);
 if(v.z< -1||v.z>=params[102]-.8f)return false;
 float k=mx(0,v.z)/mx(1,params[102]);
 float dx=(v.x-k*params[100])/(1.3f+8.7f*k);
 float dy=(v.y-k*params[101])/(1.3f+4.2f*k);
 return dx*dx+dy*dy<1;
}
// One sloped plane, a base and the exposed sides. Where the sloped
// edge pinches out, emit a triangle. The missing volume never writes depth.
void cutPiece(V p,int code,V col,float d){
 V lo[4],hi[4];
 constexpr int dx[]={0,1,1,0},dy[]={0,0,1,1};
 for(int i=0;i<4;i++){
  float u=dx[i],v=dy[i];
  lo[i]=p+V{u,v,bottomAt(code,u,v)};hi[i]=p+V{u,v,topAt(code,u,v)};
 }
 V up=norm(cross(hi[1]-hi[0],hi[3]-hi[0])),down=norm(cross(lo[3]-lo[0],lo[1]-lo[0]));
 panel(hi[0],hi[1],hi[2],hi[3],up,col,d,code);
 panel(lo[0],lo[3],lo[2],lo[1],down,col,d,code);
 for(int i=0;i<4;i++){
  int j=(i+1)%4;
  if(lo[i].z==hi[i].z&&lo[j].z==hi[j].z)continue;
  V dir={float(dy[j]-dy[i]),float(dx[i]-dx[j]),0};
  // The edge heights vary linearly. If both ends are covered, the
  // whole shared face is hidden, including consecutive roof sections.
  auto other=lookup(int(p.x+dir.x),int(p.y+dir.y));
  int m=other?other->get(int(p.z)):0;
  if(m){
   auto covers=[&](int t){
    float u=dx[t]-dir.x,v=dy[t]-dir.y;
    return p.z+bottomAt(m,u,v)<=lo[t].z&&p.z+topAt(m,u,v)>=hi[t].z;
   };
   if(covers(i)&&covers(j))continue;
  }
  panel(lo[i],lo[j],hi[j],hi[i],dir,col,d,code);
 }
}
void masonry(){
 if(!shadowPass){memset(cuts,0,sizeof cuts);strata::mesh();}
 if(!used)return;
 joinery::draw();
 int ox=int(fl(X)),oy=int(fl(Y));
 // Do not traverse the zoo's voxel interiors when only the skyline
 // is visible. The same bounds select the distant pavilion meshes.
 int group=0;
 for(int t=0;t<used;t++){
  if(sanctuary::open()&&t==sanctuary::first[group]){
   while(group<sanctuary::houses){
    int k=group++;
    float x=sanctuary::cx(k)+.5f,y=sanctuary::cy(k)+.5f;
    if(sq(x-X)+sq(y-Y)+sq(Z-14)<sq(shadowPass?78:62))break;
    t=sanctuary::first[group];
   }
   if(t==sanctuary::first[sanctuary::houses]&&sq(X-280)+sq(Y+84)>sq(155))t=sanctuary::last;
   if(t>=used)break;
  }
  auto &c=columns[t];int i=c.x,j=c.y;
  int a=i-ox+256,b=j-oy+256;
  // Keep large player-built silhouettes on the skyline beyond the
  // high-resolution excavation mask.
  if(U(a)>=512||U(b)>=512){
   if(!shadowPass&&c.top>c.base&&!joinery::built(&c,c.top-1)){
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
   int m=c.get(z);if(!m||joinery::built(&c,z))continue;
   if(d<125&&obscuresShip({x+.5f,y+.5f,z+.5f}))continue;
   V p={x,y,float(z)},q=p+U0;
   V col=material(m,i,j,z);
   if(m>=64){cutPiece(p,m,col,d);continue;}
   if(!c.get(z+1)||formOf(c.get(z+1))>=8)panel(q,q+E,q+E+N,q+N,U0,col,d,m);
   if(!c.get(z-1)||(c.get(z-1)>=64&&formOf(c.get(z-1))<8))panel(p,p+N,p+N+E,p+E,U0*(-1),col,d,m);
  }
  for(int k=0;k<4;k++){
   int dx=k==0?1:k==1?-1:0,dy=k==2?1:k==3?-1:0;
   V dir={float(dx),float(dy),0},across=dx?N:E;
   V edge={x+(dx==1),y+(dy==1),0};
   auto adj=lookup(i+dx,j+dy);
   int level=adj?adj->top:natural(i+dx,j+dy);
   bool cave=!adj&&c.lo<c.base&&(strata::cut(i+dx,j+dy)||hollows::tube(i+dx+.5f,j+dy+.5f));
   int start=mn(c.lo,adj?adj->lo:level)-1;
   for(int z=start;z<mx(c.top,level);z++){
    int m=c.get(z),other=adj?adj->get(z):z<level&&(!cave||strata::solid(i+dx,j+dy,z+.5f))?6:0;
    if(m>=64||joinery::built(&c,z))continue;
    if(adj?(!m||(other&&other<64)):(bool(m)==bool(other)))continue;
    if(d<125&&obscuresShip({x+.5f,y+.5f,z+.5f}))continue;
    V p=edge+V{0,0,float(z)};
    V tint=material(m?m:other,i,j,z);
    panel(p,p+across,p+across+U0,p+U0,m?dir:dir*(-1),tint,d,m?m:other);
    if(!shadowPass&&dot(eye-p,dir)>-guard&&d<rangeScale*(quick?12:compact?22:28)&&m>0&&m<6){
     LocalRig rig;
     auto trim=[&](float u,float v,float w,float h,V color){
      V q=(p-modelTile)+dir*.005f+across*u+U0*v;
      U ink=pack(light(color,.23f+.77f*sat(dot(dir,sun)*.83f+.17f)));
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
    // Match both half-metre edges of the terrain lattice at the rim.
    for(int half=0;half<2;half++){
    p=edge+V{0,0,float(level)}+across*(.5f*half);q=p+across*.5f;
    V u=p,v=q;u.z=groundAt(u.x,u.y);v.z=groundAt(v.x,v.y);
    if(ab(u.z-p.z)+ab(v.z-p.z)>.001f){
     U col=pack(mix(rgb(0x825634),haze,far));
     face(p,q,v,col);face(p,v,u,col);
    }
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
