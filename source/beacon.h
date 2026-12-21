// Beacon, a walking signal tower. All parts use the same moving frame
// as the climbable service spine. +X faces forward, +Z is vertical.
void casing(V p,float x,float y,float h,float taper,V c){
 // Chamfered steel extrusion with top and bottom caps.
 constexpr float a[]={1,.72f,-.72f,-1,-1,-.72f,.72f,1,1};
 constexpr float b[]={.72f,1,1,.72f,-.72f,-1,-1,-.72f,.72f};
 V bot=p-axisZ*h,top=p+axisZ*h,r=axisX*x+axisY*(.72f*y);
 for(int i=1;i<=8;i++){
  V v=axisX*(a[i]*x)+axisY*(b[i]*y);
  surface(bot+r,bot+v,top+v*taper,c);surface(bot+r,top+v*taper,top+r*taper,c);
  surface(top,top+r*taper,top+v*taper,c);surface(bot,bot+v,bot+r,c);
  r=v;
 }
}
void beacon(float *q,int id,float wind,float t,float bob,float lean,float hit,float death){
 const V steel=mix(rgb(0x70818a),rgb(0xffb764),hit*.65f),edge=rgb(0xd0e0df),hinge=rgb(0x192f43);
 const V ochre=rgb(0xb96132),signal=rgb(0xffbb49),lit=rgb(0x69ffff)*(.91f+.09f*sin1(t*4));
 auto lamp=[](V p,float w,float h,V c){int a=count;casing(p,5,w,h,1,c);shine(a);};
 auto pin=[&](V p,float r,int side){
  V tip=p+axisY*(side*r);
  beam(p,tip,r,r,hinge,10);beam(tip,tip+axisY*(8*side),r*.73f,r*.73f,edge,9);
  stone(tip+axisY*(side*9),r*.48f,8,r*.48f,ochre);
 };
 V hip=pos(0,0,418+bob*.3f),chest=pos(lean,0,644+bob);
 casing(hip,91,149,56,.94f,steel);
 for(int j=0;j<4;j++)casing(mix(hip,chest,.19f+j*.155f),83,94,20,1,j%2?steel:hinge);
 casing(chest,123,154,105,1.26f,steel);
 casing(chest+axisZ*103,151,211,21,.9f,hinge);
 // V-shaped breastplate framing the luminous turbine.
 for(int side=-1;side<=1;side+=2){
  V a=chest+axisX*157+axisY*(side*158)+axisZ*75;
  V b=chest+axisX*134+axisY*(side*24)-axisZ*44;
  beam(a,b,29,19,edge);beam(a-axisZ*40,b-axisZ*27,13,9,ochre);
 }
 V engine=chest+axisX*146;
 beam(engine,engine+axisX*23,70,68,hinge,12);
 beam(engine+axisX*23,engine+axisX*31,56,52,signal,12);
 jewel(engine+axisX*31,{15,41,42},lit,10);
 Region faceRegion(id,1);
 V head=pos(79+lean,0,864+bob);
 beam(chest+axisZ*87,head,68,53,hinge,10);
 { Nod tilt(id,t);
 casing(head,86,105,77,.85f,hinge);
 casing(head+axisZ*55,104,121,35,.72f,steel);
 casing(head+axisX*52-axisZ*35,48,88,22,.8f,steel);
 // The signal tower blinks through two windows in its brass visor.
 casing(head+axisX*89,9,93,25,1,hinge);
 float lid=sm(.997f,.979f,cos1(t*1.18f+id));
 for(int s=-1;s<=1;s+=2){
  V optic=head+axisX*100+axisY*(42*s+9*sin1(.91f*t));
  lamp(optic,20,3+14*lid,lit);
  if(lid>.1f)jewel(optic+axisX*6+axisZ*(7*lid),{4,7,5*lid},rgb(0xffffee));
 }
 lamp(head+axisX*100-axisZ*37,31,4,signal);
 }
 for(int s=-1;s<=1;s+=2){
  V ear=head+axisY*(s*102);
  casing(ear,47,17,44,1,ochre);
  V tip=ear-axisX*93+axisY*(s*57)+axisZ*(s>0?158:114);
  beam(ear,tip,13,5,edge);jewel(tip,{7,7,12},signal);
  float *f=feet[id]+(s<0?0:2);float stride=f[0]/113,foot=q[s<0?14:15];
  {Region leg(id,s<0?4:5);
  V knee=pos(65+inspect[id]*60+stride*54,s*133,237+foot*.46f),ankle=pos(f[0],f[1],65+foot);
  V upper=hip+axisY*(104*s);
  beam(upper,knee,65,55,hinge,8);beam(mix(upper,knee,.15f),mix(upper,knee,.71f),73,64,steel,8);
  beam(ankle,knee,71,57,steel,8);
  beam(ankle-axisX*68,knee-axisX*60,17,17,hinge);
  beam(ankle-axisX*68,mix(ankle,knee,.65f)-axisX*64,11,11,edge);
  pin(knee,66,s);casing(knee+axisX*45,36,59,46,.86f,ochre);
  {
  Sole pad(id,s,foot);pad.contact(true,hinge);
  casing(ankle+axisX*30-axisZ*32,134,83,33,.74f,hinge);
  casing(ankle+axisX*65-axisZ*14,100,79,27,.72f,steel);
  for(int j=-1;j<=1;j++)casing(ankle+axisX*151+axisY*(j*44)-axisZ*33,34,19,23,.62f,edge);
  }
  if(!farRig){
   V shin=mix(ankle,knee,.43f);
   casing(shin+axisX*54,27,49,64,.7f,steel);
   for(int j=-2;j<=2;j++)casing(shin+axisX*79+axisZ*(j*13),5,36,3,1,hinge);
   for(int j=-1;j<=1;j+=2)beam(ankle+axisY*(j*63),knee+axisY*(j*60),9,7,edge,7);
  }
  }
  Region armRegion(id,s>0?2:3);
  float up=s==1?sm(0,1.45f,wind)*(1-sm(1.6f,2.65f,wind)):0;
  float pitch=sm(.99f,1.6f,wind),swing=17*sin1(t+s*1.23f)-stride*93;
  V shoulder=chest+axisY*(s*232)+axisZ*35;
  V elbow=mix(pos(-35+swing,s*289,507+bob),pos(-118+pitch*205,s*313,805),up);
  V fist=mix(pos(54+swing*1.4f,s*313,303+bob+18*sin1(t)),pos(-110+pitch*313,s*248,955),up);
  if(s<0&&openPalm(id,shoulder,elbow,fist,steel,ochre))continue;
  beam(shoulder,elbow,51,41,hinge,9);
  beam(shoulder+axisX*43,elbow+axisX*38,17,12,edge);
  casing(shoulder,103,91,70,.85f,ochre);
  casing(shoulder+axisZ*68,86,78,13,.83f,edge);
  lamp(shoulder+axisX*100,39,6,signal);
  pin(elbow,55,s);
  beam(elbow,fist,53,51,hinge,9);
  beam(mix(elbow,fist,.23f),mix(elbow,fist,.76f),73,64,steel,8);
  beam(mix(elbow,fist,.68f),mix(elbow,fist,.78f),68,66,ochre,8);
  casing(fist,55,54,43,.87f,hinge);
  for(int j=-1;j<=1;j++){
   V a=fist+axisX*(j*32)-axisZ*29,b=a-axisZ*53-axisY*(s*9);
   beam(a,b,17,16,edge);beam(b,b-axisY*(s*(24+9*sin1(t*1.4f)))-axisZ*19,16,13,steel);
  }
  if(up>0&&wind<1.6f)stone(fist+axisZ*62,52,49,55,slate,8);
 }
 crown(head+axisZ*153,id,death<0);
}
