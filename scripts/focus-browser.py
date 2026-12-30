"""FR2141-01. Запустите сервер книги, затем python scripts/focus-browser.py ../focus.json.
--quick ограничивает матрицу одной шириной и темой. Данные только временные.
"""
import argparse
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

args=argparse.ArgumentParser(description=__doc__)
args.add_argument('out',type=Path)
args.add_argument('--quick',action='store_true')
opt=args.parse_args()
url=os.environ.get('URL','http://127.0.0.1:4173/baza-francais/')
assert __debug__ and urlsplit(url).hostname in ('localhost','127.0.0.1','::1')
cases=[]
errors=[]
def record(name,**kw):
    cases.append(dict(case=name,**kw))
    opt.out.write_text(json.dumps(dict(engine=b.version,url=url,version=version,rows=cases,errors=errors),ensure_ascii=False,indent=2),encoding='utf-8')
    print('PASS',name,flush=True)

def enter_page():
    p.evaluate("""()=>{go(14,true)
      window.mila=root.querySelectorAll('.cell .audio')[0]
      window.lit=root.querySelectorAll('.cell .audio')[1]
      window.stopButton=[...document.querySelectorAll('#dock button')].find(e=>e.textContent.trim()==='Стоп')
      window.events=[]
    }""")
    p.locator('main .twice').first.focus()
    press('Tab')
    assert p.evaluate('()=>document.activeElement===mila')

def start(which='mila',key='Enter'):
    assert p.evaluate('x=>document.activeElement===window[x]',which)
    press(key)
    p.wait_for_function('x=>playing===window[x] && !audioTag.paused && audioTag.currentTime>0 && !audioTag.ended',arg=which)

def observe():
    return p.evaluate("""()=>{
        const e=document.activeElement,r=e.getBoundingClientRect(),s=getComputedStyle(e)
        return {active:e===mila?'Mila':e===lit?'lit':e.classList.contains('twice')?'repeat':e.getAttribute('aria-label')||e.tagName,
         keyboard:e.matches(':focus-visible'),ring:s.outline,width:parseFloat(s.outlineWidth),
         shown:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
         stopped:audioTag.paused && playing===null && document.getElementById('dock').hidden && !root.querySelector('.sounding'),
         ended:audioTag.ended,events:window.events.slice()}
    }""")

def check_stop(key,full_tab=False):
    tabs=0
    if full_tab:
        # Маршрут зависит от доступности автономной копии. Проверяем саму кнопку.
        while not p.evaluate('()=>document.activeElement===stopButton'):
            assert tabs<32,'Не достигнута кнопка Стоп'
            press('Tab');tabs+=1
    else:stop.focus()
    assert p.evaluate('()=>document.activeElement===stopButton && !audioTag.paused')
    if key=='click':stop.click()
    else:press(key)
    now=observe()
    p.wait_for_timeout(300)
    stable=observe()
    return dict(tabs=tabs,action=key,immediate=now,settled=stable)

def returned(d,target='Mila'):
    return all(s['active']==target and s['stopped'] and not s['ended'] and s['shown']
               and (d['action']=='click' or (s['keyboard'] and s['width']>=3)) for s in [d['immediate'],d['settled']])

def move(key,expected):
    press(key)
    v=observe()
    assert v['active']==expected and v['keyboard'],(key,v)
    return v['active']

