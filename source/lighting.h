// Positions and directions are in camera-relative east, north, up metres.
// The GPU consumes these very same five vectors. Cached scenery keeps its
// unlit colour, so moving a light never requires a terrain mesh rebuild.
namespace lamps {
float source[20];
API(lightData) float* lightData(){return source;}
V point(int i){return {source[i],source[i+1],source[i+2]};}
bool ship(){return source[3]>0||source[7]>0;}
bool active(){return ship()||(params[170]&&(params[174]<1||params[180]||params[192]||params[179]>.01f));}
API(parkedHeight) float parkedHeight(float x,float y,float yaw){return landing::parkedZ(x,y,yaw);}
// The sweep follows the leading edges of the two foils in ship.py.
// Small, depth-tested lamp lenses. The nose lights rotate with the ship,
// including bank and pitch. Their emissive surfaces use the flame tag.
void lenses(){
 if(!ship()||count>vertexLimit-1100)return;
 V base=point(0);
 if(dot(base,base)>sq(180))return;
 V y=point(8),z=point(16),x=cross(y,z);
 auto disk=[&](V p,V r,V t){
  U edge=0x40ffd784,core=0x40fffdf4;
  V last=p+r;
  for(int j=1;j<=8;j++){
   float a=TAU*j/8;
   V q=p+r*cos1(a)+t*sin1(a);
   tri(projectRay(p),projectRay(last),projectRay(q),core,edge,edge);
   last=q;
  }
 };
 for(int side=-1;side<=1;side+=2){
  if(source[3]){
   // Recessed rail, luminous underside and narrow outward bevel. Keep
   // each diode on the wing even when looking up between the struts.
   V start=base+x*(side*3.02f)+y*.71f-z*.233f;
   V line=x*(side*3.68f)-y*3.35f,across=x*(side*.6732f)+y*.7395f;
   auto strip=[](V a,V b,V w,U top,U bottom){
    V v0=projectRay(a),v1=projectRay(b),v2=projectRay(b+w),v3=projectRay(a+w);
    tri(v0,v1,v2,top,top,bottom);tri(v0,v2,v3,top,bottom,bottom);
   };
   strip(start-across*.084f,start+line-across*.084f,across*.168f,0x40271e13,0x40433524);
   for(int j=0;j<15;j++){
    V a=start+line*((j+.065f)/15)-z*.021f,b=a+line*(.87f/15);
    strip(a-across*.046f,b-across*.046f,across*.092f,0x40ffe7a0,0x40fffcf1);
    strip(a+across*.046f,b+across*.046f,across*.025f+z*.029f,0x40fffce1,0x40ffe26f);
    strip(a-across*.046f,b-across*.046f,z*.029f-across*.025f,0x40fffce1,0x40ffdb62);
   }
  }
  if(source[7])disk(base+x*(side*.49f)+y*3.44f-z*.22f,x*.19f,z*.11f);
 }
}
// Match the falloff and soft edge in the fragment shader. The inner beam
// and wide, weaker spill share a single squared distance and no acos.
float shipLight(V ray){
 V q=ray-point(0);
 float glow=0;
 if(source[3]){
  V axis=point(16);
  float down=-dot(q,axis)-.254f;
  if(down>.12f&&down<22){
   // Evaluate the nearer strip as a line emitter in the hull frame.
   // The underside cutoff keeps the fuselage out of the landing light.
   float x=ab(dot(q,cross(point(8),axis)))-3.02f,y=dot(q,point(8))-.71f;
   float t=sat((x*3.68f-y*3.35f)/24.7649f);
   float rho=sq(x-t*3.68f)+sq(y+t*3.35f);
   float radius=.32f+down*.84f;
   float fall=sq(sat(1-rho/sq(radius)));
   glow=source[3]*fall*sm(.12f,.75f,down)*sm(22,13,down)/(1+.063f*sq(down));
  }
 }
 if(source[7]){
  V path=q-point(8)*3.5f;
  float along=dot(path,point(4));
  if(along>0){
   float d2=dot(path,path);
   float edge=mx(0,d2-along*along)/(3+source[11]*along*along);
   float lobe=sm(1.25f,.19f,edge)+.19f*sm(4,0,edge);
   glow+=source[7]*lobe*sm(0,1.5f,along)*sq(sat(1-d2/64000000))/(1+d2*.00000032f);
  }
 }
 return glow;
}
float fire(float r){
 return sq(sat(1-r/196))/(1+r/48)+.55f*sat(1-r/196)/(1+.65f*r);
}
float shoulder(float value){
 float v=mx(0,value-194);
 return mn(194,value)+61*v/(61+v);
}
void apply(V tint,bool earth,bool cavern=false){
 bool local=earth&&(params[180]||params[192]);
 int n=earth?int(mn(4,params[192])):0;
 const float edge=chartEdge(),invEast=1/chartEast;
 // Avoid reconstructing distant world rays for the near scene.
 const float horizon=horizonRange();
 const float start=.34f*mn(horizon,mn(1,chartEast)/edge)/root(1+aspect*aspect+viewScale*viewScale);
 V hearth[4];
 for(int i=0;i<n;i++){
  float *l=params+193+i*4;
  hearth[i]=(V{l[0],l[1],l[2]+.67f}-eye)-cameraTail;
 }
 V hand=source[15]?point(12):front*.66f-right*.3f;
 for(int j=0;j<H;j++){
  V row=front+up*((H*.5f-j-.5f)/fov);
  for(int i=0;i<W;i++){
   int k=j*W+i;
   if(!(image[k]>>24)){image[k]|=0xff000000;continue;}
   if(depth[k]<.00004f)continue;
   V c=unpack(image[k]);
   float strength=0,spot=0;
   if(local||ship()){
    V ray=(row+right*((i+.5f-W*.5f)/fov))*(1/depth[k]);
    if(ship())spot=shipLight(ray);
    if(local){
     if(params[180]){V a=ray-hand;strength=params[180]*fire(dot(a,a));}
     for(int t=0;t<n;t++){
      V a=ray-hearth[t];
      strength+=ab(params[196+4*t])*fire(dot(a,a));
     }
    }
   }
   V result=c*tint;
   if(spot>0||strength>0){
    float heat=mn(2.6f,strength)*(cavern?1.35f:1-.72f*tint.x);
    result=result+(c+V{17,17,17})*(V{.84f,.50f,.21f}*heat+V{.77f,.92f,1}*spot);
    result={shoulder(result.x),shoulder(result.y),shoulder(result.z)};
   }
   // Apply the final atmospheric veil *after* the night multiplier.
   // Otherwise distant terrain receives a second dusk tint while the
   // backdrop behind it keeps the true horizon colour.
   if(earth&&!mapLens&&depth[k]*start<1){
    V p=(row+right*((i+.5f-W*.5f)/fov))*(1/depth[k]);
    float r=mx((sq(p.x)+sq(p.y))/sq(horizon),(sq(p.x*invEast)+sq(p.y))*sq(edge));
    result=mix(result,haze,sm(.12f+.24f*flightClarity(),1,r));
   }
   image[k]=pack(result);
  }
 }
}
}
