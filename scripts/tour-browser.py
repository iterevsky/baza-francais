"""Отдельные технические переходы для сопоставимых кадров и проверки экскурсии."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse
import os,sys
dst=Path(os.environ.get('SHOTS','comparison'));dst.mkdir(exist_ok=True,parents=True)
url=os.getenv('URL','http://127.0.0.1:4173/baza-francais/')
before=os.getenv('BEFORE')
assert all(urlparse(u).hostname in ('localhost','127.0.0.1','::1') for u in (url,before) if u)
def compare(b,address,prefix):
    c=b.new_context(viewport={'width':390,'height':844},color_scheme='light',service_workers='block')
    t=c.new_page(); errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.goto(address,wait_until='domcontentloaded',timeout=150000)
    ev=t.evaluate; L=t.locator;t.set_default_timeout(70000)
    def screen(where,element=None):
        if element:L(element).first.evaluate("e=>e.scrollIntoView({block:'center'})")
        assert ev('document.documentElement.scrollWidth<=innerWidth+1'),where
        t.screenshot(path=dst/f'{prefix}-{w}-{where}.png')
    def scale(w,h,dark):
        t.set_viewport_size({'width':w,'height':h})
        ev("dark=>{if((document.documentElement.dataset.theme==='dark')!==dark)theme();scrollTo(0,0)}",dark)
    print(b.version,prefix,L('footer').inner_text().splitlines()[0])
    for w in [390,1440]:
        scale(w,844 if w<500 else 900,w>500);screen('home')
    if prefix=='after':
        for w,h in [(320,568),(390,844),(768,1024),(1440,900),(844,390)]:
            for dark in [False,True]:
                scale(w,h,dark);ev('progressBookStore.waiting()')
                start=ev('[JSON.stringify(state),localStorage.getItem(key),location.href,history.length]')
                L('.tour-invite').press('Enter')
                for step in range(7):
                    t.wait_for_timeout(65)
                    info=ev("""()=>{const a=document.querySelector('.tour-ring').getBoundingClientRect(),b=document.querySelector('.tour-card').getBoundingClientRect()
                      return [a.top,a.bottom,b.top,b.bottom,b.left,b.right,document.activeElement.matches('[data-next]'),document.querySelector('.tour-card').scrollWidth-document.querySelector('.tour-card').clientWidth]}""")
                    top,end,ct,cb,left,right,focus,dx=info
                    assert focus and dx<=1 and top>=-4 and end<=h+4 and (cb<top or end<ct) and cb<=h+1 and ct>=0 and left>=0 and right<=w,(w,h,dark,step,info)
                    if (w==390 and not dark or w==1440 and dark) and step in (0,2,3,5):screen('tour'+str(step+1))
                    if step==1:
                        t.keyboard.press('Tab');assert ev("document.activeElement.matches('[data-close]')")
                        t.keyboard.press('Shift+Tab');assert ev("document.activeElement.matches('[data-next]')")
                    if w==768:L('.tour-ring').click()
                    else:t.keyboard.press('Enter')
                assert not L('dialog[open]').count() and ev("document.activeElement.matches('.tour-invite')")
                assert start==ev('[JSON.stringify(state),localStorage.getItem(key),location.href,history.length]')
                print(w,h,dark,'Все 7 целей видны, фокус возвращён, история и данные совпадают')
        w=390;scale(w,844,False)
        ev('progressBookStore.waiting()')
        cuts=ev("""()=>{const snapshot=()=>JSON.stringify([state,localStorage.getItem(key),history.length,location.href])
          const orig=snapshot(),button=document.querySelector('.tour-invite')
          for(let i=0;i<7;i++){
            button.focus();button.click()
            for(let j=0;j<i;j++)document.querySelector('[data-next]').click()
            if(i>0){document.querySelector('[data-prev]').click();document.querySelector('[data-next]').click()}
            document.querySelector('[data-close]').click()
            if(orig!==snapshot()||document.activeElement!==button||document.querySelector('dialog[open]'))return i
          }return -1}""")
        assert cuts==-1,cuts
        print('Пропустить на каждом шаге, вернуться на шаг назад и снова вперёд — PASS')
        ev("go('practice')");screen('practice')
        L('[data-practice="15"]').click();L('#written').fill('Lila l')
        L('#helpLink').click();L('[data-tour]').click()
        for i in range(5):t.keyboard.press('Enter')
        t.keyboard.press('Escape')
        assert ev("document.activeElement.id==='helpLink' && screen===15 && state.step===0 && !state.log210.length")
        assert L('#written').input_value()=='Lila l'
        print('Прямой вход в задание, повтор из помощи, Esc, фокус и черновик — PASS')
    for n,kind,sel in [(3,'sound','.letters'),(4,'task','.paper'),(4,'ok','.note.ok'),(56,'grammar','.table24')]:
        if kind=='ok':L('.choice').nth(1).press('Enter')
        else:ev('n=>go(n)',n)
        if n==3:L('[onclick^="state.choice="]').nth(1).click()
        for w in [390,1440]:
            scale(w,844 if w<500 else 900,w>500)
            if kind=='ok':
                print('Фокус',w,ev("""()=>{let s=getComputedStyle(document.querySelector('.note.ok'));return [s.color,s.outlineColor,s.outlineWidth,s.backgroundColor]}"""))
            screen(kind,sel)
        print('Снимки',kind)
    if prefix=='after':
        for dark in [False,True]:
            scale(320,700,dark)
            for i in [0,1,2]:
                ev('i=>{palette(i);go(4)}',i)
                L('.choice').nth(1).press('Enter')
                assert ev("document.activeElement.matches('.note.ok[role=status]')")
                z=ev("""()=>{const node=document.activeElement;let s=getComputedStyle(node);
                 const rgb=x=>x.match(/[0-9.]+/g).slice(0,3).map(Number), lum=x=>rgb(x).map(c=>c/255).reduce((l,c,j)=>l+[.2126,.7152,.0722][j]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0)
                 const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05)
                 const paper=getComputedStyle(document.body).backgroundColor
                 const answer=[ratio(s.color,s.backgroundColor),ratio(s.outlineColor,paper),s.outlineWidth]
                 const areas=[1,3,4,6,12,15,43,56,57,213,612,'practice','work','stats'].filter(n=>{go(n);return document.documentElement.scrollWidth>innerWidth+1})
                 return [...answer,areas]}""")
                print('Тёмная',dark,'палитра',i,'контраст текста, фокуса, толщина и выход за границы',z)
                assert z[0]>=4.5 and z[1]>=3 and z[2]=='3px' and not z[3],z
    assert not errors,errors
    c.close();print(prefix,'PASS')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--disable-dev-shm-usage','--disable-gpu'])
    if before:compare(b,before,'before')
    if 'before-only' not in sys.argv:compare(b,url,'after')
    b.close()
