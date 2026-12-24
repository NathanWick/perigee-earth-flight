// node source/test-texture-pack-play.mjs http://127.0.0.1:3000
// Packs real pictures in Chromium in both formats and compares the colours.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
let chromium;try{({chromium}=await import('playwright'))}catch{({chromium}=createRequire('/opt/node-tools/')('playwright'))}
const site=process.argv[2]||'http://127.0.0.1:3000',code=readFileSync(new URL('../public/texture-pack.js',import.meta.url),'utf8')
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
for(const mode of ['on','astc']){
 const page=await browser.newPage();await page.goto(site+'/homepage')
 await page.evaluate(v=>localStorage.setItem('perigee.texturePack',v),mode);await page.addScriptTag({content:code})
 const out=await page.evaluate(async()=>{
  const gl=document.createElement('canvas').getContext('webgl2'),pack=texturePack(gl),F=gl.TEXTURE_2D,A=gl.TEXTURE_2D_ARRAY
  const until=f=>new Promise((yes,no)=>{const t0=performance.now(),look=()=>f()?yes():performance.now()-t0>40000?no(Error('Too slow')):setTimeout(look,30);look()})
  await until(()=>pack.ready)
  const score=(a,b)=>{let e=0;for(let i=0;i<a.length;i++)e+=(a[i]-b[i])**2;return 10*Math.log10(65025/Math.max(1e-3,e/a.length))}
  const rows=[]
  for(const [name,opaque] of [['earth-color',true],['basin',true],['vapor',true],['pines',false]]){
   const bmp=await createImageBitmap(await (await fetch('/'+name+'.webp')).blob(),512,200,512,384,{colorSpaceConversion:'none',premultiplyAlpha:'none'})
   const t=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(F,t);gl.texImage2D(F,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp);gl.generateMipmap(F)
   gl.texParameteri(F,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   const plain=[0,2].map(l=>pack.read(F,t,0,l,512>>l,384>>l));let packed=null
   gl.activeTexture(gl.TEXTURE0);pack.swap(F,t,512,384,{unit:3,opaque,done(x){packed=x}});await until(()=>packed)
   gl.activeTexture(gl.TEXTURE3)
   rows.push({name,db:[0,2].map((l,i)=>score(plain[i],pack.read(F,packed,0,l,512>>l,384>>l))),bound:gl.getParameter(gl.TEXTURE_BINDING_2D)===packed,wrap:gl.getTexParameter(F,gl.TEXTURE_WRAP_T)===gl.CLAMP_TO_EDGE,gone:!gl.isTexture(t)})
  }
  return {format:pack.stats.format,rows,waiting:pack.stats.waiting,error:gl.getError()}
 })
 assert.equal(out.format,mode==='astc'?'ASTC':'BC7');assert.equal(out.error,0);assert.equal(out.waiting,0)
 for(const r of out.rows){console.log(out.format,r.name,r.db.map(v=>v.toFixed(1)+' dB').join(', '));assert(r.bound&&r.wrap&&r.gone,r.name);assert(r.db[0]>(r.name==='earth-color'?38:30),r.name+' lost too much')}
 await page.close()
}
await browser.close()
console.log('Packed pictures keep their colours, settings and place')
