"""Run against a local build in an isolated Chromium profile."""
import asyncio
import sys
from playwright.async_api import async_playwright

async def main():
    url = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3000/"
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(
            executable_path="/usr/bin/chromium", args=["--disable-webgl"])
        page = await browser.new_page(viewport={"width": 960, "height": 640})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))

        async def check(expected):
            await page.wait_for_function("typeof started !== 'undefined' && started", timeout=115000)
            actual = await page.evaluate("""() => [skyRules.dayLock, trials.materials, audio,
              $('sound').getAttribute('aria-label'), $('alwaysDay').getAttribute('aria-checked'),
              document.querySelector('[data-trial="materials"]').getAttribute('aria-pressed')]""")
            print(actual, flush=True)
            assert actual == [expected]*3 + ["Mute audio" if expected else "Turn audio on",
                                             str(expected).lower(), str(expected).lower()]
        await page.goto(url)
        await check(True)
        await page.keyboard.press("ArrowLeft")
        await page.wait_for_function("ac?.state==='running'")
        await page.evaluate("""() => {
            $('alwaysDay').click()
            document.querySelector('[data-trial="materials"]').click()
            $('sound').click()
            worlds.auto()
        }""")
        await page.wait_for_function("worldVault.current.runtime?.sound===false")
        await page.reload()
        await check(False)
        await page.keyboard.press("ArrowLeft")
        assert await page.evaluate("!audio && !ac")
        await page.evaluate("""() => {
            $('alwaysDay').click()
            document.querySelector('[data-trial="materials"]').click()
        }""")
        await page.keyboard.press("m")
        await page.wait_for_function("audio && ac?.state==='running'")
        await page.evaluate("worlds.auto()")
        await page.wait_for_function("worldVault.current.runtime?.sound===true")
        await page.reload()
        await check(True)
        assert not errors, errors
        await browser.close()

asyncio.run(main())
