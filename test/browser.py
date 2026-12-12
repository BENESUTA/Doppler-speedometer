# Headless-Chrome check of the built page: errors, readouts with the test signal, screenshots, overflow and layout shift.
import json, sys, time, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
url = (root / 'index.html').as_uri()
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots')
def run(p, w, h, dark=False, lang='ja', mode='ref', wait=7.0, name='desk'):
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 600 else 1, color_scheme='dark' if dark else 'light', locale='ja-JP' if lang == 'ja' else 'en-US')
    pg = ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    pg.add_init_script("""window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) window.__cls+=e.value}).observe({type:'layout-shift',buffered:true});
      try{localStorage.setItem('dsm-lang','%s');localStorage.setItem('dsm-mode','%s')}catch(e){}""" % (lang, mode))
    pg.goto(url)
    pg.wait_for_timeout(1500); pg.evaluate("window.__cls=0")
    pg.wait_for_timeout(int(wait * 1000))
    info = pg.evaluate("""() => { const q = id => document.getElementById(id); const E = window.dsEngine(); const st = window.dsState();
      return { vv: q('vv').textContent, vs: q('vs').textContent, kx: q('k-x').textContent, kf0: q('k-f0').textContent, kf: q('k-f').textContent, cal: q('calmsg').textContent,
        tv: q('tv').textContent, te: q('te').textContent, pv: q('pv').textContent, ps: q('ps').textContent, pd: q('p-d').textContent, st: q('st').textContent,
        locked: E && E.locked, passes: st.passes.length, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, cls: window.__cls,
        over: [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > document.documentElement.clientWidth + 1); }).slice(0, 5).map(e => e.tagName + '#' + e.id + '.' + e.className) } }""")
    for sel in ['#d-sub', '#d-main']:
        pg.evaluate(f"document.querySelector('{sel}').scrollIntoView({{block:'center'}})"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('#d-sub').scrollIntoView({block:'start'})"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(out / f'{name}-sub.png'))
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(out / f'{name}.png'), full_page=True)
    pg.screenshot(path=str(out / f'{name}-top.png'))
    b.close()
    return info, errs
with sync_playwright() as p:
    for args in [dict(w=1280, h=900, name='desk-ref', wait=8), dict(w=1280, h=900, mode='pass', name='desk-pass', wait=16), dict(w=390, h=844, name='phone-ref', wait=8),
                 dict(w=390, h=844, mode='pass', name='phone-pass', wait=16, dark=True), dict(w=1280, h=900, lang='en', name='desk-en', wait=6, dark=True)]:
        info, errs = run(p, **{k: v for k, v in args.items()})
        print(args['name'], json.dumps(info, ensure_ascii=False)); print('  errors:', errs[:5])
