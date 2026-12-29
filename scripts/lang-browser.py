"""FR2-01. Проверка реального HTML. Новый профиль, локальный адрес и синтетические ответы."""
import os, sys, json, hashlib, threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect

DOCS = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'docs'
VERSION=json.loads((DOCS/'release.json').read_text(encoding='utf8'))['appVersion']
expected6=['Выяснить, сможет ли друг найти кафе и прийти вовремя','Убедиться, что название города написано верно']
def check(page,n,lang):
    ans=page.locator('.pro-answers button')
    expect(ans).to_have_count(2)
    rows=ans.evaluate_all("""els=>els.map(e=>({text:e.textContent,attr:e.getAttribute('lang'),
        inherited:e.closest('[lang]').lang,ru:e.matches(':lang(ru)'),fr:e.matches(':lang(fr)')}))""")
    if n==6:assert [x['text'] for x in rows]==expected6
    for x in rows:
        assert x['inherited']==lang and x[lang] and not x['fr' if lang=='ru' else 'ru'],x
    return rows

def geometry(p):
    return p.locator('.pro-answers button').evaluate_all("""buttons=>buttons.map(b=>{
      let s=getComputedStyle(b),r=b.getBoundingClientRect()
      return [s.fontFamily,s.fontSize,s.lineHeight,r.left,r.top+scrollY,r.width,r.height]
    })""")

class Local(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw):super().__init__(*args,directory=str(DOCS),**kw)
    def log_message(self,*args):pass

