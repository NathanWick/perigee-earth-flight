// How finely a place is drawn right now, read back from what the last frame
// used. For the event cards, so that they show the real values and need no
// second table of distances.
namespace grain {
// [0] metres between two corners of the ground there, 0 where no ground is drawn.
// [1] metres between two corners of its water, finer beside the player.
// [2] seconds between two looks at the level of that water, 0 for every frame.
API(groundGrain) float *groundGrain(double x,double y){
 static float out[3];
 out[0]=out[1]=out[2]=0;
 for(int l=firstRing;l<11;l++){
  const V c=corner[l];
  if(!(c.z>0))continue;
  const float u=float(x-terrainOrigin.x)-c.x,v=float(y-terrainOrigin.y)-c.y;
  if(u<0||v<0||u>=2*N*c.z||v>=2*N*c.z)continue;
  out[0]=out[1]=c.z;
  if(waterPass::live)out[2]=waterPass::interval(waterPass::bandOf(l));
  break;
 }
 // The patch of waves around the player.
 const float d=mx(ab(float(x-X)),ab(float(y-Y)));
 if(out[0]&&T>=tide::drawn&&T-tide::drawn<.5f&&d<tide::shown){
  const float cell=tide::metres?d<tide::inner?1:d<tide::middle?2:4:d<tide::inner?2:4;
  if(cell<=out[1]){out[1]=cell;out[2]=0;}
 }
 return out;
}
}
