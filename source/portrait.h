// Reuse the actual hand and body rig with an independent orthographic lens.
// No world buffers, interaction ranges or cached terrain are overwritten.
namespace portrait {
constexpr int w=480,h=600;
U rgba[w*h];float z[w*h],co,si,scale;
// The part of the body in the middle, in metres below the eyes, and how close.
float middle=.77f,near=1;
API(portraitLens) void portraitLens(float below,float zoom){middle=mx(-.3f,mn(1.6f,below));near=mx(.5f,mn(6,zoom));}
V project(V p){
 float depth=p.x*si+p.z*co;
 return {w*.5f+scale*(p.z*si-p.x*co),h*.5f-scale*(p.y+middle-depth*.096f),depth+p.y*.096f};
}
void sample(V a,V b,V c,U x,U y,U t){
 a=project(a);b=project(b);c=project(c);
 float det=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 if(ab(det)<.005f)return;
 int left=mx(0,mn(a.x,mn(b.x,c.x))),right=mn(w-1,mx(a.x,mx(b.x,c.x)));
 int top=mx(0,mn(a.y,mn(b.y,c.y))),bottom=mn(h-1,mx(a.y,mx(b.y,c.y)));
 b=b-a;c=c-a;
 float du=c.y/det,dv=-b.y/det;
 for(int j=top;j<=bottom;j++){
  float u=(left+.5f-a.x)*du-(j+.5f-a.y)*c.x/det,v=(left+.5f-a.x)*dv+(j+.5f-a.y)*b.x/det;
  for(int i=left;i<=right;i++,u+=du,v+=dv)if(u>=0&&v>=0&&u+v<=1){
   int k=j*w+i;float d=a.z+b.z*u+c.z*v;
   if(rgba[k]&&z[k]>d)continue;
   rgba[k]=x|0xff000000;
   if(x!=y||x!=t){
    V base=unpack(x);rgba[k]=pack(base+(unpack(y)-base)*u+(unpack(t)-base)*v);
   }
   z[k]=d;
  }
 }
}
template<class T>struct Restore {
 T &ref;T before;
 Restore(T &r):ref(r){memcpy(&before,&r,sizeof(T));}
 ~Restore(){memcpy(&ref,&before,sizeof(T));}
};
API(gearPortrait) U* portraitImage(float style,int hand,float time,float angle){
 using grove::pilot;
 Restore a(pilot);Restore b(params);Restore c(lamps::source);Restore d(portable::task[0]);
 Restore e(eye),f(right),g(up),i(front),j(sun),k(cameraTail),l(modelTail),m(origin),n(axisX),o(axisY),p(axisZ);
 Restore q(T),r(aspect),s(viewScale),t(chartEast),u(fade),v(detail);
 Restore w(completeRig);Restore x(grove::equipment::kit);
 // A negative hand is a plain picture without armor.
 const bool plain=hand<0;
 if(hand<0){hand=0;memset(grove::equipment::kit,0,sizeof grove::equipment::kit);}
 memset(rgba,0,sizeof rgba);memset(pilot,0,sizeof pilot);memset(params,0,sizeof params);
 portable::task[0]=0;cameraTail=modelTail={};
 // The rig is built around the chart's own middle. An eye anywhere else puts
 // that distance into every corner, and far from the village they round apart.
 eye={X,Y,0};right={1,0,0};up={0,0,1};front={0,1,0};
 T=time;co=cos1(angle);si=sin1(angle);
 chartEast=1;aspect=.96f;viewScale=.6175f;
 sun=norm(V{.31f*co+.83f*si,.83f*co-.31f*si,.69f});
 pilot[0]=pilot[4]=pilot[23]=params[128]=1;
 pilot[21]=.1f*sin1(T*1.32f);pilot[40]=style;
 pilot[27]=-.157f;pilot[30]=.157f;
 pilot[28]=.05f;pilot[31]=-.05f;
 pilot[29]=pilot[32]=-1.61f;
 params[248]=hand;params[182]=hand==1;params[180]=hand==4;
 params[181]=params[249]=1;
 scale=(hand==5?175:hand==2?222:247)*near;
 completeRig=active=true;
 grove::handGeometry();
 // Tall hair and hats step back until they fit under the top edge.
 auto cropped=[]{for(int i=0;i<portrait::w;i++)if(rgba[i])return true;return false;};
 for(int i=0;plain&&i<4&&cropped();i++){
  scale*=.9f;memset(rgba,0,sizeof rgba);
  grove::handGeometry();
 }
 active=false;
 return rgba;
}
}
