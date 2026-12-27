"""Real browser tests; run from repo root after build and server startup.
No audio even if browser available. Only synthetic same-source fixture.
"""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[2]; out=ROOT/'design/screenshots'
url='http://127.0.0.1:4173/design/prototype/index.html'
with sync_playwright() as p:
    kw={'args':['--no-sandbox']}
    if os.environ.get('CHROMIUM'):kw['executable_path']=os.environ['CHROMIUM']
    b=p.chromium.launch(**kw);print('Browser',b.version)
    for width in [320,360,390,412,430]:
        page=b.new_page(viewport={'width':width,'height':844},has_touch=True,is_mobile=True)
        errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
        page.goto(url);expect(page.locator('#slider-5')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.locator('#slider-0').input_value()=='-1'
        assert page.locator('#slider-1').input_value()=='0'
        assert page.locator('#slider-1').get_attribute('max')=='12'
        page.locator('#slider-1').press('ArrowRight');expect(page.locator('#value-1')).to_have_text('+0.5 dB')
        page.locator('#undo').click();expect(page.locator('#value-1')).to_have_text('0.0 dB')
        page.locator('#expand').click();expect(page.locator('#expand')).to_have_attribute('aria-expanded','true')
        page.locator('#expand').click()
        page.screenshot(path=str(out/f'tune-{width}-dark.png'),full_page=True)
        page.locator('#theme').click();page.screenshot(path=str(out/f'tune-{width}-light.png'),full_page=True)
        page.locator('[data-go=calibration]').click();page.locator('#prep').check();page.locator('#enter-sweep').click()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        expect(page.locator('#stop')).to_be_visible()
        page.locator('#manual').click();page.locator('#freq-input').fill('1600');page.locator('#freq-input').press('Tab')
        expect(page.locator('#frequency')).to_have_text('1,600')
        page.locator('[data-mark=Peak]').click();expect(page.locator('#marker-count')).to_have_text('1')
        page.screenshot(path=str(out/f'sweep-{width}-light.png'),full_page=True)
        page.locator('#guided').click();page.locator('#sweep-run').click();page.locator('#stop').click();expect(page.locator('#sweep-status')).to_contain_text('STOP')
        page.locator('[data-go=markers]').first.click();page.locator('#refine').click()
        page.locator('#lower').fill('1400');page.locator('#upper').fill('1800');page.locator('#repeat').click()
        expect(page.locator('#repeatability')).to_be_visible()
        page.locator('[data-go=calmusic]').click();page.locator('[data-go=calresult]').click();page.locator('#discard-cal').click()
        page.locator('.player [data-go=listen]').click();page.locator('#ab-b').click();expect(page.locator('#loop-start')).to_be_disabled()
        page.locator('#suggest').click();expect(page.locator('#accept-loop')).to_be_disabled()
        page.locator('#blind').click();expect(page.locator('#condition')).to_be_hidden()
        page.locator('nav [data-go=sound]').click();page.locator('#revision').click();expect(page.locator('#toast')).to_contain_text('saved')
        page.locator('#sound [data-go=export]').click()
        with page.expect_download() as event:page.locator('#txt').click()
        assert len(Path(event.value.path()).read_text().splitlines())==480
        assert not errs,errs
        print('PASS',width,'CSS px: controls/undo, expand, sweep/stop/marker, loop lock, blind, revision, target TXT, no viewport horizontal overflow on Tune/Sweep')
        page.close()
    b.close()
