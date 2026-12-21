"""Check menu art, layout and failed-request recovery in an isolated local game."""
import asyncio
import sys
from collections import Counter
from urllib.parse import parse_qs, urlsplit

from playwright.async_api import async_playwright


async def main():
    url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/'
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(
            executable_path='/usr/bin/chromium', args=['--disable-webgl'])
        page = await browser.new_page(viewport={'width': 1024, 'height': 576})
        errors = []
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        await page.goto(url, wait_until='domcontentloaded', timeout=90000)
        await page.wait_for_function("typeof started !== 'undefined' && started && !paused", timeout=120000)
        attempts = Counter()

        async def interrupt(route):
            parts = urlsplit(route.request.url)
            name = parts.path.split('/')[-1]
            retry = int(parse_qs(parts.query).get('artRetry', ['0'])[0])
            # Routing disables Chromium's cache. CSS and Image can both
            # request the same URL. Record distinct retry generations.
            attempts[name, retry] += 1
            # Transient outages for portraits. A longer outage for the travel
            # banner checks that repeated menu opens don't create a retry loop.
            if not retry or name == 'voyage.svg':
                await route.fulfill(status=503, body='Unavailable')
            else:
                await route.continue_()

        sheets = ['animals.webp', 'forecasts.webp', 'explorers.webp', 'reserve3.webp']
        for asset in sheets + ['voyage.svg']:
            await page.route('**/' + asset + '*', interrupt)
        await page.evaluate("()=>{menu(true);playMenu.page('worldTools');listReserves()}")
        await page.wait_for_function("""()=>{
            const pic=document.querySelector('#trails [data-reserve="3"] img')
            return pic?.naturalWidth && ['animals','weather','pilots'].every(key=>
             document.documentElement.style.getPropertyValue('--art-'+key).includes('artRetry=1'))
        }""", timeout=15000)
        for width, height in [(1024, 576), (390, 812), (1440, 900)]:
            await page.set_viewport_size({'width': width, 'height': height})
            size = await page.evaluate("""()=>{
                const icon=document.querySelector('#dialFace .dialExample [data-icon="cloud"]')
                return parseFloat(getComputedStyle(icon,'::before').width)
            }""")
            assert size > 8, (width, height, size)
        for target, selector, pseudo in [('animalsPage', '.portrait', '::after'),
                                         ('weatherPage', '.panorama', '::after'),
                                         ('pilotPage', '.pilotPortrait', None)]:
            await page.evaluate('id=>playMenu.page(id)', target)
            await page.wait_for_function("""([selector, pseudo])=>{
              const pics=Array.from(document.querySelectorAll('#dialFace '+selector))
              return pics.length>2 && pics.every(i=>i.offsetWidth && i.offsetHeight &&
               getComputedStyle(i,pseudo).backgroundImage.includes('artRetry=1'))
            }""", arg=[selector, pseudo], timeout=5000)
        await page.wait_for_timeout(1300)
        assert {i for name,i in attempts if name == 'voyage.svg'} == {0, 1, 2}, attempts
        assert all({i for asset,i in attempts if asset == name} == {0, 1} for name in sheets), attempts
        assert attempts['voyage.svg', 2] == 1, attempts
        assert not errors, errors
        await browser.close()
        print('Dial icons, shared sheets, travel pictures and bounded retries passed')


asyncio.run(main())
