await ev('()=>{prepareFlight();board(s);s.landed=false;firstPerson=false;s.aimed=true;s.v=520;s.burn=1;s.pitch=0}')
await t.wait_for_function('!!gpuRender||ready',timeout=80000)
print(await ev('[!!gpuRender,ready]'))
for i in range(125):
 await shot(f'const t={i}/124,tt=t*t*(3-2*t);setGeo(s,HOME_LAT+.17*tt,HOME_LON-.19*tt,.1-.6*tt,60000*Math.pow(266,t));s.orbitPitch=.04+1.49*tt;s.pitch=0;s.bank=.14*Math.sin(2*Math.PI*t);',f'orbit{i:03d}',True)
 if i%20==0: print(i,round(time.monotonic()-start,2))
