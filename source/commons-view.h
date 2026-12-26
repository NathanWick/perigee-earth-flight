// 0 structure, 1 rails, 2 furniture, 3 foliage, 4 facade trim, 5 skyline.
// Static geometry shares the village batch. No work per distant resident.
namespace boulders {void filling(V middle,V size,V col,U id,int level);}
namespace adrift {void draw(bool flying);}
namespace commons {
// From high above, walls and roofs are all in view at about the same
// distance. Keep the ones that make up a building together to the top.
float rise(){return mix(1,mx(1,1.12f*detailTop/780),sm(250,900,h));}
float viewRange(const framewood::Timber &q){
 float range=memberRange(q);
 // Software drawing has a far smaller triangle budget to share.
 if(!gpu||range<340||range==353)return range;
 float top=mx(range,1.3f*detailTop);
 return range>2000?(h<250?range:top):mn(range*rise(),top);
}
// Plants and what stands indoors keep their colour. The rest weathers.
float damp;
// Lamps are lit at dusk, and most windows with them. Some people go to bed.
bool evening(){return grove::daylight<.34f;}
bool lit(const framewood::Timber &q){return evening()&&!shadowPass&&(q.style==Glow||(q.style==Glass&&rand1(U(q.center.x*7)*31+U(q.center.y*7)*17+U(q.center.z*3))<.78f));}
V aged(const framewood::Timber &q,int i){
 V c=rgb(q.tint);
 if(!ages::shown()||q.style>=Glass||q.style==Foliage||q.style==Furniture||q.style==Inside||q.style==Hidden)return c;
 return ages::worn(c,ages::Painted,ages::since(0),damp,rand1(i*9871+1331));
}
void drawMember(const framewood::Timber &q,int id){
  if(q.lost()||q.style==Hidden)return;
  float r=radius(q);
  float d2=dot(eye-q.center,eye-q.center);
  float limit=shadowPass?casters::active?105:57:viewRange(q);
  if(d2>sq(limit+r)||(!shadowPass&&!visible(q.center,r)))return;
  float d=root(d2);
  space(q.center,0,1,d);
  V col=aged(q,id);
  const bool lamp=lit(q);const int first=count;
  if(lamp)col=mix(col,rgb(0xffc561),.72f);
  if(q.style==Dome||q.style==Cone){
   const int sides=d<60?24:d<260?16:10,rings=q.style==Cone?1:d<60?7:d<260?5:3;
   V last[25];
   for(int j=0;j<=rings;j++){
    float g=float(j)/rings,e=g*PI*.5f;
    float r=q.style==Cone?mix(q.w,q.t,g):q.w*cos1(e),z=q.a.z+q.length*(q.style==Cone?g:sin1(e));
    V row[25];
    for(int i=0;i<=sides;i++){float a=TAU*i/sides;row[i]={q.a.x+r*cos1(a),q.a.y+r*sin1(a),z};}
    if(j)for(int i=0;i<sides;i++){
     surface(last[i],last[i+1],row[i+1],col);
     if(r>.001f)surface(row[i+1],row[i],last[i],col);
    }
    for(int i=0;i<=sides;i++)last[i]=row[i];
   }
   if(q.style==Cone&&q.t>.02f){V top={q.a.x,q.a.y,q.b.z};for(int i=0;i<sides;i++)surface(top,last[i],last[i+1],col);}
  }else if(q.style==Foliage||q.style==Glow){
   // public/plants.js grows leaves and petals on the smaller ones close by.
   const float left=!shadowPass&&greens::live&&gpu&&h<90&&greens::cushion(q)?sm(58,84,d):1;
   // Grey ones are stones. They get the breaks and grain of every other rock.
   const float bright=mx(col.x,mx(col.y,col.z)),dull=mn(col.x,mn(col.y,col.z));
   if(q.style==Foliage&&gpu&&!shadowPass&&d<90&&bright-dull<.14f*bright)boulders::filling(q.center,{q.w,q.t,q.length*.5f},col,hash(U(id)*2654435761u),d<16?3:d<40?2:1);
   else if(left>0)oval(q.center,V{q.w,q.t,q.length*.5f}*left,col,d<40?7:5);
  }else if(!q.t){
   // Close the circular dials and the ends of the rail posts.
   int sides=q.w>1?24:d<33?7:4;
   rod(q.a,q.b,q.w,q.w,col,sides,true);
   if(q.w>1||d<38){
    float sign=dot(shadowPass?sun:eye-q.center,q.axis)>0?1:-1;
    V p=sign>0?q.b:q.a;
    // Use the rod's rim basis, including on odd-sided vertical posts.
    V u=norm(cross(q.axis,ab(q.axis.z)>.92f?V{0,1,0}:V{0,0,1}));
    V v=cross(q.axis,u);
    V previous=p+u*q.w;
    for(int j=1;j<=sides;j++){
     float angle=TAU*j/sides;
     V end=p+(u*cos1(angle)+v*(sign*sin1(angle)))*q.w;
     surface(p,previous,end,col);previous=end;
    }
   }
  }else{
   V u=q.side*q.w,v=q.normal*q.t,l=q.axis*(.5f*q.length);
   auto faceAt=[&](V n,V a,V b){
    V p=q.center+n;
    if(!shadowPass&&dot(eye-p,n)<-guard*root(dot(n,n)))return;
    surface(p-a-b,p+a-b,p+a+b,col);surface(p+a+b,p-a+b,p-a-b,col);
   };
   for(int s=-1;s<=1;s+=2){
    faceAt(u*s,v,l*s);faceAt(v*s,l,u*s);faceAt(l*s,u,v*s);
   }
  }
  // Alpha 64 is the renderer's emissive channel.
  if(lamp)for(int i=first;i<count;i++)verts[i].c=(verts[i].c&0xffffff)|0x40000000;
}
void moving(){
 if(!ready||!nMovable||distance2(X,Y,1)>225)return;
 float saved=fade;
 for(int i=0;i<nMovable;i++){
  auto &q=parts[movable[i]];
  if(dot(q.center-eye,q.center-eye)<sq(45))drawMember(q,movable[i]);
 }
 fade=saved;
}
void ruins(){
 const float seen=fade;
 for(int k=0;k<heaps::piles;k++)for(int i=heaps::heap[k].first;i<heaps::heap[k].last;i++){
  auto &q=heaps::scraps[i];
  if(impactArea(q.center.x,q.center.y))continue;
  const float d2=dot(eye-q.center,eye-q.center);
  if(d2>sq(shadowPass?60:420)||(!shadowPass&&!visible(q.center,radius(q))))continue;
  space(q.center,0,1,root(d2));
  // Where a fire went over the ground, what it left is charred.
  const float coal=regions::cover(q.center.x,q.center.y)==2?.16f:1;
  const V c=(q.bark?grove::heartwood(q.bark):rgb(q.tint))*coal*(.7f+.24f*rand1(U(i)*9871));
  if(!q.t){rod(q.a,q.b,q.w,q.w,c,d2<1600?8:5,true);continue;}
  const V u=q.side*q.w,v=q.normal*q.t,l=q.axis*(.5f*q.length);
  auto face=[&](V n,V a,V b){const V p=q.center+n;surface(p-a-b,p+a-b,p+a+b,c);surface(p+a+b,p-a+b,p-a-b,c);};
  for(int s=-1;s<=1;s+=2){face(u*s,v,l*s);face(v*s,l,u*s);face(l*s,u,v*s);}
 }
 fade=seen;
}
void draw(){
 if(heaps::count)ruins();
 adrift::draw(false);
 const float top=gpu?detailTop:2000;
 if(!ready||h>1.1f*top)return;
 bool inRange=false;
 for(int i=0;i<nSites;i++)if(distance2(X,Y,i)<mx(2350,gpu?1.3f*top:0)){inRange=true;break;}
 if(!inRange)return;
 damp=ages::shown()?1-dryland(X,Y):0;
 float saved=fade;
 // Reserve silhouettes before decorative parts. A shadow caster can
 // lie behind the eye while its shadow lands in the visible foreground.
 for(int pass=0;pass<2;pass++){
  int k=0;
  for(int i=0;i<size&&(shadowPass||count<CAP-125000);i++){
   if(i%batch==0){
    const auto &b=bounds[i/batch];
    V to=eye-b.center;
    if(dot(to,to)>sq(b.radius+(shadowPass?casters::active?105:57:!gpu||b.distance<340||h<250?b.distance:mx(b.distance,1.3f*detailTop)))||(!shadowPass&&!visible(b.center,b.radius))){
     i+=batch-1;continue;
    }
   }
   while(k<buildings&&i>=blocks[k].end)k++;
   auto &q=parts[i];
   bool shell=q.style==Skyline||q.style==Dome||q.style==Cone||q.style==Proxy||q.style==Wall||q.style==Structure||(q.style==Rail&&memberRange(q)>353);
   if(q.style==Moving||q.style==Leaf||shell!=(pass==0))continue;
   if(k<buildings&&i>=blocks[k].begin){
    // Re-evaluate on entry even when the first batch was culled.
    V delta=blocks[k].center-eye;
    // The inset mass fills distant windows while their actual sills,
    // lintels and wall colours survive to the wall's own range.
    if(q.style==Proxy&&dot(delta,delta)<sq(114))continue;
   }
   drawMember(q,i);
  }
 }
 fade=saved;
}
}
