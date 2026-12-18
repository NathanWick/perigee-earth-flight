// Sparse, deterministic tube systems under dry land. Every branch shares
// a height datum with the trunk, with wide chambers where they reunite.
namespace hollows {
constexpr float length=4224;
struct Site{float x,y;U id;bool lava;};
Site site(float x,float y){
 int i=fl(x/32768+.5f),j=fl(y/32768+.5f);
 U id=seed(i,j);
 // Preserve the old settlement and regional relief.
 if(!i&&!j||district::weight(i*32768,j*32768)>.01f)return {1e6f,1e6f,id,false};
 return {x-i*32768,y-j*32768,id,bool((U(i)+j)&1)};
}
float spine(float y,U id){
 return 30*sin1(y*.010f)+6*sin1(y*.034f)+18*sin1(y*.006f)*(2*rand1(id)-1);
}
float offset(float y,U id){
 float wave=sin1(PI*y/704);
 return (48+14*rand1(id+61))*wave*ab(wave);
}
float floor(float y){
 return -38+7*sin1(.006f*y)+1.6f*sin1(.051f*y);
}
float width(float y,U id){return 5.6f+1.18f*sin1(y*.078f)+3.7f*sm(9,0,ab(offset(y,id)));}
float gap(Site s){
 float d=s.x-spine(s.y,s.id);
 return mn(ab(d),ab(d-offset(s.y,s.id)))-width(s.y,s.id);
}
bool zone(Site s){return ab(s.x)<156&&s.y>=-118&&s.y<=length+118;}
float roof(Site s){return floor(s.y)+3.5f+sm(0,-5,gap(s))*(3+1.3f*sin1(.096f*s.y));}
bool inside(Site s){return zone(s)&&s.y>=0&&s.y<=length&&gap(s)<0;}
API(tube) int tube(float x,float y){
 Site s=site(x,y);return inside(s)&&land(x,y)>.92f?(s.lava?2:1):0;
}
API(tubePath) float path(float x,float y,int lane){
 Site s=site(x,y);return x-s.x+spine(s.y,s.id)+(lane?offset(s.y,s.id):0);
}
API(tubeZone) int near(float x,float y){return zone(site(x,y));}
float carve(float x,float y,float z){
 Site s=site(x,y);if(!zone(s))return z;
 float t=mn(s.y,length-s.y);
 if(t>=0)return mx(z,floor(s.y)+12*sm(12,0,gap(s)));
 // A ramp reaches the open end of the tube below the intact ridge.
 float w=sm(19,-.2f,gap(s))*sm(-118,-25,t);
 return mix(z,floor(s.y),w);
}
bool open(float x,float y,float z){
 Site s=site(x,y);return inside(s)&&z>=floor(s.y)&&z<roof(s)&&land(x,y)>.92f;
}
}