def other_cases():
    enter_page()
    start()
    press('Tab')
    start('lit')
    second=check_stop('Enter')
    assert returned(second,'lit'),second
    assert second['settled']['events']==['playing','playing']
    back=move('Shift+Tab','Mila')
    record('switch',**second,back=back,forward=move('Tab','lit'))

    enter_page();start()
    by_click=check_stop('click')
    assert returned(by_click),by_click
    record('pointer-stop',**by_click)

    enter_page();start()
    p.wait_for_function('()=>audioTag.ended && playing===null')
    end=observe()
    assert end['active']=='Mila' and end['keyboard'] and end['events']==['playing','ended']
    record('natural-end',**end)

    enter_page();start()
    move('Tab','lit')
    p.wait_for_function('()=>audioTag.ended && playing===null')
    assert observe()['active']=='lit'
    record('end-with-focus-elsewhere',**observe())

    enter_page()
    p.locator('main .twice').first.press('Enter');move('Tab','Mila')
    start()
    p.wait_for_function('()=>audioTag.ended && playing===mila && repeatMode')
    stop.focus();press('Enter');p.wait_for_timeout(1300)
    gap=observe()
    assert gap['active']=='Mila' and gap['keyboard'] and gap['stopped'] and gap['events']==['playing','ended'],gap
    record('cancel-repeat-gap',**gap)

    start()
    # Первые два события остались от прерванного повтора. Событие №4 —
    # конец первой записи. Только №5 доказывает, что второй дубль уже играет.
    p.wait_for_function("()=>window.events.length===5 && window.events[4]==='playing' && !audioTag.paused && audioTag.currentTime>0")
    again=check_stop('Space')
    p.wait_for_timeout(800)
    assert returned(again) and observe()['events']==['playing','ended','playing','ended','playing']
    record('cancel-second-play',**again)
    p.evaluate('()=>window.events=[]')
    start()
    p.wait_for_function('()=>audioTag.ended && playing===null')
    double=observe()
    assert double['events']==['playing','ended']*2 and double['active']=='Mila'
    record('full-double-play',**double)
    p.locator('main .twice').first.press('Enter')
    assert not p.evaluate('repeatMode')

    enter_page();start()
    p.evaluate('()=>{window.oldFocus=0;mila.onfocus=()=>window.oldFocus++}')
    p.locator('main button.btn[onclick="go(15)"]').press('Enter')
    p.wait_for_timeout(1100)
    nav=p.evaluate("""()=>({page:screen,priorReceivedFocus:window.oldFocus,disconnected:!mila.isConnected,
        audioOff:audioTag.paused && !playing && document.getElementById('dock').hidden,events:window.events,
        active:document.activeElement.tagName,inNewPage:root.contains(document.activeElement)})""")
    assert nav['page']==15 and nav['disconnected'] and nav['audioOff'] and nav['inNewPage'] and not nav['priorReceivedFocus'] and nav['events']==['playing'],nav
    record('page-transition',**nav)

    enter_page();start()
    p.evaluate('()=>mila.remove()')
    gone=check_stop('Enter')
    assert gone['settled']['stopped'] and gone['settled']['active'] not in ('Mila','lit')
    record('removed-source',**gone)

    # Временное возвращение старого обработчика только в тестовой вкладке.
    enter_page()
    p.evaluate("""()=>{window.savedCommand=stopButton.onclick;stopButton.onclick=()=>halt()}""")
    start()
    old=check_stop('Enter')
    press('Tab');nxt=observe()['active']
    assert not returned(old) and old['settled']['active']=='BODY' and nxt=='На обложку',(old,nxt)
    p.evaluate('()=>{stopButton.onclick=window.savedCommand}')
    enter_page();start()
    restored=check_stop('Enter')
    assert returned(restored)
    record('negative-control',old=old,next=nxt,restored=restored)

with sync_playwright() as pl:
    b=pl.chromium.launch(executable_path=os.environ.get('CHROME_BIN'),args=['--disable-dev-shm-usage','--no-sandbox'])
    for width,height in ([(390,844)] if opt.quick else [(390,844),(1440,900),(320,700),(768,1024)]):
        p=b.new_page(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500,
                     service_workers='block',color_scheme='dark')
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url,timeout=90000)
        p.set_default_timeout(12000)
        version=p.locator('footer').inner_text().splitlines()[0]
        p.evaluate("""()=>{window.events=[];for(const k of ['playing','ended'])audioTag.addEventListener(k,()=>window.events.push(k))}""")
        stop=p.locator('#dock').get_by_role('button',name='Стоп',exact=True)
        press=p.keyboard.press
        for theme in (['dark'] if opt.quick else ['dark','light']):
            for pal in ([1] if opt.quick else [1,0,2]):
                p.evaluate("([t,i])=>{if(document.documentElement.dataset.theme!==t)theme();palette(i)}",[theme,pal])
                enter_page()
                start()
                key='Enter' if theme=='dark' else 'Space'
                result=check_stop(key,full_tab=(pal==1))
                assert returned(result) and result['settled']['events']==['playing'],result
                path=[move('Tab','lit'),move('Shift+Tab','Mila'),move('Shift+Tab','repeat'),move('Tab','Mila')]
                assert observe()['events']==['playing']
                record(f'{width}-{theme}-{pal}',**result,path=path)
        if width==390:other_cases()
        p.close()
    b.close()
assert not errors,errors
print(len(cases),'PASS')
