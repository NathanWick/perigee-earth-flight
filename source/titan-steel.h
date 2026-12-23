// Steel plate for Beacon. Parts use the same moving frame as its spine.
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
