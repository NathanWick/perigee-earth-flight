"""Exercise a standard gamepad and physical keyboard against a local build."""
import asyncio
import sys
from playwright.async_api import async_playwright


async def main():
    url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/'
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(
            executable_path='/usr/bin/chromium', args=['--disable-webgl'])
        page = await browser.new_page(viewport={'width': 960, 'height': 640})
        errors = []
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        await page.goto(url, wait_until='domcontentloaded', timeout=90000)
        await page.wait_for_function("typeof started !== 'undefined' && started && !paused", timeout=120000)
        result = await page.evaluate("""()=>{
            const g={index:0,id:'DualSense',mapping:'standard',buttons:[],axes:[0,0,0,0]}
            Object.defineProperty(navigator,'getGamepads',{value:()=>[g]})
            let now=performance.now()
            function poll(keys=[],ms=30){
              g.buttons=Array.from({length:18},(_,i)=>({pressed:keys.includes(i),value:+keys.includes(i)}))
              pad.poll(now+=ms)
            }
            function tap(n){poll([n]);poll()}
            poll();poll([4,5]);poll([4,5],750);poll();tap(2)
            if($('quickFind').open)throw Error('Short press entered search')
            poll([2]);poll([2],560);poll()
            if(!$('padText'))throw Error('Missing on-screen keyboard')
            // From G: down to B, up to E, down to D.
            tap(13);tap(0);tap(12);tap(12);tap(14);tap(14);tap(0);tap(13);tap(0)
            const text=$('searchInput').value
            const pictures=$('findRows').querySelectorAll('button svg').length
            tap(3);tap(13);tap(0)
            return [text,pictures,$('dialHub').textContent,$('quickFind').open,!!$('padText')]
        }""")
        assert result[:2] == ['BED', 2] and 'Bunk beds' in result[2] and not any(result[3:]), result
        await page.reload(wait_until='domcontentloaded', timeout=90000)
        await page.wait_for_function("typeof started !== 'undefined' && started && !paused", timeout=120000)
        await page.keyboard.press('Tab')
        await page.keyboard.press('Slash')
        for query, name in [('front tiller','Front tiller'),('water wheel','Water wheel'),
                            ('meteor','Meteor'),('redtail','Redtail Raceway'),('deer','Red deer'),
                            ('radish','Radish'),('tomato','Tomato'),('render distance','Render distance')]:
            await page.fill('#searchInput',query)
            rows = await page.inner_text('#findRows')
            assert name.lower() in rows.lower(), (query,rows)
            if query in ('radish', 'tomato'):
                assert await page.locator('#findRows button:first-child svg').is_visible(), query
        await page.keyboard.press('Enter')
        assert await page.evaluate("document.activeElement.id==='renderDistance' && paused")
        assert not errors, errors
        print('Quick search, live typing, thumbnails, recipe confirmation and settings focus passed')
        await browser.close()


asyncio.run(main())
