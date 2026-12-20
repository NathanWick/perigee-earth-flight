// Optional offline conversion of the LROC reflectance and LOLA elevation
// rasters (NASA/GSFC/Arizona State University, https://svs.gsfc.nasa.gov/4720/).
// Run with both GeoTIFFs in the supplied directory. No network at runtime.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const directory=process.argv[2],cache=mkdtempSync(join(tmpdir(),'lroc-'))
const w=8192,h=w/2
function field(file,type){
 const path=join(cache,type+'.bin')
 execFileSync('gdal_translate',['-q','-of','ENVI','-b','1','-ot',type,'-outsize',String(w),String(h),'-r','cubic',join(directory,file),path])
 return readFileSync(path)
}
try{
 const reflectance=field('lroc_color_poles_16k.tif','Byte')
 const data=field('ldem_16.tif','Float32')
 const z=new Float32Array(data.buffer,data.byteOffset,w*h)
 const out=Buffer.alloc(w*h)
 // Accentuate short-range relief only. Global illumination and phase
 // still come from the game sun. LOLA heights are in kilometres.
 for(let j=0;j<h;j++){
  const polar=Math.max(.22,Math.sin(Math.PI*(j+.5)/h))
  for(let x=0;x<w;x++){
   const i=j*w+x,a=i+(!x?w-1:-1),b=i+(x===w-1?1-w:1),c=j?i-w:i,d=j===h-1?i:i+w
   const slope=(z[b]-z[a])/polar+.58*(z[d]-z[c])
   const edge=reflectance[i]-.25*(reflectance[a]+reflectance[b]+reflectance[c]+reflectance[d])
   out[i]=Math.max(0,Math.min(255,146+1.08*(reflectance[i]-150)+.42*edge+45*Math.tanh(1.22*slope)))
  }
 }
 const raster=join(cache,'albedo.pgm')
 writeFileSync(raster,Buffer.concat([Buffer.from('P5\n'+w+' '+h+'\n255\n'),out]))
 for(const width of [8192,4096]){
  execFileSync('convert',[raster,'-resize',String(width),'-quality','89','public/'+(width===4096?'compact/':'')+'moon.webp'])
 }
}finally{rmSync(cache,{recursive:true,force:true})}