def run(browser,base):
    prior=VERSION=='2.13.0'
    ctx=browser.new_context(service_workers='block',viewport={'width':390,'height':844})
    errors=[]
    ctx.on('weberror',lambda err:errors.append(str(err.error)))
    p=ctx.new_page()
    p.goto(base+'#intro-6')
    expect(p.locator('.pro-top')).to_contain_text('00.6')
    assert p.url.endswith('#intro-6')
    print('Chromium',browser.version,'·',VERSION,'· #intro-6')
    wrong=[]
    for n in [6,1,2,3,4,5,7,8]:
        if n!=6:p.goto(base+'#intro-'+str(n))
        expect(p.locator('.pro-top')).to_contain_text(f'00.{n} ')
        lang='fr' if n in (1,5) or (n==6 and prior) else 'ru'
        rows=check(p,n,lang)
        for x in rows:
            if ('ru' if any('А'<=c<='я' for c in x['text']) else 'fr')!=lang:wrong.append(n)
        print(f'00.{n}',json.dumps(rows,ensure_ascii=False))
    assert wrong==([6,6] if prior else [])
    p.goto(base+'#intro-6')
    expect(p.locator('.pro-top')).to_contain_text('00.6')
    assert p.evaluate('document.documentElement.lang')=='ru'
    sizes={}
    photos={}
    for width in (320,390,768,1440):
        p.set_viewport_size({'width':width,'height':860})
        for theme in ['light','dark']:
            if p.locator('html').get_attribute('data-theme')!=theme:p.locator('#sun').click()
            expect(p.locator('html')).to_have_attribute('data-theme',theme)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            sizes[str(width)+'-'+theme]=geometry(p)
            p.mouse.move(0,0)
            photos[str(width)+'-'+theme]=hashlib.sha256(p.locator('.pro-answers').screenshot(animations='disabled')).hexdigest()
    print('SHA-256 PNG',json.dumps(photos))
    print('Геометрия',json.dumps(sizes,ensure_ascii=False))
    p.get_by_role('button',name='Спрятать образцы и начать').click()
    expect(p.locator('.pro-sample').first).to_be_hidden()
    expect(p.locator('#pro-role')).to_be_visible()
    p.get_by_role('button',name='Вернуть образцы').click()
    expect(p.locator('#pro-role')).to_be_hidden()
    expect(p.locator('.pro-sample').first).to_be_visible()
    print('Скрытие образцов и возврат · PASS')
    assert not errors,errors
    ctx.close()
    print('Неверных языковых меток',len(wrong))
    if prior:return
    for first in (1,0):
        ctx=browser.new_context(service_workers='block',viewport={'width':390,'height':844})
        ctx.on('weberror',lambda err:errors.append(str(err.error)))
        p=ctx.new_page()
        p.goto(base+'#intro-6')
        expect(p.locator('.pro-top')).to_contain_text('00.6')
        assert p.url.endswith('#intro-6')
        assert all(x['attr']=='ru' for x in check(p,6,'ru'))
        assert p.evaluate("state.step===0 && !state.intro.answers[6]")
        opt=p.locator('.pro-answers button')
        result=p.locator('.pro-result')
        def observe(last,stage):
            expect(result).to_have_attribute('data-ok',str(last==0).lower())
            prefix='Первая попытка · выбор · ' if VERSION=='2.13.1' else 'Первая попытка · '
            expect(result).to_contain_text(prefix+('ошибка' if first else 'верно'))
            if VERSION!='2.13.1':
                expect(result).not_to_contain_text('выбор · выбор')
                if first!=last:expect(result).to_contain_text('Последний ответ — «'+expected6[last]+'»')
            expect(result).to_contain_text(expected6[first])
            expect(opt.nth(last)).to_have_attribute('aria-pressed','true')
            assert all(x['attr']=='ru' for x in check(p,6,'ru'))
            assert result.evaluate("e=>e.matches(':lang(ru)')")
            p.evaluate('progressBookStore.waiting()')
            data=p.evaluate('JSON.parse(localStorage.getItem(key)).data')
            assert data['step']==0 and data['intro']['position']==6
            assert not data['first'] and not data['done'] and not data['log210']
            record=data['intro']['answers']['6']
            assert record==dict(first=first,last=last,firstMode='choice',lastMode='choice')
            print(stage,record,'· оба варианта и разбор ru, журнал главы пуст')
        opt.first.focus()
        if first:p.keyboard.press('Tab')
        expect(opt.nth(first)).to_be_focused()
        p.keyboard.press('Enter')
        expect(result).to_be_focused()
        observe(first,'Tab → Enter' if first else 'Enter по правильному варианту')
        if first:
            p.keyboard.press('Shift+Tab')
            expect(opt.last).to_be_focused()
            p.keyboard.press('Shift+Tab')
            expect(opt.first).to_be_focused()
            p.keyboard.press('Space')
            expect(result).to_be_focused()
            observe(0,'Shift+Tab дважды → пробел')
        p.reload()
        expect(p.locator('.pro-top')).to_contain_text('00.6')
        assert p.url.endswith('#intro-6')
        observe(0,'После перезагрузки')
        def nav(title):
            btn=p.locator('nav').get_by_role('button',name=title)
            btn.focus()
            p.keyboard.press('Enter')
        nav('Дальше')
        expect(p.locator('.pro-top')).to_contain_text('00.7')
        nav('Назад')
        expect(p.locator('.pro-top')).to_contain_text('00.6')
        observe(0,'После 00.7 → 00.6')
        for n,j in [(7,1),(8,0)]:
            nav('Дальше')
            expect(p.locator('.pro-top')).to_contain_text('00.'+str(n))
            opt.nth(j).press('Enter')
            expect(result).to_have_attribute('data-ok','true')
        nav('Глава I')
        expect(p.locator('#main h1')).to_contain_text('Французский алфавит')
        for n in (2,3,4):
            nav('Дальше')
            assert p.evaluate('screen')==n
        p.locator('.choice').nth(1).press('Enter')
        p.evaluate('progressBookStore.waiting()')
        assert p.evaluate('state.step===4 && state.first[4]===1 && state.done[4]===1 && state.log210.length===1')
        assert p.evaluate('state.intro.answers[6].first')==first
        print('00.6 → 00.7 → 00.8 → глава I → с. 4 → /m/ · PASS')
        assert not errors,errors
        ctx.close()

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Local) as srv, sync_playwright() as pw:
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),headless=True,args=['--disable-dev-shm-usage'])
        try:run(browser,f'http://127.0.0.1:{srv.server_port}/')
        finally:
            browser.close()
            srv.shutdown()
