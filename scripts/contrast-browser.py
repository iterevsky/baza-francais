"""Чистый localhost, реальное аудио. python scripts/contrast-browser.py after ./measure [390 1440]"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import json, os, sys

url=os.getenv('URL','http://127.0.0.1:4173/baza-francais/')
assert urlparse(url).hostname in ('localhost','127.0.0.1','::1')
mode=sys.argv[1]
assert mode in ('before','after')
out=Path(sys.argv[2]); out.mkdir(exist_ok=True,parents=True)
widths=list(map(int,sys.argv[3:])) or [390,1440,320,768]
capture=os.getenv('PHOTOS','1')=='1'
js="""b=>{
 const s=getComputedStyle(b), c=getComputedStyle(b.parentElement), r=b.getBoundingClientRect()
 const hex=x=>'#'+x.match(/[0-9]+/g).slice(0,3).map(v=>(+v).toString(16).padStart(2,'0')).join('').toUpperCase()
 const edge=s.boxShadow.includes('inset')?s.boxShadow:s.backgroundColor
 return {ink:hex(s.color),fill:hex(s.backgroundColor),card:hex(c.backgroundColor),edge:hex(edge),
  shadow:s.boxShadow,focus:hex(s.outlineColor),outline:s.outline,offset:s.outlineOffset,decoration:s.textDecorationLine,
  focusVisible:b.matches(':focus-visible'),sounding:b.classList.contains('sounding'),playing:!audioTag.paused&&!audioTag.ended,
  label:b.innerText,icon:getComputedStyle(b.querySelector('svg')).display,size:parseFloat(s.fontSize),
  width:r.width,height:r.height,visible:[[.5,.5],[.25,.5],[.75,.5]].every(([x,y])=>b.contains(document.elementFromPoint(r.x+x*r.width,r.y+y*r.height))),
  fits:b.scrollWidth<=b.clientWidth+1 && b.scrollHeight<=b.clientHeight+1}
}"""
def luminance(c):
    rgb=[int(c[i:i+2],16)/255 for i in (1,3,5)]
    return sum(w*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for w,v in zip((.2126,.7152,.0722),rgb))
def ratio(a,b):
    x,y=sorted([luminance(a),luminance(b)])
    return (y+.05)/(x+.05)
def snapshot(target):
    d=target.evaluate(js)
    for a,b in [('ink','fill'),('fill','card'),('edge','card'),('focus','card')]:
        d[a+'_'+b]=ratio(d[a],d[b])
    return d
def passes(d):
    return d['ink_fill']>=4.5 and d['edge_card']>=3 and min(d['height'],d['width'])>=24 and d['fits'] and d['visible'] and d['size']>0 and 'Слушать' in d['label']
with sync_playwright() as pl:
    b=pl.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--disable-dev-shm-usage','--no-sandbox'])
    for w in widths:
        h={390:844,1440:900,320:700,768:1024}[w]
        ctx=b.new_context(viewport={'width':w,'height':h},service_workers='block',has_touch=w<=390,is_mobile=w<=390,reduced_motion='reduce')
        p=ctx.new_page(); errors=[]; p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url,timeout=90000); p.set_default_timeout(12000)
        version=p.locator('footer').inner_text().splitlines()[0]
        assert ('2.14.2' if mode=='after' else '2.14.1') in version,version
        records=[]
        for theme in ['dark','light']:
            for pal in [1,0,2]:
                key=f'{w}-{pal}-{theme}'
                def shot(name):
                    if capture and w in (390,1440) and (pal==1 or name=='rest'):
                        p.screenshot(path=out/f'{key}-{name}.png',timeout=5000)
                p.mouse.move(1,1)
                p.evaluate("""([i,t])=>{if(document.documentElement.dataset.theme!==t)theme();palette(i);go(14,true);root.blur();scrollTo(0,0)}""",[pal,theme])
                audio=p.locator('main .cell button.audio').first
                p.evaluate('()=>document.fonts.ready')
                if w==320:audio.evaluate("e=>e.scrollIntoView({block:'center'})")
                row={'width':w,'height':h,'theme':theme,'palette':pal,'version':version,'engine':b.version}
                assert p.evaluate('()=>[+document.documentElement.dataset.pal,document.documentElement.dataset.theme]')==[pal,theme]
                row['rest']=snapshot(audio);shot('rest')
                if w>390:
                    audio.hover();p.wait_for_timeout(230);row['hover']=snapshot(audio)
                    p.mouse.down();row['pressed']=snapshot(audio);p.mouse.move(1,1);p.mouse.up()
                p.locator('main .twice').first.focus()
                p.keyboard.press('Tab');p.keyboard.press('Shift+Tab');p.keyboard.press('Tab')
                row['focus']=snapshot(audio);shot('focus')
                assert row['focus']['focusVisible'] and row['focus']['focus_card']>=3 and row['focus']['visible'],row['focus']
                p.evaluate("()=>{window.started=0;audioTag.addEventListener('playing',()=>window.started++,{once:true})}")
                p.keyboard.press('Enter');p.wait_for_function('()=>window.started===1')
                row['play']=snapshot(audio);shot('play')
                assert audio.evaluate("e=>e.classList.contains('sounding')&&!audioTag.ended&&!audioTag.paused"),key
                p.wait_for_function("()=>audioTag.ended&&!document.querySelector('main .cell .sounding')")
                row['ended']=snapshot(audio)
                assert row['ended']['focusVisible'] and not row['ended']['sounding']
                if mode=='after':
                    for name in ('rest','focus','play','ended','hover','pressed'):
                        if name in row:assert passes(row[name]),(key,name,row[name])
                    assert row['play']['decoration']=='underline'
                if pal==1:
                    p.evaluate('()=>{go(31,true);root.blur()}')
                    line=p.locator('.s23-line').first
                    line.evaluate("e=>e.scrollIntoView({block:'center'})")
                    row['spell']=p.locator('.s23-line button.audio').evaluate_all("""els=>els.map(e=>({size:parseFloat(getComputedStyle(e).fontSize),label:e.innerText,fits:e.scrollWidth<=e.clientWidth+1,visible:e.getBoundingClientRect().right<=innerWidth}))""")
                    if mode=='after':assert all(m['fits'] and m['visible'] and m['size']>=14 for m in row['spell']),row
                    shot('spell')
                    if capture and w in (390,1440):
                        p.evaluate("()=>{go('pre2',true);root.blur()}")
                        a=p.locator('.pro-test button.audio').first
                        a.evaluate("e=>e.scrollIntoView({block:'center'})")
                        a.focus();p.keyboard.press('Enter')
                        p.wait_for_function('()=>!audioTag.paused&&audioTag.readyState>=3')
                        shot('intro');assert a.evaluate("e=>e.classList.contains('sounding')&&!audioTag.ended")
                        p.wait_for_function('()=>audioTag.ended')
                        p.evaluate("()=>{go(4,true);root.blur()}")
                        p.locator('main button.choice').first.press('Enter')
                        shot('miss')
                        p.locator('main button.choice').nth(1).press('Enter')
                        shot('correct')
                records.append(row)
                print(key,'text %.3f fill %.3f edge %.3f focus %.3f'%(row['rest']['ink_fill'],row['rest']['fill_card'],row['rest']['edge_card'],row['focus']['focus_card']),flush=True)
        if mode=='after':
            p.evaluate('()=>{go(14,true);root.blur()}')
            assert passes(snapshot(audio))
            mutation=p.add_style_tag(content='main .cell button.audio{box-shadow:none!important}')
            assert not passes(snapshot(audio)),'Пропущена потеря силуэта'
            mutation.evaluate('e=>e.remove()')
            assert passes(snapshot(audio))
            print(w,'negative control detected and restored')
        assert not errors,errors
        (out/f'{w}.json').write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding='utf-8')
        ctx.close()
    b.close()
