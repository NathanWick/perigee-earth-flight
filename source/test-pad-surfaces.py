"""Walk the actual browser interfaces with a standard pad in a private profile."""
import asyncio
import sys
from playwright.async_api import async_playwright


async def main():
    url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/'
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path='/usr/bin/chromium', args=['--disable-webgl'])
        page = await browser.new_page(viewport={'width': 1060, 'height': 710})
        errors = []
        # A linked computer starts with both sprint speeds off.
        await page.add_init_script("localStorage.setItem('nmc.fix','{}')")
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        await page.goto(url, wait_until='domcontentloaded', timeout=90000)
        await page.wait_for_function("typeof started !== 'undefined' && started && !paused", timeout=120000)
        await page.evaluate("""()=>{
          const game={index:0,id:'DualSense',mapping:'standard',buttons:[],axes:[0,0,0,0]}
          Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})
          let now=performance.now()
          window.poll=(...keys)=>{
            game.buttons=Array.from({length:18},(_,i)=>({pressed:keys.includes(i),value:+keys.includes(i)}))
            pad.poll(now+=35)
          }
          window.tap=(...keys)=>{poll(...keys);poll()}
          window.check=(ok,label)=>{if(!ok)throw Error(label+' · focus '+document.activeElement.outerHTML.slice(0,150))}
          window.seek=(selector)=>{
            for(let i=0;i<300;i++){
              if(document.activeElement.matches(selector))return
              tap(5)
            }
            check(false,'Cannot reach '+selector)
          }
          window.pick=selector=>{seek(selector);tap(0)}
          // Cycle every page with one shoulder. Disabled controls are
          // never targets, and no actions need to fire to test reachability.
          window.scan=(root,label)=>{
            const controls=[...root.querySelectorAll('button,input,textarea,select,summary,a[href],[role=button][tabindex]')]
              .filter(e=>e.id!=='menuBack'&&!e.disabled&&!e.closest('[inert]')&&e.checkVisibility()&&e.getClientRects().length)
            const visited=new Set()
            for(let i=0;i<=controls.length;i++){tap(5);visited.add(document.activeElement)}
            const missing=controls.filter(e=>!visited.has(e))
            check(!missing.length,label+' unreachable '+missing.map(e=>e.id||e.innerText.slice(0,18)))
            tap(4)
            check(visited.has(document.activeElement),label+' reverse navigation')
            return controls.length
          }
          poll();tap(9)
          check(paused&&$('menu').open,'Start opens pause')
          scan($('menu'),'Pause')
          pick('#openCinema')
          check(cinema.active&&paused,'Pause opens Cinema')
        }""")
        await page.wait_for_function("cinema.playing&&cinema.time>0", timeout=30000)
        await page.evaluate("""()=>{
          tap(0)
          check(!cinema.playing,'Pause scene')
          const t=cinema.time
          tap(15);check(cinema.time===t+3,'Forward')
          tap(14);check(Math.abs(cinema.time-t)<.001,'Back')
          tap(2);tap(2)
          tap(3);check(cinema.playing&&cinema.time===0,'Replay')
          tap(1);check(!cinema.active&&paused&&$('menu').open,'Return from Cinema')
          pick('#worldButton')
        }""")
        await page.wait_for_function("!$('freshWorld').disabled && !$('worldFiles').hidden")
        await page.evaluate("""()=>{
          pick('#freshWorld')
          check(!$('worldPrompt').hidden,'New world prompt')
          seek('#worldBase')
          const count=$('worldBase').length
          check(count>1,'World bases')
          const before=$('worldBase').value
          tap(15);check($('worldBase').value!==before,'Select next base')
          tap(14);check($('worldBase').value===before,'Select previous base')
          pick('#worldName');check($('padText'),'Name keyboard')
          tap(0);tap(1)
          check(!$('padText')&&!$('worldPrompt').hidden,'Cancel keyboard only')
          tap(1)
          check($('worldPrompt').hidden&&!$('worldFiles').hidden,'Cancel prompt only')
          tap(1)
          pick('#menuLinks [data-page=optionsPage]')
          pick('#optionsPage [data-page=kitsPage]')
          check(!$('kitsPage').hidden,'Content kits')
          tap(1);check(!$('optionsPage').hidden,'Kits return to Settings')
          tap(7)
          check(document.activeElement.id==='setPictureTab'&&!$('setPicture').hidden,'Next section')
          tap(7);tap(6)
          check(document.activeElement.id==='setPictureTab','Section before')
          $('pictureMore').open=true
          seek('#renderDistance')
          check($('menuPadHelp').textContent.includes('Adjust'),'Slider help')
          const distance=$('renderDistance').value
          tap(14);check($('renderDistance').value!==distance,'Slider moves')
          tap(15)
          check($('renderDistance').value===distance,'Settings adjustment')
        }""")
        await page.keyboard.press("ArrowDown")
        assert await page.evaluate("document.activeElement.id==='detailDistance'")
        await page.keyboard.press("ArrowUp")
        assert await page.evaluate("document.activeElement.id==='renderDistance'")
        await page.keyboard.press("PageDown")
        assert await page.evaluate("document.activeElement.id==='setSoundTab'")
        await page.keyboard.press("PageUp")
        assert await page.evaluate("document.activeElement.id==='setPictureTab'")
        counts = await page.evaluate("""()=>{
          const result={}
          for(const page of $('menu').querySelectorAll('.menuPage')){
            playMenu.page(page.id)
            if($('itemDial').open){
              tap(2)
              check(!$('itemDial').open&&!page.hidden,'Open full list from '+page.id)
            }
            result[page.id]=scan($('menu'),page.id)
          }
          tap(9);check(!paused,'Start leaves pause')
          for(const name of ['atlas','guideBook','reserves','bonds','party','hangar']){
            openPanel(name);poll()
            result[name]=scan($('drawer'),name)
            if(name==='reserves'){
              pick('#wildGuideList summary')
              seek('#wildSearch');tap(0);check($('padText'),'Travel search')
              tap(1);check(panel==='reserves','Back from travel keyboard')
              tap(4);tap(0);check(!$('wildGuideList').open,'Collapse animal directory')
              tap(5);check(document.activeElement.matches('[data-explore=land]'),'Skip collapsed controls')
            }
            tap(1);check(!panel,'Back from '+name)
          }
          handlers.F7();poll()
          result.sky=scan($('skyPanel'),'Sky')
          tap(1);check(!paused&&!$('skyPanel').open,'Back from sky')
          tap(9);playMenu.page('labPage');tap(2);poll()
          pick('#adminButton')
          result.performance=scan($('inspector'),'Performance')
          tap(1);check(paused&&$('menu').open,'Back to pause from performance')
          playMenu.page('labPage');tap(2);poll()
          pick('#studioLaunch');poll()
          result.studio=scan($('earthStudio'),'Earth Studio')
          tap(1);check(!paused&&!$('earthStudio').open,'Back from Studio')
          if(s.walk){
            tap(2);poll()
            check($('itemDial').open&&$('trailBag').open,'Crafting dial')
            tap(2);poll()
            check(!$('itemDial').open&&$('trailBag').open,'Full craft list')
            result.craft=scan($('trailBag'),'Crafting list')
            tap(1);check(!paused&&!$('trailBag').open,'Back from crafting')
          }
          return result
        }""")
        print('Reachable controls', counts)
        await page.evaluate("""()=>{
          fieldGuide.open();poll();tap(5)
          const tab=()=>document.querySelector('.fg-nav [aria-pressed=true]').textContent
          const active=tab()
          tap(5);check(tab()!==active,'Next tab')
          tap(4);check(tab()===active,'Previous tab')
          for(let i=0;i<10;i++)tap(13)
          const selected=document.querySelector('.fg-tile[aria-current=true]').getBoundingClientRect()
          const grid=document.querySelector('.fg-grid').getBoundingClientRect()
          check(selected.top>=grid.top-1&&selected.bottom<=grid.bottom+1,'Selected card stays in view')
          const before=fieldGuide.pins.length
          tap(0);check(fieldGuide.pins.length!==before,'Toggle tracking')
          tap(0);check(fieldGuide.pins.length===before,'Restore pins')
          tap(10);check($('padText'),'Search keyboard')
          tap(0);tap(3)
          check(document.querySelector('.fg-search input').value==='G'&&!$('padText'),'Guide search')
        }""")
        await page.evaluate("""()=>{
          tap(1);check(!fieldGuide.active&&!paused,'Back from guide')
          gear.open();poll();tap(13)
          check($('kitSlots').contains(document.activeElement),'Choose an equipment slot')
          tap(15);check(!$('kitSlots').contains(document.activeElement),'Switch to equipment list')
          tap(13);tap(4);tap(5);tap(14)
          check($('kitSlots').contains(document.activeElement),'Return to slot')
        }""")
        await page.evaluate("""()=>{
          tap(1);check(!gear.active&&!paused,'Back from equipment')
          playControls.toggle('clockPanel')
          const normal=garden.speed
          tap(2,15);check(garden.speed!==normal,'Fast clock')
          tap(2,13);check(!playControls.active&&garden.speed===normal,'Unpin restores normal time')
        }""")
        await page.evaluate("""()=>{
          // Use physical button edges for the quick wheel, including a
          // shoulder release, a long R3 press and both levels of Back.
          const wheel=$('padWheel')
          const open=()=>{
            for(let i=0;i<24;i++)poll(4,5)
            poll()
            check(!wheel.hidden&&!wheel.dataset.page,'Release shoulders to browse')
          }
          const aim=name=>{
            for(let i=0;wheel.dataset.choice!==name&&i<24;i++)tap(7)
            check(!wheel.hidden&&wheel.dataset.choice===name,'Aim at '+name)
          }
          const enter=group=>{aim(group);tap(0)}
          const mark=(name,value,pressed)=>{
            const item=wheel.querySelector('[data-action="'+name+'"]')
            check(!wheel.hidden&&wheel.dataset.choice===name&&item.checkVisibility(),name+' stays selected')
            check(item.dataset.state===value,name+' expected '+value+', got '+item.dataset.state)
            const label=item.querySelector('span'), badge=getComputedStyle(label,'::after')
            check(label.checkVisibility()&&badge.display!=='none'&&badge.visibility==='visible'&&badge.content.includes(value),
              name+' visible state badge '+badge.content)
            check($('wheelHelp').textContent.includes(value)&&$('wheelTip').textContent.includes('R3'),name+' hub and R3 prompt')
            check(item.getAttribute('aria-pressed')===String(pressed),name+' pressed state')
          }
          const back=()=>{
            tap(1)
            check(!wheel.hidden&&!wheel.dataset.page,'B returns to the root wheel')
          }
          const flags=()=>{const c={};pad.mixInput(c);return c}
          open()
          if(s.walk){
            enter('groupSpeed');aim('flySprint')
            mark('flySprint','Off',false)
            for(const speed of [2,3,4,8,16,0]){
              if(speed===2){for(let i=0;i<40;i++)poll(11);poll()}
              else tap(speed===3?0:11)
              mark('flySprint',speed?speed+'×':'Off',!!speed)
              const c=flags()
              check(c.flySprint===!!speed&&(!speed||c.flightBoost===speed),'Applied flight multiplier')
              check(!c.superSprint&&!pad.running,'Speed preference leaves the run latch alone')
            }
            aim('runSprint');tap(11)
            mark('runSprint','2×',true)
            tap(11)
            mark('runSprint','Super',true)
            check(flags().superSprint&&!flags().flySprint,'Walk and flight remain independent')
            tap(0);mark('runSprint','Off',false)
            back()
          }
          enter('groupClock');aim('clockRate')
          const rates=garden.clockSteps,start=rates.indexOf('clockNormal')
          for(let k=1;k<=rates.length;k++){
            tap(11)
            check(garden.activeRate(rates[(start+k)%rates.length]),'R3 advances one clock step')
            mark('clockRate',garden.speed,!garden.activeRate('clockStop'))
          }
          check(skyTime.speed===1,'Calendar returns to normal')
          back()
          enter('groupWorld');aim('weather')
          const calm=skyRules.calm
          tap(11)
          check(skyRules.calm!==calm,'R3 changes actual weather')
          mark('weather',skyRules.calm?'Off':'On',!skyRules.calm)
          aim('weatherPanel');tap(11)
          check(playControls.active==='weatherPanel'&&skyRules.calm!==calm,'Pin leaves weather unchanged')
          mark('weatherPanel','On',true)
          tap(0);mark('weatherPanel','Off',false)
          check(!playControls.active,'A removes the pinned controls')
          aim('weather');tap(11)
          check(skyRules.calm===calm,'Restore the original weather')
          back();tap(1)
          check(wheel.hidden&&!paused,'B closes root')
          open();enter('groupWorld');aim('weather');tap(0)
          check(wheel.hidden&&paused&&!$('weatherPage').hidden,'A opens weather settings')
          const weatherSwitch=()=>$('dialChoices').querySelector('button[aria-label^="Weather · "]')
          for(let i=0;i<12&&!weatherSwitch()?.hasAttribute('aria-current');i++)tap(7)
          tap(11)
          check(skyRules.calm!==calm&&$('itemDial').open,'R3 changes weather in the nested dial')
          check(weatherSwitch().dataset.state===(skyRules.calm?'Off':'On'),'Nested dial status')
          check($('noWeather').ariaChecked===String(!skyRules.calm),'World settings switch')
          tap(0)
          check(skyRules.calm===calm&&$('itemDial').open,'Restore nested weather without closing')
          for(let i=0;i<4&&paused;i++)tap(1)
          check(!paused&&!$('itemDial').open,'Back out of weather settings')
        }""")
        print('Persistent wheel, sprint speeds, clock rates and weather toggles passed')
        await page.evaluate("""()=>{
          if(s.walk){
            const m=alpine.hydro()
            setGeo(s,HOME_LAT,HOME_LON-3600/(R*Math.cos(HOME_LAT)),0,0)
            s.feet=m.terrainLevel(-3600,0)
            s.jump=0
            const choose=label=>{
              for(let i=0;i<40;i++){
                if($('dialHub').querySelector('strong').textContent===label){tap(0);return}
                tap(15)
              }
              check(false,'Missing dial action '+label)
            }
            tap(2);poll();choose('Outdoors');choose('Water line')
            check($('itemDial').open&&$('dialTitle').textContent==='Water line','Water intake menu')
            choose('Take hose')
            check(plumbing.holding&&!paused,'Pick up the hose')
            tap(3);check($('itemDial').open,'Open hose wheel with Y')
            tap(1);check(!$('itemDial').open&&!paused,'Leave hose wheel with B')
            tap(3);choose('Set down')
            check(!plumbing.holding&&!paused,'Set down hose')
          }
        }""")
        assert not errors, errors
        print('World prompts, settings, guide, equipment and clock passed')
        await browser.close()


if __name__ == '__main__':
    asyncio.run(main())
