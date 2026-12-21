"""Integration test against the local production worker. Needs Python Playwright
and Chromium. Each player has an isolated browser profile and a fresh world.
Pause animation ticks so differences in water depth cannot hide behind timing.
"""
import asyncio
import shutil
from playwright.async_api import async_playwright

ROOT = "http://127.0.0.1:3000/"


async def main():
    errors = []
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=shutil.which("chromium"), args=["--disable-webgl"])

        async def game(url):
            page = await browser.new_page(viewport={"width": 950, "height": 686})
            page.on("pageerror", lambda e: errors.append(e.message))
            await page.goto(url, wait_until="domcontentloaded", timeout=60000)
            await page.wait_for_function('typeof started!=="undefined" && started', timeout=120000)
            await page.evaluate("""() => {
                tick=()=>{}
                window.m0=alpine.hydro()
                openPanel('');paused=false
            }""")
            return page

        host = await game(ROOT)
        await host.evaluate("()=>{togglePanel('party');$('host').click()}")
        await host.wait_for_function("joined")
        invite = await host.locator("#invite").input_value()
        assert invite.startswith(ROOT + "#crew=")
        guest = await game(invite)
        for page in (host, guest):
            await page.wait_for_function("joined && peers.size===1")
            await page.evaluate("""() => {
                openPanel('');paused=false
                const x=-10.64,y=5.8
                setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
                s.feet=m0.elevation(x,y);s.tilt=.38;s.third=true;s.jump=0;draw()
            }""")
        for _ in range(5):
            assert await host.evaluate("()=>{const hit=fieldcraft.chop();s.time+=.24;draw();return hit}")
            await host.wait_for_timeout(650)
            for page in (host, guest):
                await page.evaluate("()=>{s.time+=.6;draw()}")
        for page in (host, guest):
            await page.wait_for_function("m0.cutLayers(-10,8)===1 && !forge.queued()")
        print("Both players see the stump and have no duplicate edits pending.")
        await host.evaluate("""() => {
            s.climate=1;roomSky.change('sky');trail.select(8);window.pilotStyle=4
            liveWorld.post([5,3,-8,6,0,0,12345])
            forge.campEdit(0,0,[4,0,300,22,0x995431,-7120,6100,950,90,0,0],234)
            if(!m0.pourWater(400,138,100))throw Error('pour failed')
            crewWater.record(1,400,138,0,100)
            for(let i=0;i<10;i++)m0.flowStep(.25)
        }""")
        depth = await host.evaluate("m0.floodAt(400,138)")
        assert .01 < depth < 5

        async def check(page):
            await page.wait_for_function("""d => !forge.queued() && !liveWorld.queued() &&
                Math.abs(m0.floodAt(400,138)-d)<.001 && Math.abs(m0.floodVolume()-100)<.002""",
                arg=depth, timeout=40000)
            assert await page.evaluate("""() => {
                s.time+=.23;draw()
                const animals=[]
                spawnLife.populate(-10,6,o=>animals.push(o.type))
                return s.climate===1 && animals.includes(3) && m0.racewayEnabled(-1)===1 &&
                    forge.history().filter(r=>r.op[4]===234&&r.op[3][5]===-7120).length===1
            }""")
        await check(host)
        await check(guest)
        await guest.wait_for_function("""() => {
            const a=[...peers.values()][0].a
            return a[19][1]===32 && a[19][0]===9 && Math.abs(a[1]-s.lat)<1e-7 && Math.abs(a[2]-s.lon)<1e-7
        }""")
        late = await game(invite)
        await late.wait_for_function("joined && peers.size===2")
        await check(late)
        print("Late join reproduced the build, NPC, weather and 100 m³ at depth", round(depth, 3))
        await guest.evaluate("""()=>{if(!m0.spillTin(47,16))throw Error('tin');crewWater.record(3,47,16)}""")
        await host.wait_for_function("m0.floodAt(47,16)>.011")
        await host.evaluate("()=>{buggy.toggle('roadster')}")
        await guest.wait_for_function("[...peers.values()].some(p=>p.a[22]?.[22]===1)")
        assert await guest.evaluate("""() => {
            draw()
            const cars=new Float32Array(m0.memory.buffer,m0.crewCars(),27*11)
            return cars[0]===2 || cars[27]===2
        }""")
        # The viewer and remote driver are distinct. Sweep the chase camera
        # and switch to first person without moving the viewer's feet.
        await guest.wait_for_timeout(410)
        assert await guest.evaluate("""() => {
            s.lat-=14/R
            const cfg=new Float32Array(m0.memory.buffer,m0.config(),256)
            const cars=new Float32Array(m0.memory.buffer,m0.crewCars(),27*11)
            const driver=[...peers.values()].find(p=>p.a[22]?.[22]===1).a
            const [x,y]=alpine.local({lat:driver[1],lon:driver[2]})
            for(const yaw of [0,.35,1.57,3.14,4.7,6.28,0]){
                s.yaw=yaw;s.third=yaw!==0;s.time+=.2;draw()
                const k=cars[0]===2?0:1
                if(cars[k*27]!==2||Math.hypot(cfg[0]+cfg[26+k*6]-x,cfg[1]+cfg[27+k*6]-y)>.02)return false
            }
            return true
        }""")
        for page in (guest, late):
            await page.evaluate("leaveRoom()")
        await host.wait_for_function("!peers.size")
        await host.evaluate("leaveRoom()")
        for page in (host, guest, late):
            assert await page.evaluate("!room && !m0.floodVolume()")
        assert not errors, errors
        print("Guest pour, Roadster pose, room exit and solo restoration passed.")
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
