# A reference entered as a number: distance shown at once (test signal and microphone), mismatch message, and the usual flow.
import json, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; url = (root / 'index.html').as_uri()
def open_page(p, settings, extra=None, w=1280):
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] + (extra or []))
    ctx = b.new_context(viewport={'width': w, 'height': 900}, permissions=['microphone'], device_scale_factor=2 if w < 600 else 1); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    pg.add_init_script("try{localStorage.setItem('dsm-lang','ja');localStorage.setItem('dsm-mode','ref');localStorage.setItem('dsm',%s)}catch(e){}" % json.dumps(json.dumps(settings)))
    pg.goto(url); return b, pg, errs
R = lambda pg: pg.evaluate("""() => { const q = id => document.getElementById(id).textContent; return { vv: q('vv'), kx: q('k-x'), kf0: q('k-f0'), cal: q('calmsg'), calDisabled: document.getElementById('cal').disabled, tv: q('tv'), te: q('te') } }""")
with sync_playwright() as p:
    for label, st in [('number 1000, clock 0 ppm', {'s-f0': '1000', 'g-ppm': '0', 'g-f': '1000'}), ('number 1000, clock +40 ppm', {'s-f0': '1000', 'g-ppm': '40', 'g-f': '1000'}), ('number 1200 (wrong)', {'s-f0': '1200', 'g-ppm': '0', 'g-f': '1000'})]:
        b, pg, errs = open_page(p, st); pg.wait_for_timeout(1500); r1 = R(pg); pg.wait_for_timeout(6500); r2 = R(pg)
        if label.endswith('0 ppm'):
            pg.evaluate("document.querySelector('#d-sub').scrollIntoView({block:'start'})"); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/shots/known-sub.png')
            pg.click('#zero'); pg.wait_for_timeout(300); z = R(pg)['kx']
        print(label, '\n  at 1.5 s:', json.dumps(r1, ensure_ascii=False), '\n  at 8 s  :', json.dumps(r2, ensure_ascii=False), ('\n  after zero: ' + z) if label.endswith('0 ppm') else '', '\n  errors', errs); b.close()
    # microphone with a number: the recording rests 3 s and then swings
    b, pg, errs = open_page(p, {'s-f0': '1500'}, ['--use-file-for-fake-audio-capture=/tmp/move.wav%noloop'])
    pg.wait_for_timeout(500); pg.click('label[for=src-mic]'); pg.click('#go'); pg.wait_for_timeout(2000); m1 = R(pg); pg.wait_for_timeout(5000); m2 = R(pg)
    print('mic number 1500', '\n  early:', json.dumps(m1, ensure_ascii=False), '\n  later:', json.dumps(m2, ensure_ascii=False))
    # clear the number while measuring: back to measuring at rest
    pg.evaluate("() => { const el = document.getElementById('s-f0'); el.value = ''; el.dispatchEvent(new Event('change')); }"); pg.wait_for_timeout(500)
    print('  cleared:', json.dumps(R(pg), ensure_ascii=False), '\n  errors', errs); b.close()
