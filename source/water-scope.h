// A phone requests one sample of the next hydraulic tick. Keep totals,
// never a list of transfers. Idle probes neither scan nor wake any water.
namespace scope {
constexpr float radius=3218.688f;
int cx,cy,x,y;
bool below,armed,recording,ready;
U version;
double sample[22],report[22];
bool nearby(int i,int j){return sq(float(i-cx))+sq(float(j-cy))<=sq(radius);}
bool target(int i,int j){return ab(i-x)<=5&&ab(j-y)<=5&&sq(i-x)+sq(j-y)<=25;}
void begin(){
 if(!armed)return;
 armed=false;recording=true;ready=true;
 memset(sample,0,sizeof sample);
}
// Store crossing volumes by compass side (E W N S) and layer (up/down).
// Interior faces are work, but never net additions to the 5 m cylinder.
void face(int i,int j,int dir,float q,bool cave=false){
 if(nearby(i,j))sample[3]+=q*30;
 if(cave!=below)return;
 bool from=target(i,j),to=target(i+dx[dir],j+dy[dir]);
 if(from!=to)sample[from?14+dir:8+(dir^1)]+=q*30;
}
void shaft(int i,int j,float q){
 if(nearby(i,j))sample[q>0?5:6]+=ab(q)*30;
 bool incoming=(q>0)!=below;
 if(target(i,j))sample[(incoming?8:14)+(below?4:5)]+=ab(q)*30;
}
}
