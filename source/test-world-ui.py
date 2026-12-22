"""Exercise the built game through a fresh, ephemeral Chromium profile.

Usage: python3 source/test-world-ui.py http://127.0.0.1:3000/ [screenshot directory]
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright


def check(page):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(sys.argv[1], wait_until='domcontentloaded', timeout=90000)
    evaluate = page.evaluate
    button = page.locator

    def ready():
        page.wait_for_function("typeof fieldGuide !== 'undefined' && started && !paused", timeout=120000)
        assert not errors, errors

    def screenshot(name):
        if len(sys.argv) > 2:
            page.wait_for_timeout(330)
            page.screenshot(path=Path(sys.argv[2]) / ('integration-' + name + '.jpg'), quality=88)

    def files():
        evaluate("()=>{menu(true); document.getElementById('worldButton').click()}")
        page.wait_for_selector('#freshWorld:visible')

    def change(selector):
        with page.expect_navigation(wait_until='domcontentloaded', timeout=45000):
            button(selector).click()
        ready()

    ready()
    assert evaluate('!worldContent.roads && !highways.routes.length')
    original = evaluate('worldVault.current.id')
    page.keyboard.press('F1')
    screenshot('guide')
    page.keyboard.press('Escape')
    evaluate("""()=>{menu(true);document.querySelector('[data-page=kitsPage]').click()}""")
    screenshot('kits')
    evaluate("()=>document.getElementById('worldButton').click()")
    button('#saveWorld').click()
    page.wait_for_function('worldVault.current.checkpointAt > 0')
    button('#freshWorld').click()
    button('#worldBase').select_option('trip')
    button('#worldRoads').click()
    assert button('#worldRoads').get_attribute('aria-pressed') == 'true'
    button('#worldName').fill('Delivery')
    screenshot('worlds')
    change('#worldConfirm')
    assert evaluate("s.walk && worldContent.base === 'trip' && marketTrip.active && truckBed.point().parked")
    assert evaluate('worldContent.roads && highways.routes.length >= 38 && highways.places.length === 4')
    screenshot('arrival')
    print('Trip world, parked truck, road selection, map entries and chart import passed')

    page.reload(wait_until='domcontentloaded')
    ready()
    assert evaluate('worldContent.roads && highways.places.length === 4')
    files()
    screenshot('slots')
    slot = '#worldShelf .saveSlot button:first-of-type'
    change(slot)
    assert evaluate('worldVault.current.id') == original
    assert evaluate('!worldContent.roads && !highways.routes.length')
    files()
    button(slot).focus()
    page.keyboard.press('x')
    button('#worldConfirm').click()
    page.wait_for_function("document.getElementById('worldShelf').children.length===0")
    evaluate("()=>{worldVault.setItem('perigee.steady','test');worlds.auto()}")
    button('#worldRevert').click()
    change('#worldConfirm')
    assert evaluate("worldVault.getItem('perigee.steady')") != 'test'
    files()
    change('#worldDev')
    assert evaluate('devWorld')
    assert not errors, errors
    print('World isolation, reload, deletion, checkpoint restore and dev mode passed')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--disable-webgl'])
        check(browser.new_page(viewport={'width': 1280, 'height': 790}))
