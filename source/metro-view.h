// The city for browsers without WebGL. metro.js draws it everywhere else.
// Windows become open bands around the player and dark bands farther out.
namespace motor {void show(V centre,float hz,int pattern,float heading,V paint,float distance);}
namespace metro {
void block(const Item &q,V col,float z0,float z1){
 // The eye sees at most three sides of an upright box.
 const V c{q.x,q.y,(z0+z1)*.5f};const float hx=q.hx,hy=q.hy,hz=(z1-z0)*.5f;
 if(hz<=0)return;
 auto face=[&](V n,V a,V b){
  V p=c+n;
  if(dot(eye-p,n)<0)return;
  surface(p-a-b,p+a-b,p+a+b,col);surface(p+a+b,p-a+b,p-a-b,col);
 };
 for(int s=-1;s<=1;s+=2){
  face({s*hx,0,0},{0,hy,0},{0,0,hz});face({0,s*hy,0},{0,0,hz},{hx,0,0});face({0,0,s*hz},{hx,0,0},{0,hy,0});
 }
}
void facade(const Item &q,bool open,V col,float d){
 const float bottom=q.z-q.hz,top=q.z+q.hz,rise=q.data[1],entry=q.data[2];
 if(d>260&&!open){block(q,col*.86f,bottom,top);return;}
 const V dark=mix(rgb(0x2b3742),col,.18f);
 // Ivy, storey by storey.
 const float vines=(wear()[2]-18)*(.05f+.16f*rand1(U(q.data[0])));
 const V bare=col;
 float z=entry?ground+plinth:bottom;
 if(entry&&z>bottom)block(q,col*.7f,bottom,z);
 for(int i=0;i<64&&z<top-.3f;i++){
  float next=mn(top,z+(i||!entry?rise:entry)),sill=i||!entry?z+.85f:z,head=mx(sill,next-.8f);
  if(count>CAP-9000)return;
  col=mix(bare,rgb(0x46602f),.7f*sat((vines-z+ground)/6));
  if(sill>z)block(q,col,z,sill);
  if(!open)block(q,dark,sill,head);
  else for(int s=-1;s<=1;s+=2)for(int t=-1;t<=1;t+=2){
   Item pier=q;pier.x+=s*(q.hx-.25f);pier.y+=t*(q.hy-.25f);pier.hx=pier.hy=.25f;block(pier,col,sill,head);
  }
  block(q,col,head,next);
  z=next;
 }
}
void draw(const Item &q,float limit){
 if(q.flags&Hidden||q.material==Slide)return;
 const V c{q.x,q.y,q.z};const float r=root(q.hx*q.hx+q.hy*q.hy+q.hz*q.hz),d=root(dot(eye-c,eye-c));
 if(d-r>mn(limit,60+r*140)||!visible(c,r))return;
 space(c,0,1,d);
 V col=rgb(q.tint);
 if(q.flags&Weathered)col=mix(col,rgb(U(q.data[3])),q.data[1]);
 if(q.shape==Auto){motor::show(c,q.hz,q.pattern,q.data[0],col,d);return;}
 if(q.shape==Oval){oval(c,{q.hx,q.hy,q.hz},col,d<30?7:5);return;}
 if(q.shape==Pillar){rod({q.x,q.y,q.z-q.hz},{q.x,q.y,q.z+q.hz},q.hx,q.hx,col,d<25?8:5,true);return;}
 block(q,col,q.z-q.hz,q.z+q.hz);
}
V walled(U tint){
 const float *a=wear();const V c=rgb(tint);
 return a[2]>0?mix(mix(c,rgb(U(a[3])),a[0]*.6f),rgb(0x5f7a3a),a[1]*.2f):c;
}
void draw(){
 if(!ready||gpu||shadowPass||!inside(X,Y,1500)||h>900)return;
 for(int k=0;k<mn(48,traffic[0])&&count<CAP-60000;k++){
  const float *q=traffic+1+7*k;const V c{q[0],q[1],q[2]};const float d=root(dot(eye-c,eye-c));
  if(visible(c,3)){space(c,0,1,d);motor::show(c,q[4],int(q[5]),q[3],rgb(U(q[6])),d);}
 }
 const float saved=fade;
 const int i=int(fl((X-west)/pitchX)),j=int(fl((Y-south)/pitchY));
 const float feet=eye.z-1.6f;
 int near[4],n=0;
 if(inside(X,Y,20)&&feet<ground+400)for(int b=j-1;b<=j+1;b++)for(int a=i-1;a<=i+1;a++){
  if(a<0||b<0||a>=columns||b>=rows)continue;
  for(int k=firstLot[a+b*columns];k<firstLot[a+b*columns+1]&&n<4;k++){
   auto &q=lots[k];
   if(mx(ab(X-q.x)-q.reach(),ab(Y-q.y)-q.depth())<5&&!q.gone())near[n++]=k;
  }
 }
 for(int k=0;k<n&&count<CAP-60000;k++){
  const int l=levelAt(lots[near[k]],feet+.4f);
  for(int f=mx(0.f,l-1.f);f<=l+1&&f<=lots[near[k]].levels;f++){auto &p=plan(near[k],f);for(int t=0;t<p.count&&count<CAP-40000;t++)draw(p.items[t],55);}
 }
 bool gone=false;int id=-1,ruins=0;float sink=0;
 for(int k=0;k<shellCount&&count<CAP-30000;k++){
  auto &q=shells[k];
  if(q.material==Facade){id=int(q.data[0]);gone=lots[id].gone();sink=-1;
   if(gone&&!lots[id].moved){
    for(int f=0;f<falls;f++)if(falling[f].lot==id)sink=falling[f].sink;
    auto &b=lots[id];const float d=root(sq(X-b.x)+sq(Y-b.y));
    if(d<320&&ruins<40){ruins++;auto &p=plan(id,Ruin);for(int t=0;t<p.count&&count<CAP-40000;t++)if(d<90||t%2==0||p.items[t].hz>.6f)draw(p.items[t],320);}
   }
  }
  if(gone){
   if(sink>=0){Item part=q;part.z-=sink;const float low=mx(ground,part.z-part.hz),high=part.z+part.hz;if(high>low)block(part,rgb(q.tint)*.8f,low,high);}
   continue;
  }
  const V c{q.x,q.y,q.z};const float r=root(q.hx*q.hx+q.hy*q.hy+q.hz*q.hz),d=root(dot(eye-c,eye-c));
  if(d-r>1400||!visible(c,r))continue;
  bool open=false;for(int t=0;t<n;t++)open|=near[t]==id;
  space(c,0,1,d);
  if(q.material==Facade)facade(q,open,walled(q.tint),d);
  else if(q.hz>.7f||d<200)block(q,walled(q.tint),q.z-q.hz,q.z+q.hz);
 }
 if(feet<ground+90)for(int b=j-1;b<=j+1;b++)for(int a=i-1;a<=i+1;a++)
  if(a>=0&&b>=0&&a<columns&&b<rows){auto &q=scene(a,b);for(int t=0;t<q.count&&count<CAP-20000;t++)draw(q.items[t],110);}
 fade=saved;
}
// What was carried off, each in its own place. The walls count their storeys
// from the street, so the street goes along for a moment.
void drawLoads(){
 if(!loadCount||gpu||shadowPass||planet::id)return;
 const float saved=fade,street=ground;
 for(int k=0;k<loadCount;k++){
  auto &o=loads[k];const bool tower=o.lot>=0,down=tower&&lots[o.lot].lost();
  auto shifted=[&](Item q){q.x+=o.shift.x;q.y+=o.shift.y;q.z+=o.shift.z;return q;};
  if(!down)for(int i=0;i<o.count&&count<CAP-20000;i++)draw(shifted(o.items[i]),tower?600:110);
  if(!tower)continue;
  auto &b=lots[o.lot];float sink=-1;
  if(down){
   for(int f=0;f<falls;f++)if(falling[f].lot==o.lot)sink=falling[f].sink;
   auto &p=plan(o.lot,Ruin);
   for(int t=0;t<p.count&&count<CAP-40000;t++)draw(shifted(p.items[t]),320);
   if(sink<0)continue;
  }
  const float u=X-o.shift.x,v=Y-o.shift.y;
  const bool open=!down&&!o.flying&&mx(ab(u-b.x)-b.reach(),ab(v-b.y)-b.depth())<5;
  if(open){
   const int l=levelAt(b,eye.z-1.2f-o.shift.z);
   for(int f=mx(0.f,l-1.f);f<=l+1&&f<=b.levels;f++){auto &p=plan(o.lot,f);for(int t=0;t<p.count&&count<CAP-40000;t++)draw(shifted(p.items[t]),55);}
  }
  bool mine=false;
  for(int i=0;i<shellCount&&count<CAP-30000;i++){
   if(shells[i].material==Facade){if(mine&&int(shells[i].data[0])!=o.lot)break;mine=int(shells[i].data[0])==o.lot;}
   if(!mine)continue;
   Item q=shifted(shells[i]);
   if(down){q.z-=sink;const float low=mx(street+o.shift.z,q.z-q.hz),high=q.z+q.hz;if(high>low)block(q,rgb(q.tint)*.8f,low,high);continue;}
   const V c{q.x,q.y,q.z};const float r=root(q.hx*q.hx+q.hy*q.hy+q.hz*q.hz),d=root(dot(eye-c,eye-c));
   if(d-r>1400||!visible(c,r))continue;
   space(c,0,1,d);
   ground=street+o.shift.z;
   if(q.material==Facade)facade(q,open,walled(q.tint),d);
   else block(q,walled(q.tint),q.z-q.hz,q.z+q.hz);
   ground=street;
  }
 }
 fade=saved;
}
}
