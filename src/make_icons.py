# Render src/icon.svg to the PNG favicons (32 px and the 180 px apple-touch-icon) with headless Chrome.
import base64, pathlib
from playwright.sync_api import sync_playwright
here = pathlib.Path(__file__).parent
svg = (here / 'icon.svg').read_text()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for size, name in [(32, 'icon-32.png'), (180, 'icon-180.png'), (512, 'icon-512.png')]:
        pg = b.new_page(viewport={'width': size, 'height': size}, device_scale_factor=1)
        uri = 'data:image/svg+xml;base64,' + base64.b64encode(svg.encode()).decode()
        pg.set_content(f'<html><body style="margin:0;background:transparent"><img src="{uri}" width="{size}" height="{size}" style="display:block"></body></html>')
        pg.screenshot(path=str(here / name), omit_background=True, clip={'x': 0, 'y': 0, 'width': size, 'height': size})
        pg.close()
    b.close()
print('ok')
