"""Render the real lake shader with Chromium and check both banks at map scale.
Run from the repository root with Python Playwright and Chromium installed.
No server, player profile or saved world is used.
"""
import shutil
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


def serve(route):
    name = urlsplit(route.request.url).path[1:]
    if not name:
        route.fulfill(content_type="text/html", body="<html></html>")
    elif name in {"drainage.bin", "district.png", "watershed.png", "slopes.webp", "earth3d.wasm"}:
        route.fulfill(path=Path("public") / name)
    else:
        route.abort()


with sync_playwright() as app:
    browser = app.chromium.launch(
        executable_path=shutil.which("chromium"),
        args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    )
    page = browser.new_page()
    page.route("**/*", serve)
    page.goto("http://localhost/")
    page.add_script_tag(path="public/chart.js")
    error, rows = page.evaluate("""async () => {
 const m=(await WebAssembly.instantiate(await (await fetch('/earth3d.wasm')).arrayBuffer())).instance.exports
 earthChart.attach(m,await earthChart.load(url=>fetch(url).then(r=>r.arrayBuffer())))
 const canvas=document.createElement('canvas');canvas.width=820;canvas.height=500
 const gl=canvas.getContext('webgl2')
 const program=gl.createProgram()
 function shader(type,code){
  const sh=gl.createShader(type)
  gl.shaderSource(sh,'#version 300 es\\nprecision highp float;precision highp int;\\n'+code)
  gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
 }
 shader(gl.VERTEX_SHADER,'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}')
 shader(gl.FRAGMENT_SHADER,earthChart.waterShader+'\\nout vec4 c;void main(){vec2 pos=vec2(-206461.,318985.)+(gl_FragCoord.xy-vec2(410.,250.))*8.;vec3 v=drainage(pos,8.,false);c=vec4(v.x,clamp(.5-v.y/900.,0.,1.),clamp(v.y/9999.,0.,1.),1.);}')
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc=k=>gl.getUniformLocation(program,k)
 const upload=earthChart.upload(gl,5)
 gl.uniform1i(loc('district'),5)
 upload(loc('riverCentre[0]'),loc('chartHeight'),-206461,318985,2600)
 gl.drawArrays(gl.TRIANGLES,0,3)
 const rgba=new Uint8Array(canvas.width*canvas.height*4)
 gl.readPixels(0,0,820,500,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
 let samples=[]
 for(let j=210;j<=320;j+=2){
 const y=j*820*4, left=rgba.subarray(y,y+820*4).findIndex((v,i)=>i%4===0&&v>127)/4
 const right=rgba.subarray(y,y+820*4).findLastIndex((v,i)=>i%4===0&&v>127)/4
 samples.push([left,right,rgba[y+1201]])
 }
 return [gl.getError(),samples]
}""")
    browser.close()

# One pixel is 8 m. Across this 880 m section both banks run west.
assert error == 0 and len(rows) == 56
assert all(0 < left < 300 < right < 820 for left, right, _ in rows)
for a, b in zip(rows, rows[1:]):
    for edge in (0, 1):
        assert 0 <= a[edge] - b[edge] <= 3, (a, b)
assert rows[0][1] - rows[-1][1] > 24
# The distance field drives the shallow-water tint as well as the outline.
assert len({row[2] for row in rows}) == 1, "Interior colour varies between survey rows"
print("Lake Mead WebGL shoreline and interior tint passed")
