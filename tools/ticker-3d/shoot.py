import base64, json, sys
from playwright.sync_api import sync_playwright
poses = json.loads(sys.argv[1])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(); pg.on('console', lambda m: print('console', m.text)); pg.on('pageerror', lambda e: print('ERR', e))
    pg.goto('http://localhost:4410/render.html'); pg.wait_for_function('window.ready===true', timeout=60000)
    for name,(rx,ry,rz,pad) in poses.items():
        d=pg.evaluate(f'window.render("{name}",{rx},{ry},{rz},{pad})')
        open(f'out/{name}.png','wb').write(base64.b64decode(d.split(',')[1])); print('ok',name)
    b.close()
