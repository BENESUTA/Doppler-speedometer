# Build the single-file page: python3 src/build.py  ->  index.html in the repository root.
# The page, styles, engine and UI live in src/; math is written as [[M:latex]] (inline) or [[MD:latex]] (display).
import base64, json, pathlib, re, urllib.parse
import latex2mathml.converter as L

here = pathlib.Path(__file__).parent
root = here.parent
page = (here / 'page.html').read_text()
css = (here / 'style.css').read_text()
dsp = (here / 'dsp.js').read_text()
app = (here / 'app.js').read_text()
bench = here / 'bench.json'
app = app.replace('/*BENCH*/null', bench.read_text().strip() if bench.exists() else 'null')

svg = (here / 'icon.svg').read_text().strip()
b64 = lambda n: base64.b64encode((here / n).read_bytes()).decode()
icons = ('<link rel="icon" type="image/png" sizes="32x32" href="data:image/png;base64,' + b64('icon-32.png') + '">\n'
         '<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,' + urllib.parse.quote(svg, safe=" =:/'\"") + '">\n'
         '<link rel="apple-touch-icon" href="data:image/png;base64,' + b64('icon-180.png') + '">')

def math(m):
    disp = m.group(1) == 'MD'
    return L.convert(m.group(2), display='block' if disp else 'inline')
page = re.sub(r'\[\[(MD|M):(.+?)\]\]', math, page)
out = (page.replace('<!--ICONS-->', icons).replace('/*CSS*/', css)
           .replace('/*DSP*/', dsp).replace('/*APP*/', app))
assert '[[M' not in out and '/*CSS*/' not in out
(root / 'index.html').write_text(out)
print('index.html', len(out), 'bytes')
