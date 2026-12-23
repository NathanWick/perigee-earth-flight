namespace seismic {
float energy,age;
API(quake) void set(float amplitude,float time){energy=amplitude;age=time;}
void render(){
 if(energy<.01f||h>90||count>vertexLimit-9000)return;
 // World-anchored ruptures, exposed earth and stones. These are transient
 // surface effects, never destructive edits to a player's build.
 int cx=int(fl(X/8)),cy=int(fl(Y/8));
 for(int y=cy-2;y<=cy+2;y++)for(int x=cx-2;x<=cx+2;x++){
  U key=seed(x,y);
  const double east=8.*x+2+4*rand1(key),north=8.*y+2+4*rand1(key+4);
  V p={float(east),float(north),0};
  float d=root(sq(p.x-X)+sq(p.y-Y));
  if(d>21||!visible({p.x,p.y,terrainZ(p.x,p.y)},7))continue;
  space(p,0,1,d);
  Placed site;
  p=site.at(east,north,0);
  float force=energy*sm(21,14,d);
  float yaw=rand1(key+3)*TAU;
  V dir={cos1(yaw),sin1(yaw),0},side={-dir.y,dir.x,0};
  V a=p,b=p;
  for(int j=0;j<9;j++){
   V v=p+dir*(.72f*j-2.88f)+side*(.97f*rand1(key+30+j)-.5f);
   const double u=v.x+double(modelTile.x),w0=v.y+double(modelTile.y);
   v.z=seatHeight(u,w0)+.038f;
   float w=(.025f+.22f*rand1(key+15+j))*force*sm(0,2,j)*sm(8,6,j);
   V end=v+side*w;
   if(j>0&&!modified(fl(u),fl(w0))){
    V earth=rgb(0x35231b);
    surface(a,b,v,earth);surface(v,b,end,earth);
    V lip=end+side*(.51f*w)+V{0,0,.75f*w};
    surface(b,end,lip,rgb(0xc1905c));
    float t=age*1.71f+rand1(key+140+j);
    t-=fl(t);
    float size=(.041f+.093f*rand1(key+110+j))*force;
    V rock=v+side*(t*w*1.8f)+V{0,0,4*t*(1-t)*force*(.2f+.86f*rand1(key+80+j))};
    if(size>.012f)rod(rock,rock+V{size*.23f,0,size*1.17f},size,.38f*size,rgb(j%2?0x80573d:0x90724e),4);
   }
   a=v;b=end;
  }
 }
}
}
