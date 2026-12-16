// A deliberately limited A/B. Use the exact same captured triangle list
// repeated in an 8 x 8 arrangement. Excludes animation and per-tile relighting.
async function compareCopies(m){
 const c=new Float32Array(m.memory.buffer,m.config(),256)
 const pets=new Float32Array(m.memory.buffer,m.petBuffer(),16)
 c.set([0,-3618,1.72,0,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
 c[21]=m.elevation(0,-3618);c[130]=1
 pets.set([531,0,0,0,-3600,0,1,0,1,0xffcc11,-1,0,0,0,0,0])
 m.render(960,540,1,0)
 const view=document.createElement('canvas')
 view.width=512;view.height=288
 const gl=view.getContext('webgl2',{antialias:false})
 if(!gl)return 'WebGL 2 unavailable'
 const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 const pr=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,`layout(location=0) in vec2 xy;layout(location=1) in vec2 offset;void main(){gl_Position=vec4(xy+offset,0.,1.);}`],
  [gl.FRAGMENT_SHADER,`out vec4 col;void main(){col=vec4(.1,.7,.8,1.);}`]]){
  const sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+src)
  gl.compileShader(sh);gl.attachShader(pr,sh)
 }
 gl.linkProgram(pr);gl.useProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error('Instance test shader error')
 const lines=[]
 for(const [name,first,end] of [['Terrain',m.first(),Math.min(m.last(),m.first()+1536)],['Deer',m.stillEnd(),m.herdEnd()]]){
  const n=end-first
  if(n<=0)throw Error('No visible '+name+' sample')
  const raw=new Float32Array(m.memory.buffer,m.geometry()+first*16,n*4)
  const points=new Float32Array(n*2),offset=new Float32Array(64*2),batch=new Float32Array(n*128)
  for(let j=0;j<2;j++){
   let low=Infinity,high=-Infinity
   for(let i=0;i<n;i++){const a=raw[i*4+j]/raw[i*4+2];low=Math.min(low,a);high=Math.max(high,a)}
   for(let i=0;i<n;i++)points[i*2+j]=.21*((raw[i*4+j]/raw[i*4+2]-low)/(high-low||1)-.5)
  }
  for(let i=0;i<64;i++){
   offset[2*i]=(i%8-3.5)/4;offset[2*i+1]=((i>>3)-3.5)/4
   for(let j=0;j<n*2;j++)batch[i*2*n+j]=points[j]+offset[2*i+(j&1)]
  }
  const snapshots=[],results=[]
  for(const instanced of [false,true]){
   const vao=gl.createVertexArray();gl.bindVertexArray(vao)
   const attrs=instanced?[points,offset]:[batch]
   for(let j=0;j<attrs.length;j++){
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,attrs[j],gl.STATIC_DRAW)
    gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,2,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(j,j)
   }
   const draw=()=>instanced?gl.drawArraysInstanced(gl.TRIANGLES,0,n,64):gl.drawArrays(gl.TRIANGLES,0,n*64)
   const gpu=[],elapsed=[]
   for(let i=-3;i<12;i++){
    gl.clear(gl.COLOR_BUFFER_BIT)
    let query
    if(timer){query=gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,query)}
    let time=performance.now();draw()
    if(timer)gl.endQuery(timer.TIME_ELAPSED_EXT)
    const probe=new Uint8Array(4)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,probe)
    if(i>=0)elapsed.push(performance.now()-time)
    await nextFrame()
    if(timer){
     if(i>=0&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)&&!gl.getParameter(timer.GPU_DISJOINT_EXT))gpu.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6)
     gl.deleteQuery(query)
    }
   }
   const pic=new Uint8Array(512*288*4)
   gl.readPixels(0,0,512,288,gl.RGBA,gl.UNSIGNED_BYTE,pic);snapshots.push(pic)
   if(gl.getError()!==gl.NO_ERROR||!pic.some((v,i)=>i%4===0&&v))throw Error('Geometry check failed')
   const med=a=>a.length?a.sort((a,b)=>a-b)[a.length>>1].toFixed(2):'n/a'
   results.push((instanced?'Instanced':'Batched')+'   '+attrs.reduce((n,a)=>n+a.byteLength,0)+' B   GPU '+med(gpu)+' ms   draw + read '+med(elapsed)+' ms')
  }
  const different=snapshots[0].reduce((n,a,i)=>n+(i%4===0&&a!==snapshots[1][i]),0)
  lines.push(name+' • 64 copies × '+n/3+' triangles • '+different+' pixels differ\n'+results.join('\n'))
 }
 gl.getExtension('WEBGL_lose_context')?.loseContext()
 return lines.join('\n')
}
