// Lateral dissolution follows fractures on the uphill side of the main
// fault. Stations describe the geology of a whole cross-section. Keep
// only the recent rows, shared by rock, water, the roof and player queries.
struct Row {
 U id;float y,centre,dir,bed,phase,dy,radius,reach,loft,flow,level;
 float trib,braid,spur,lip,pool,waterWidth,channel,shaft;
 bool wet,window,giant,still;
 float datum;
};
Row rows[512];
bool giant(U id,int j){
 // Some massifs never develop a great hall. Others have one or more.
 return rand1(id+1748)>.32f&&rand1(hash(id+U(j)*1597)+446)<.135f;
}
const Row& survey(Site s){
 int j=int(fl(s.y/352));
 U id=hash(s.id+U(j)*1597);
 Row &p=rows[int(fl(s.y*2))&511];
 if(p.id==id&&p.y==s.y&&id)return p;
 p.id=id;p.y=s.y;p.centre=axis(s.y,s);p.dir=(j&2)?1:-1;
 bool first=!j&&s.i==-8&&!s.j;
 auto random=[&](int k){return rand1(id+k);};
 float mid=352*j+(first?157:143+59*random(1));
 p.giant=!first&&giant(s.id,j);p.phase=TAU*random(2);p.dy=s.y-mid;
 float t=p.dy,f=s.y-352*j;
 p.radius=first?36:21+19*random(3);
 p.reach=first?49:31+24*random(4);p.loft=first?25:15+16*random(5);
 p.bed=floor(s.y,s,0);
 p.wet=!s.lava&&(first||random(6)<.69f);
 p.window=!s.lava&&(first||random(7)<.46f);
 p.lip=sm(12,35,f)*sm(338,319,f);
 // Trace a splitting fissure around the main room. Some blind ends
 // swell into smaller chambers. Other galleries rejoin the main fault.
 float wave=p.phase,wander=sin1(.097f*t+wave)*5+sin1(.21f*t+wave*2)*2.4f;
 float rise=sm(15+random(9)*29,mid-352*j-16,f);
 float fall=sm(308+random(10)*23,mid-352*j+39,f);
 p.trib=(p.radius*1.85f+13)*rise*fall+wander*1.17f+4*sin1(.029f*t);
 p.braid=p.trib+sm(-84,-18,t)*sm(123,61,t)*(8+random(8)*15+6*sin1(.11f*t-wave))-4*sin1(.151f*t);
 float round=sm(5,54,t)*sm(136,87,t);
 p.spur=mix(p.trib,8+6*sin1(.057f*t+wave),round);
 p.pool=p.radius*.88f+sin1(.13f*t)*1.35f+2.1f*sin1(.06f*t+wave);
 p.shaft=p.radius*.86f;
 // Headwater rises from a spring above the basin. The river's gradient
 // goes to zero before it reaches the lake. Shape the bed around that
 // common waterline, leaving the two survey paths on dry shelves.
 p.channel=p.pool+(6*sin1(t*.108f+wave)+2.3f*sin1(.225f*t))*sm(-8,-43,t);
 p.waterWidth=(2.55f+.54f*sin1(.132f*t+wave))*sm(-111,-102,t);
 p.flow=mx(0,-t-19);
 // Some feeder beds are abandoned. Keep the surveyed rock (including
 // the dry channel uphill) identical in existing worlds.
 p.still=p.wet&&!first&&random(11)<.33f;
 p.datum=floor(mid,s,0)-1.25f;
 p.level=p.datum+.056f*p.flow*sm(0,21,p.flow);
 return p;
}
struct Gallery {
 float edge,ceiling,bed,water,shore,light,stream,throat;
};
Gallery gallery(const Row &p,float x){
 float t=p.dy,u=(x-p.centre)*p.dir,w=p.phase;
 float stone=noise(u*.091f+w,t*.073f);
 float joint=noise(.3f*u,.23f*t-w);
 float corrugation=2.5f*(stone-.5f)+1.18f*(joint-.5f);
 auto lens=[&](float a,float b,float r,float h){return (1-root(sq(a/r)+sq(b/h)))*mn(r,h);};
 float room=lens(u-p.radius*.68f-3*sin1(.16f*t),t,p.radius,p.reach)+2.45f*corrugation;
 // Overlapping lobes erode a scalloped perimeter; leave occasional piers
 // of harder material standing inside instead of a single oval footprint.
 float recess=lens(u-p.radius*1.42f,t+.39f*p.reach,.5f*p.radius,p.reach*.47f)+corrugation;
 float pool=lens(u-p.pool,t,p.radius*.55f,p.reach*.61f)+corrugation*.86f;
 float river=mn(p.waterWidth-ab(u-p.channel)+.32f*corrugation,mn(t+110,2-t));
 float wet=p.wet?mx(pool,river):-100;
 float feeder=p.wet?mn(mn(t+115,5-t),6.7f-ab(u-p.channel)+.67f*corrugation):-100;
 float fork=mx(2.56f+.53f*sin1(.19f*t+w)-ab(u-p.trib),
   mn(2.22f-ab(u-p.braid),mn(t+88,122-t)));
 if(rand1(p.id+84)<.78f||p.wet)fork=mx(fork,mn(2.21f-ab(u-p.spur),mn(t-3,133-t)));
 fork+=corrugation*.31f;
 float grotto=lens(u-p.trib,t-83,9+3*sin1(w),12)+corrugation;
 // Preserve the older wet basin and its branches. A rarer collapse
 // expands around them, nearly 200 m across, through a connecting arch.
 float great=-1000;
 if(p.giant){
  float a=105+10*rand1(p.id+85),b=119+11*rand1(p.id+87);
  great=lens(u-11+6*sin1(t*.061f+w),t,a,b)+corrugation*2.7f;
  // Leave isolated load-bearing rock away from the normal walking path.
  float stack=lens(u+51+5*sin1(w),t-23,6.1f,10.4f)-corrugation;
  great=mn(great,-stack);
 }
 float hall=mx(room,recess);
 float pier=lens(u-.32f*p.radius,t-9,2.25f,3.8f)-.46f*corrugation;
 if(u>4&&wet< -2.5f){
  hall=mn(hall,-pier);
  float column=lens(u-1.46f*p.radius,t+4,3.75f,6.5f)-.76f*corrugation;
  hall=mn(hall,-column);
 }
 float wide=mx(great,mx(hall,grotto));
 float margin=mn(mx(wide,mx(feeder,fork)),(p.lip-.5f)*20);
 float dome=root(sm(-2,p.radius*.86f,room));
 float drip=1.93f*(stone-.5f)+1.04f*(joint-.5f);
 float roof=mx(mx(3.84f+sm(-.3f,3,fork)*(1.32f+.61f*sin1(.12f*t+w)),
                      4.3f+6.3f*sm(-2,8,grotto)),
               mx(5.8f+14*sm(-3,15,recess),5.2f+p.loft*dome));
 roof=mx(roof,4.5f+3*sm(0,5,feeder));
 if(great>0)roof=mx(roof,5+sm(0,46,great)*(46+16*rand1(p.id+171)));
 roof+=.88f*sin1(.35f*t+.53f*u)*sm(2,11,wide);
 float ground=p.bed+sm(4,14,u)*(.86f*sin1(t*.14f+w)+.46f*sin1(.29f*u-.07f*t)+.41f*(stone-.5f));
 if(p.wet){
  float depth=mx(-1.25f,mn(wet*.44f,.83f+4.5f*sm(.1f,13,pool)));
  ground=mix(ground,p.level-depth,sm(-6,-.68f,wet)*sm(3,9,u));
 }
 float shaft=p.window?root(sq((u-p.shaft)*1.09f)+sq((t-6)*.78f))+.7f*corrugation:1000;
 float light=1/(1+.006f*shaft*shaft);
 return {margin,p.bed+mx(3.7f,roof+drip),ground,p.still?p.datum:p.level,wet,light,p.still?0.f:sm(-10,-33,t),shaft};
}
// Cache the half-metre samples used in repeated visibility gathers.
// Only the unedited geology goes here. Digging remains a separate union.
struct Footprint {U id;float x,y;bool open;};
Footprint footprint[128*128];
bool wing(Site s){
 if(!zone(s)||s.y<15||s.y>=length-15)return false;
 const Row &p=survey(s);
 float u=(s.x-p.centre)*p.dir;
 if(u<(p.giant?-126:-19)||u>=126||p.lip<=.5f)return false;
 int x=int(fl(s.x)),y=int(fl(s.y));
 if(s.x!=x+.5f||s.y!=y+.5f)return gallery(p,s.x).edge>0;
 auto &cell=footprint[(x&127)+128*(y&127)];
 if(cell.id!=s.id||cell.x!=s.x||cell.y!=s.y)
  cell={s.id,s.x,s.y,gallery(p,s.x).edge>0};
 return cell.open;
}
