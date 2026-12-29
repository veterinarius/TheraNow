import sys
from playwright.sync_api import sync_playwright
src,out,size=sys.argv[1],sys.argv[2],int(sys.argv[3])
svg=open(src).read()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome'); pg=b.new_page(viewport={'width':size,'height':size})
    pg.set_content(f'<style>html,body{{margin:0}}svg{{width:{size}px;height:{size}px;display:block}}</style>{svg}')
    pg.screenshot(path=out,clip={'x':0,'y':0,'width':size,'height':size}); b.close()
