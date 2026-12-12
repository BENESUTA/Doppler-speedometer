# Microphone path (Chrome's fake microphone fed with a WAV), audio-file input, tone out, language switch, in-browser accuracy test.
import json, pathlib, subprocess
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent; url = (root / 'index.html').as_uri()
subprocess.run(['node', str(root / 'test' / 'make_wavs.js'), '/tmp'], check=True)
def page(p, extra=None, mode='ref'):
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] + (extra or []))
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, permissions=['microphone']); pg = ctx.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    pg.route('**/*', lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
    pg.add_init_script("try{localStorage.setItem('dsm-lang','ja');localStorage.setItem('dsm-mode','%s')}catch(e){}" % mode)
    pg.goto(url); pg.wait_for_timeout(800); return b, pg, errs
R = lambda pg: pg.evaluate("""() => { const q = id => document.getElementById(id).textContent; return { st: q('st'), vv: q('vv'), vs: q('vs'), cal: q('calmsg'), kf0: q('k-f0'), kx: q('k-x'), pv: q('pv'), pd: q('p-d'), pf0: q('p-f0'), mini: q('mini') } }""")
with sync_playwright() as p:
    # 1) microphone, reference mode: the recording is still for 6 s, then the source swings
    b, pg, errs = page(p, ['--use-file-for-fake-audio-capture=/tmp/move6.wav%noloop'])
    pg.click('label[for=src-mic]'); pg.click('#go'); pg.wait_for_timeout(1500)
    pg.click('#cal'); pg.wait_for_timeout(3000); r1 = R(pg); pg.wait_for_timeout(4000); r2 = R(pg)
    print('mic ref  after cal:', json.dumps(r1, ensure_ascii=False)); print('mic ref  moving   :', json.dumps(r2, ensure_ascii=False)); print('  errors', errs); b.close()
    # 2) microphone, pass-by mode
    b, pg, errs = page(p, ['--use-file-for-fake-audio-capture=/tmp/pass.wav%noloop'], mode='pass')
    pg.click('label[for=src-mic]'); pg.click('#go'); pg.wait_for_timeout(9000)
    print('mic pass:', json.dumps(R(pg), ensure_ascii=False)); print('  errors', errs); b.close()
    # 3) audio file, pass-by mode, then language switch and tone out
    b, pg, errs = page(p, mode='pass')
    pg.click('label[for=src-file]'); pg.set_input_files('#fi', '/tmp/pass.wav'); pg.wait_for_timeout(9000)
    print('file pass:', json.dumps(R(pg), ensure_ascii=False))
    pg.click('#lang'); pg.wait_for_timeout(500)
    print('english:', pg.evaluate("() => [document.querySelector('h1').textContent, document.getElementById('main-h').textContent, document.querySelector('label[for=mode-pass]').textContent, document.getElementById('ps').textContent, document.querySelector('#d-set summary h2').textContent]"))
    pg.evaluate("document.getElementById('d-tone').open = true"); pg.click('#o-go'); pg.wait_for_timeout(600)
    print('tone:', pg.evaluate("() => [document.getElementById('o-go').textContent, document.getElementById('o-now').textContent]")); pg.click('#o-go')
    print('  errors', errs); b.close()
    # 4) accuracy test in the browser
    b, pg, errs = page(p); pg.click('#go')
    pg.evaluate("document.getElementById('d-bench').open = true"); pg.click('#bt-go')
    pg.wait_for_function("() => !document.getElementById('bt-go').disabled", timeout=120000)
    print('bench:', pg.evaluate("() => document.getElementById('bt-msg').textContent"))
    print(pg.evaluate("() => [...document.querySelectorAll('#bt tbody tr')].map(r => r.textContent).join('\\n')"))
    print('  errors', errs); b.close()
