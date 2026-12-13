# Ambulance mode in headless Chrome: test signal (readout, table, chart, truth), phone layout, language, and a
# recording of passing ambulances played as the microphone.   python3 test/browser4.py
import json, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; url = (root / 'index.html').as_uri()
def open_page(p, settings, extra=None, w=1280, lang='ja'):
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] + (extra or []))
    ctx = b.new_context(viewport={'width': w, 'height': 900}, permissions=['microphone'], device_scale_factor=2 if w < 600 else 1); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    pg.add_init_script("try{localStorage.setItem('dsm-lang','%s');localStorage.setItem('dsm-mode','amb');localStorage.setItem('dsm',%s)}catch(e){}" % (lang, json.dumps(json.dumps(settings))))
    pg.goto(url); return b, pg, errs
R = lambda pg: pg.evaluate("""() => { const q = id => document.getElementById(id).textContent; return { av: q('av'), as: q('as'), when: q('a-when'), d: q('a-d'), a: q('a-a'), fh: q('a-fh'), fl: q('a-fl'), now: q('a-now'), msg: q('amsg'), tv: q('tv'), te: q('te'), mini: q('mini'), rows: document.querySelectorAll('#at tbody tr').length } }""")
with sync_playwright() as p:
    # 1. test signal, vehicles a little different, 50 km/h at 6 m: two passes (18 s apart)
    b, pg, errs = open_page(p, {'y-vary': '1', 'y-v': '50', 'y-d': '6', 'y-snr': '25'})
    pg.wait_for_timeout(5000); r0 = R(pg)
    pg.wait_for_timeout(7000); r1 = R(pg); pg.screenshot(path='/tmp/shots/amb-desk.png')
    pg.wait_for_timeout(18000); r2 = R(pg)
    pg.evaluate("document.querySelector('#d-sub').scrollIntoView({block:'start'})"); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/shots/amb-table.png')
    print('test signal\n  at 5 s :', json.dumps(r0, ensure_ascii=False), '\n  at 12 s:', json.dumps(r1, ensure_ascii=False), '\n  at 30 s:', json.dumps(r2, ensure_ascii=False))
    print('  table:', pg.evaluate("() => [...document.querySelectorAll('#at tbody tr')].map(r => r.textContent).join(' | ')"))
    st = pg.evaluate("() => { const s = dsState(); return s.amb.map(p => ({ v: p.v * 3.6, d: p.d, F: p.F, acc: p.acc })); }")
    print('  passes:', json.dumps(st))
    # settings: only temperature visible in ambulance mode
    pg.evaluate("document.getElementById('d-set').open = true"); pg.wait_for_timeout(200)
    vis = pg.evaluate("() => [...document.querySelectorAll('#d-set .opt')].map(o => o.querySelector('label').textContent + ':' + (o.offsetParent !== null))")
    print('  settings shown:', vis)
    # English
    pg.click('#lang'); pg.wait_for_timeout(600); print('  english:', json.dumps(R(pg), ensure_ascii=False)); 
    print('  english heads:', pg.evaluate("() => [document.getElementById('main-h').textContent, document.getElementById('sub-h').textContent, document.querySelector('label[for=mode-amb]').textContent, document.getElementById('at-cap').textContent]"))
    pg.click('#lang'); pg.wait_for_timeout(300)
    # clear, then switch modes back and forth
    pg.click('#a-clr'); pg.wait_for_timeout(1500); print('  after clear:', R(pg)['rows'], 'rows')
    pg.click('label[for=mode-pass]'); pg.wait_for_timeout(1500); print('  pass mode ok:', pg.evaluate("() => !!dsEngine() && !dsSiren()"))
    pg.click('label[for=mode-amb]'); pg.wait_for_timeout(1500); print('  amb mode again ok:', pg.evaluate("() => !dsEngine() && !!dsSiren()"))
    print('  errors', errs); b.close()
    # 2. phone width, decelerating, with woo: layout checks
    b, pg, errs = open_page(p, {'y-vary': '2', 'y-v': '40', 'y-d': '8', 'y-a': '-1.5', 'y-wail': True}, w=390)
    pg.wait_for_timeout(13000); r = R(pg)
    m = pg.evaluate("() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, hint: document.getElementById('mode-hint').textContent, hintShown: getComputedStyle(document.getElementById('mode-hint')).display, modesH: document.querySelector('.seg.modes').offsetHeight })")
    pg.screenshot(path='/tmp/shots/amb-phone.png', full_page=False)
    pg.evaluate("document.getElementById('d-main').scrollIntoView({block:'start'})"); pg.wait_for_timeout(600)
    pg.screenshot(path='/tmp/shots/amb-phone-chart.png', full_page=False)
    pg.evaluate("document.getElementById('truth').scrollIntoView({block:'center'})"); pg.wait_for_timeout(300)
    m['truth'] = pg.evaluate("() => { const e = document.getElementById('tv'); return [document.getElementById('tv-l').textContent, e.textContent, e.scrollWidth <= e.parentElement.clientWidth] }")
    pg.click('#lang'); pg.wait_for_timeout(400); pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(200)
    m['modes_en'] = pg.evaluate("() => [...document.querySelectorAll('.seg.modes label')].map(l => l.offsetHeight + ':' + (l.scrollWidth <= l.clientWidth))")
    pg.set_viewport_size({'width': 320, 'height': 800}); pg.wait_for_timeout(400)
    m['w320'] = pg.evaluate("() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, modes: [...document.querySelectorAll('.seg.modes label')].map(l => l.offsetHeight) })")
    pg.click('#lang'); pg.wait_for_timeout(300); m['w320ja'] = pg.evaluate("() => [...document.querySelectorAll('.seg.modes label')].map(l => l.offsetHeight)")
    pg.screenshot(path='/tmp/shots/amb-phone320.png', full_page=False)
    print('phone, slowing with woo:', json.dumps(r, ensure_ascii=False), '\n  layout:', m, '\n  errors', errs); b.close()
    # 3. microphone: a recording of two passing ambulances (made by test/make_wavs.js)
    b, pg, errs = open_page(p, {}, ['--use-file-for-fake-audio-capture=/tmp/amb.wav%noloop'])
    pg.wait_for_timeout(500); pg.click('label[for=src-mic]'); pg.click('#go'); pg.wait_for_timeout(14000); m1 = R(pg); pg.wait_for_timeout(18000); m2 = R(pg)
    st = pg.evaluate("() => dsState().amb.map(p => ({ v: +(p.v * 3.6).toFixed(3), d: +p.d.toFixed(2), F: p.F.map(x => +x.toFixed(2)) }))")
    print('microphone (recording)\n  at 14 s:', json.dumps(m1, ensure_ascii=False), '\n  at 32 s:', json.dumps(m2, ensure_ascii=False), '\n  passes:', json.dumps(st), '\n  errors', errs); b.close()
