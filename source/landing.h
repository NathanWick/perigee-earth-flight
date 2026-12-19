// Hinged outriggers. Each jack strokes independently, then each shoe seats
// on the same triangles that are currently in the terrain depth buffer.
namespace landing {
 float contactData[12];
 API(gearData) float* gearData(){return contactData;}
 void draw(V offset,V r,V f,V u,float height,float distance){
  LocalRig local;
  if(shadowPass)modelTile={};
  V tile=V{X,Y,0}-modelTile;
  auto chart=[](V v){return V{v.x/chartEast,v.y,v.z};};
  V base=tile+cameraTail+chart(offset);
  r=chart(r);f=chart(f);u=chart(u);
  const V graphite=rgb(0x293340),steel=rgb(0x8899a2),silver=rgb(0xd8e4e7),paint=rgb(0xe3d8be),amber=rgb(0xff7921);
  for(int k=-1;k<=1;k++){
   float open=sm(k?86:72,k?16:10,height);
   float *rec=contactData+4*(k+1);
   if(!shadowPass)rec[3]=open;
   if(open<.001f||distance>=1600)continue;
   float bay=k?-2.2f:2.65f;
   V pivot=base+r*(1.86f*k)+f*bay-u*.32f;
   V shoe=base+r*(k*(1.86f+.66f*open))+f*(bay-1.14f*(1-open))-u*(.46f+1.35f*open);
   float settle=sm(3.6f,0,height);
   auto seat=[&](V p){
    if(settle>0){
     V w=p+modelTile;
     float z=shadowPass?elevation(w.x,w.y):groundAt(w.x,w.y);
     p.z=mix(p.z,z+height-.006f,settle);
    }
    return p;
   };
   V sole=seat(shoe);
   if(!shadowPass){rec[0]=sole.x+modelTile.x;rec[1]=sole.y+modelTile.y;rec[2]=sole.z;}
   V hub=sole+u*.29f;
   // Sliding piston, locking sleeve and trailing torque link.
   V sleeve=mix(pivot,hub,.54f);
   rod(pivot,sleeve,.235f,.18f,paint,8);
   rod(sleeve,hub,.113f,.113f,silver,8);
   rod(mix(pivot,hub,.44f),mix(pivot,hub,.59f),.20f,.185f,amber,8);
   rod(pivot+f*.94f,hub,.081f,.07f,steel,6);
   rod(hub,sole+u*.16f,.19f,.24f,graphite,8);
   rod(hub,hub+u*.055f,.177f,.11f,amber,8);
   // Chamfered rubber sole and a raised alloy plate. Trace the entire
   // perimeter so even a diagonal through a grid cell cannot lift a toe.
   constexpr float xy[8][2]={{-.28f,-.71f},{.28f,-.71f},{.40f,-.55f},{.40f,.55f},{.28f,.71f},{-.28f,.71f},{-.40f,.55f},{-.40f,-.55f}};
   V last,cap;
   for(int i=0;i<=8;i++){
    V d=r*xy[i&7][0]+f*xy[i&7][1];
    V a=seat(shoe+d),b=mix(sole,a,.87f)+u*.165f;
    if(i){
     surface(last,a,cap,graphite);surface(cap,a,b,graphite);
     surface(cap,b,sole+u*.19f,steel);surface(a,last,sole,graphite);
    }
    last=a;cap=b;
   }
  }
 }
}
