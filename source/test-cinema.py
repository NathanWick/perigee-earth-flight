"""Check in-game cinematic controls in Chromium using an isolated profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
shots = Path(sys.argv[2]) if len(sys.argv)>2 else None

def test(page):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url,wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function("typeof started!=='undefined'&&started&&!paused",timeout=120000)
    page.locator('#pause').click()
    assert page.evaluate('paused')
    if shots:
        page.screenshot(path=shots/'menu-173.jpg')
    position = page.evaluate('[s.body,s.lat,s.lon,s.h]')
    page.locator('#openCinema').click()
    page.wait_for_function('cinema.time>.1')
    page.keyboard.press('Space')
    assert page.evaluate('!cinema.playing&&paused&&cinema.active')
    assert page.locator('#filmTime').get_attribute("max")=="50"
    for t in (10.4,16.95,18.72,24.6,27.25,30.23,36.9,40.5,43.4,45.75,49,18.72):
        page.locator('#filmTime').evaluate('(e,t)=>{e.value=t;e.dispatchEvent(new Event("input"))}',t)
        assert page.evaluate('cinema.time')==t
        if shots:
            page.screenshot(path=shots/f'player-{t}.jpg')
    page.keyboard.press('ArrowLeft')
    assert abs(page.evaluate('cinema.time')-15.72)<.001
    page.keyboard.press('r')
    page.wait_for_function('cinema.playing&&cinema.time>0&&cinema.time<3')
    page.keyboard.press('Escape')
    assert page.evaluate('!cinema.active&&paused&&$("menu").open')
    assert position==page.evaluate('[s.body,s.lat,s.lon,s.h]')
    page.locator('#openCinema').click()
    page.wait_for_function('cinema.playing')
    page.locator('#filmTime').evaluate('e=>{e.value=49.5;e.dispatchEvent(new Event("input"))}')
    page.wait_for_function('cinema.time===50&&!cinema.playing',timeout=7000)
    page.locator('#filmExit').click()
    page.keyboard.press('Escape')
    page.wait_for_function('!paused&&!cinema.active')
    assert not errors,errors
    print('Passed playback, scrubbing, replay, finish, close, resume and unchanged position')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--disable-webgl'])
    test(browser.new_page(viewport={'width':1280,'height':790}))
    browser.close()
