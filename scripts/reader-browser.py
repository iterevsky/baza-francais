"""Первое занятие от обложки. Управление только с экрана. Читаем состояние для сверки."""
import os,sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
url=os.getenv('URL','http://127.0.0.1:4173/baza-francais/')
assert urlparse(url).hostname in ['localhost','127.0.0.1','::1']
D=Path(os.getenv('OUT','route-images'))
D.mkdir(exist_ok=True,parents=True)

def run(b,w,theme):
    label=f'{w}-{theme}'
    ctx=b.new_context(viewport={'width':w,'height':844 if w<500 else 900},
        service_workers='block',is_mobile=w<500,has_touch=w<500,color_scheme=theme)
    t=ctx.new_page()
    t.set_default_navigation_timeout(120000)
    t.set_default_timeout(30000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.goto(url,wait_until='domcontentloaded')
    L=t.locator
    ev=t.evaluate
    def hit(s,k=0,enter=False):
        el=L(s).nth(k)
        if enter:el.press('Enter')
        elif w<500:el.tap()
        else:el.click()
    def check(n,image=None):
        pos=ev('''()=>[screen,document.documentElement.scrollWidth,innerWidth,state.step,
          document.querySelector('main h1')?.textContent, state.log210.length]''')
        print(label,n,*pos,flush=True)
        assert pos[0]==n and pos[1]<=pos[2]+1 and not errors,(pos,errors)
        if image and (label in ['390-light','1440-dark'] or image in ['09','04-ok']):
            t.screenshot(path=D/f'{label}-{image}.png')
    def saved():
        ev('progressBookStore.waiting()')
        return ev('[JSON.stringify(state),localStorage.getItem(key),location.href,history.length]')
    def hear(sel,i=0):
        hit(sel,i)
        t.wait_for_function('()=>audioTag.ended && audioTag.played.length>0')
    def further():hit('main nav button',-1)
    def center(s):L(s).first.evaluate("e=>e.scrollIntoView({block:'center'})")
    def return_home():hit('header .brand')
    check('home','00')
    hit('.pro-start .btn')
    for n,answer in enumerate([1,0,1,0,1,0,1,0],start=1):
        check('pre'+str(n),'intro' if n==1 else None)
        if n in [2,3,4]:
            assert L('.pro-answers button').first.is_disabled() and not L('.pro-transcript').count()
            hear('.pro-test [data-study-blind]')
            assert not L('.pro-transcript').count()
        hit('.pro-answers button',answer)
        assert L('.pro-result').get_attribute('data-ok')=='true'
        further()
    check(1,'01')
    assert ev('state.intro.position===8 && state.step===1 && Object.keys(state.intro.answers).length===8')
    for i in [0,12,8]:hear('.alphabet button',i)
    further();check(2)
    further();check(3)
    hit('button[onclick^="state.choice="]',1)
    hear("button[onclick^=\"play('M',\"]")
    hit('.companions summary');center('.companions')
    check(3,'03')
    further();check(4,'04')
    assert 'создают преграду' not in L('main').inner_text()
    hit('main .choice',0,True)
    assert L('.note.wrong').is_visible()
    center('.note.wrong')
    check(4,'04-miss')
    hit('main .choice',1,True)
    assert ev("""document.activeElement.matches('.note.ok') &&
        getComputedStyle(document.activeElement).outlineStyle==='solid' &&
        getComputedStyle(document.activeElement).outlineColor===getComputedStyle(document.activeElement).color""")
    assert ev("state.first[4]===0 && state.done[4]===1")
    center('.paper');check(4,'04-ok')
    further();check(5)
    hear('button[onclick^="selectPart"]',1)
    further();check(6)
    for a in 'ami':hit('button[onclick="edit(\''+a+'\')"]')
    hit('button[onclick="checkBuildWord()"]')
    assert ev("state.done[6]==='ami'")
    check(6,'06')
    for n,i in [(7,2),(8,1)]:
        further();check(n)
        hit('button[onclick*="state.shown"]')
        hit('.paper .choice',i)
        assert ev('state.done[screen]===keys[screen]')
    L('#ac-write-1').fill('Ma-mi');hit('.ac-check')
    assert 'Дважды' in L('.ac-example').inner_text()
    center('.ac-example');check(8,'08')
    further();check(9,'09')
    return_home();t.reload(wait_until='domcontentloaded')
    check('home','return')
    hit('.pro-mark .btn');check(9)
    hit('#practiceLink');check('practice','practice')
    hit('[data-practice="15"]');check(15)
    L('#written').fill('Lila li.')
    hit('#helpLink');prev=saved()
    hit('dialog [data-tour]');t.keyboard.press('Enter');t.keyboard.press('Escape')
    assert saved()==prev and L('#written').input_value()=='Lila li.' and ev('document.activeElement.id==="helpLink"')
    hit('main form .btn')
    assert 'что слышно' in L('#result').inner_text()
    center('#result');check(15,'15-miss')
    L('#written').fill('Lila lit.');hit('main form .btn')
    assert ev('state.done[15]===keys[15] && state.step===9')
    hit('.rehearsal button');hit('[data-practice="12"]');check(12)
    assert not L('#listentry').is_visible()
    hear('button[onclick^="hear(12"]')
    hit('button[onclick^="guess("]',ev('state.listens[12]'))
    assert ev('state.done[12]===keys[12] && state.step===9')
    hit('#studyLink');check(9)
    hit('#progressLink');check('stats','stats')
    hit('#toc');L('#topicSearch').fill('56')
    hit('[data-topic="56"]');check(56)
    hit('button[onclick^="swap24"]',1)
    assert 'tu parles' in L('main').inner_text().lower()
    center('.table24');check(56,'56')
    hit('#studyLink');check(9)
    assert ev('state.step===9 && state.intro.position===8') and not errors,errors
    print('PASS',label,'Сохранено попыток в основном журнале',ev('state.log210.length'))
    ctx.close()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--disable-dev-shm-usage','--disable-gpu'])
    print('Chromium',b.version)
    for arg in sys.argv[1:] or ['390-light','1440-dark','390-dark','1440-light']:
        w,theme=arg.split('-')
        run(b,int(w),theme)
    b.close()
