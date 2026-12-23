// Animal-local coordinates run from the tail to the nose. Join elliptical
// cross sections with continuous skin so markings travel with a bent spine.
namespace anatomy {
const V ink=rgb(0x111623),ivory=rgb(0xfff4d9);
struct Skin {
 // Each ring keeps its own surface normals. The next ring closes the band
 // with the slope between them, so a flank is round in both directions.
 V ring[17]={},out[17]={},center;int n;float width=0,height=0;bool started=false;
 Skin(bool close):n(close?12:crowdLOD>1?5:8){}
 template<class Paint> void section(V at,float w,float h,Paint paint){
  V step=at-center;float span=mx(.0001f,root(dot(step,step)*(1/mx(1e-9f,dot(axisX,axisX)))));
  V along=norm(axisX)*(dot(step,axisX)<0?-1.f:1.f);
  // Paint is sampled once per face. Only the light varies across it.
  V last={},lastOut={};
  for(int i=0;i<=n;++i){
   float a=TAU*(i%n)/n,c=cos1(a),s=sin1(a);
   V q=at+axisY*(w*c)+axisZ*(h*s);
   float slope=started?((width-w)*c*c+(height-h)*s*s)/span:0;
   V face=norm(axisY*(c*h)+axisZ*(s*w)+axisX*(1e-6f)),v=norm(face+along*slope);
   if(!started&&w<.001f)v=face;
   if(i&&started){
    V color=paint(sin1(TAU*i/n-PI/n),i*2>n);
    auto lit=[&](V p,V normal){return bead(p,sheen(normal,color));};
    Corner x=lit(ring[i-1],norm(out[i-1]+lastOut)),y=lit(ring[i],norm(out[i]+v));
    Corner z=lit(last,lastOut),t=lit(q,v);
    soft(x,y,z);soft(z,y,t);
   }
   if(i){ring[i-1]=last;out[i-1]=lastOut;}
   last=q;lastOut=v;
  }
  ring[n]=last;out[n]=lastOut;center=at;width=w;height=h;started=true;
 }
};
// Lit from above on either side. Avoid a dark mirrored wing.
void vane(V a,V b,V c,V color){
 if(cross(b-a,c-a).z<0)surface(b,a,c,color);else surface(a,b,c,color);
}
void feather(V a,V b,V halfWidth,V color){
 V p=mix(a,b,.38f),mid=p+axisZ*.012f;
 vane(a,p+halfWidth,mid,color);vane(mid,p+halfWidth,b,color);
 vane(a,mid,p-halfWidth,color*.84f);vane(mid,b,p-halfWidth,color*.84f);
}
// Idle cues follow time and identity, never travel phase. A stopped
// companion can still breathe and flick an ear, and a running herd won't
// all blink on the same step. No state, timers or random-stream advances.
float lid(float offset){
 if(foldBody)return .08f;
 float u=T*(.229f+.037f*offset)+offset;
 u-=fl(u);
 // A 90 ms close and a slightly slower reopen with zero velocity at both ends.
 return 1-.94f*sm(.94f,.963f,u)*sm(.999f,.968f,u);
}
struct Expression {
 float seed,breath,blink;
 Expression(U id,int type){
  seed=rand1(encounter::identity(id)^U(type)*0x92f03e5bu);
  breath=sin1(T*(2.09f+seed*.62f)+TAU*seed);
  blink=lid(seed);
 }
 float twitch(int j)const{
  float t=T*(1.61f+seed*.37f)+TAU*seed+j*1.32f;
  return sm(.81f,1,sin1(t))*(.52f+.48f*sin1(t*.39f));
 }
};
void eye(V p,int j,float r,V iris,bool close,float open=1,float pupil=.69f,float side=.72f){
 float h=r*open;
 V out=axisX*(1-side)+axisY*(side*j);
 if(!close){oval(p,{r,r,h},ink,5);return;}
 // The highlight recedes into the iris with the upper lid instead of
 // popping off at half height. Keep a dark rim even on pale irises.
 oval(p,{r,r,h},iris,7);
 V q=p+out*(.817f*r);
 oval(q,{pupil*r,pupil*r,.835f*h},ink,6);
 float shine=.29f*r;
 oval(q+out*(pupil*r*.94f)+axisZ*(h*.39f),{shine,shine,shine*open},rgb(0xffffff),5);
}
}

namespace anatomy {
// Separate hind and fore wings rotate about the thorax. The leading-edge
// stripe, veins, ocelli and scallops stay on the membrane at every angle.
void butterfly(int t,float k,float flap,bool close,V c,V border){
 bool monarch=t==23,luna=t==83,swallow=t==84,blue=t==82;
 float angle=.39f+flap*.84f;
 float feeler=.052f*sin1(T*3.6f+t);
 V thorax=origin;
 rod(pos(-.44f,0,0),pos(.243f,0,0),k*.026f,k*.068f,ink,6);
 oval(pos(.14f,0,0),{.156f,.098f,.102f},luna?ivory:ink,7);
 for(int j=-1;j<=1;j+=2){
  // Bending increases toward the wing tips. Keep all ocelli and
  // veins on the same membrane through the entire wing cycle.
  V along=axisY*(j*cos1(angle))+axisZ*sin1(angle);
  auto at=[&](float x,float w){return thorax+axisX*x+along*w+axisZ*(.043f*x-.116f*flap*w*w);};
  V tip=pos(.477f,j*(.19f+feeler),.217f+.044f*flap);
  if(close)eye(pos(.208f,.078f*j,.029f),j,.057f,blue?rgb(0x456ba3):border,true);
  rod(pos(.195f,.035f*j,.051f),tip,.011f*k,.006f*k,border);
  if(close)oval(tip,{.034f,.016f,.016f},luna?ivory:ink,5);
  for(int fore=0;fore<2;fore++){
   float x=fore?.18f:-.262f,w=fore?.688f:.49f;
   V root=at(fore?.146f:-.046f,.028f),e=at(x,w);
   auto rim=[&](float a){
    float sweep=cos1(a),rise=sin1(a);
    return at(x+(fore?.33f:.286f)*sweep+(fore?.161f:-.094f)*rise,w+(fore?.445f:.36f)*rise);
   };
   V p=rim(0);
   int n=close?16:8;
   for(int i=1;i<=n;i++){
    V q=rim(i*TAU/n);
    V u=mix(e,p,.81f),v=mix(e,q,.81f);
    vane(e,u,v,i%2?c:c*(blue?.78f:.924f));vane(u,p,q,border);vane(v,u,q,border);
    if(close&&(monarch||swallow||blue)){
     vane(u,mix(u,v,.12f),mix(e,root,.16f),border);
     if(i<=n/2)oval(mix(u,p,.5f),{.021f,.019f,.02f},ivory,4);
    }
    p=q;
   }
   vane(root,at(x-.23f,w),e,c);vane(root,e,at(x+.227f,w),c);
   if(luna||swallow||t==11){
    oval(e,{.081f,.079f,.062f},border,6);
    oval(e+axisZ*.034f,{.049f,.043f,.042f},luna?rgb(0xb88137):rgb(0x337fea),6);
   }
   if(!fore&&(swallow||luna)){
    V end=at(luna?-1.24f:-.811f,luna?.616f:.827f);
    feather(e,end,along*(luna?.103f:.058f),luna?c:ink);
    if(swallow)oval(at(-.456f,.651f),{.045f,.044f,.041f},rgb(0xff6012),5);
   }
  }
 }
}
}
