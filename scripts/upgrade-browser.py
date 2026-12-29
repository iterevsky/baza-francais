"""Проверка обновления на одном адресе. BASE_DOCS указывает на docs версии 2.12.1."""
from pathlib import Path
import os, json, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect

def until(tab,expression,timeout=30000):
    # Не ослабляем CSP приложения для проверок Playwright после смены SW.
    import time
    end=time.monotonic()+timeout/1000
    nextNote=time.monotonic()+12
    while time.monotonic()<end:
        if time.monotonic()>=nextNote:
            print('Ожидание',expression[:25],tab.locator('#offlineN').text_content(),tab.evaluate('window.swErrors'))
            nextNote=time.monotonic()+12
        if tab.evaluate('()=>('+expression+')'):return
        tab.wait_for_timeout(100)
    raise AssertionError((expression,tab.locator('#offlineN').text_content()))

CURRENT = Path(__file__).resolve().parents[1] / 'docs'
OLD = Path(os.environ['BASE_DOCS']).resolve()
assert json.loads((OLD/'release.json').read_text(encoding='utf8'))['appVersion']=='2.12.1'
assert json.loads((CURRENT/'release.json').read_text(encoding='utf8'))['appVersion']=='2.13.1'
class Handler(SimpleHTTPRequestHandler):
    source = OLD
    def __init__(self,*a,**kw):
        super().__init__(*a,directory=str(self.source),**kw)
    def do_GET(self):
        # При распаковке у обеих версий может быть одинаковая дата. Для смены
        # выпуска без ETag отдаём реальные байты, исключая ложный 304 по mtime.
        if 'If-Modified-Since' in self.headers:
            del self.headers['If-Modified-Since']
        if self.path.endswith('/sw.js'):
            print('Сервер отдаёт sw.js',json.loads((Path(self.directory)/'release.json').read_text(encoding='utf8'))['appVersion'])
        if self.path.startswith('/baza-francais/'):
            self.path=self.path[len('/baza-francais'):]
            return super().do_GET()
        self.send_error(404)
    def end_headers(self):
        self.send_header('Cache-Control','no-cache')
        super().end_headers()
    def log_message(self, *args):
        pass

def read(p):
    return p.evaluate("JSON.parse(localStorage.getItem('baza.fr.book.v3')).data")

def run(pw,directory):
    # В приватных контекстах три подряд установки по 116 МБ могут исчерпать квоту.
    # Используем только отдельный временный профиль с обычной дисковой квотой.
    def launch():
        return pw.chromium.launch_persistent_context(directory,viewport={'width':390,'height':844},
            executable_path=os.getenv('CHROME_BIN'),headless=True,
            args=['--no-sandbox','--disable-dev-shm-usage','--js-flags=--optimize-for-size'])
    ctx=launch()
    print('Chromium',ctx.browser.version)
    errors=[]
    ctx.on('weberror',lambda err:errors.append(str(err.error)))
    p=ctx.new_page()
    host='http://127.0.0.1:%d/baza-francais/'%server.server_port
    p.goto(host, timeout=110000)
    expect(p.locator('footer')).to_contain_text('2.12.1')
    expect(p.locator('#offlineN')).to_contain_text('звук доступны офлайн',timeout=150000)
    until(p,'!!navigator.serviceWorker.controller')
    print('2.12.1 · исходный кэш готов')
    p.evaluate('go(4)')
    p.locator('.choice').nth(0).click()
    p.locator('.choice').nth(1).click()
    p.evaluate('go(15)')
    p.locator('#written').fill('Lila lit.')
    p.evaluate('showKey();palette(2);speed()')
    if p.evaluate('document.documentElement.dataset.theme')!='dark': p.locator('#sun').click()
    with p.expect_download() as event:
        p.evaluate('copyFile()')
    old=json.loads(Path(event.value.path()).read_text(encoding='utf8'))
    assert old['format']=='baza.fr.N.v2'
    assert old['data']['first']['4']==0 and old['data']['done']['4']==1 and old['data']['aid']['15']
    print('2.12.1 · подлинный экспорт v2 после двух попыток, подсказки и ввода')
    Handler.source=CURRENT
    p.evaluate("navigator.serviceWorker.addEventListener('message',e=>{if(e.data.type==='PAGES_INSTALL_ERROR') window.swErrors=e.data})")
    p.evaluate("navigator.serviceWorker.addEventListener('controllerchange',()=>window.swChanged=true,{once:true})")
    p.get_by_role('button',name='Проверить обновление',exact=True).click()
    until(p,"!!window.swChanged",timeout=150000)
    expect(p.locator("#offlineN")).to_contain_text("Обновление готово",timeout=45000)
    until(p,"caches.keys().then(ks=>ks.some(k=>k.includes('v2.13.1')) && !ks.some(k=>k.includes('v2.12.1')))",timeout=150000)
    print('SW · новый контроллер активировался, прежняя страница открыта')
    q=ctx.new_page()
    q.goto(host,timeout=110000)
    expect(q.locator('footer')).to_contain_text('2.13.1')
    expect(q.locator('#offlineN')).to_contain_text('звук доступны офлайн',timeout=100000)
    loaded=read(q)
    assert q.evaluate("memory") and loaded['step']==15
    for k in ['theme','palette','slow','log210','first','done','text','aid','schedule23','seenPages']:
        assert loaded[k]==old['data'][k],k
    assert p.evaluate("JSON.parse(localStorage.getItem('baza.fr.book.v2'))")==old['data']
    q.get_by_role('button',name='Продолжить · с. 15').first.click()
    expect(q.locator('#written')).to_have_value('Lila lit.')
    q.locator('#written').fill('Mila parle.')
    q.evaluate('progressBookStore.waiting()')
    p.evaluate('go(3)')
    assert p.evaluate("JSON.parse(localStorage.getItem('baza.fr.book.v2')).step")==3
    assert read(q)['step']==15 and read(q)['text']['15']=='Mila parle.'
    print('Обновление SW на том же адресе · миграция настроек, закладки, журнала и планов + активная вкладка со старым кодом')
    p.close()
    ctx.set_offline(True)
    q.reload(timeout=90000)
    expect(q.locator('footer')).to_contain_text('2.13.1')
    q.evaluate('go(5)')
    q.locator('#main button.audio').first.click()
    until(q,'audioTag.ended && audioTag.currentTime>0 && !audioTag.error',timeout=12000)
    print('Офлайн · стр. 5',q.evaluate('({readyState:audioTag.readyState,seconds:audioTag.currentTime})'))
    q.evaluate('go(600)')
    assert q.evaluate('screen===600 && !!root.querySelector("h1")')
    assert q.evaluate("typeof clips[recordings[audioBanksFR['sound-30.js'][0]]]==='object'")
    q.evaluate("play(audioBanksFR['sound-30.js'][0], null, ()=>window.bankPlayed=audioTag.ended&&audioTag.currentTime>0)")
    until(q,"window.bankPlayed===true && audioTag.src.startsWith('data:audio/flac')",timeout=45000)
    print('Офлайн · первая загрузка главы XXX, FLAC',q.evaluate('audioTag.currentTime'))
    q.evaluate('go("pre2")')
    q.locator('.pro-test [data-study-blind]').click()
    until(q,'state.intro.heard[2]===true')
    q.locator('.pro-test .pro-answers button').first.click()
    q.evaluate('progressBookStore.waiting()')
    assert read(q)['intro']['answers']['2']['firstMode']=='audio'
    assert read(q)['step']==600
    print('Офлайн · с. 600, 00.2 до конца и ответ с собственной закладкой')
    # Вернуть оригинал на том же адресе. Разные версии видят свои журналы.
    beforeRollback=read(q)
    ctx.set_offline(False)
    ctx.close()
    ctx=launch()
    ctx.on('weberror',lambda err:errors.append(str(err.error)))
    q=ctx.new_page()
    q.goto(host,timeout=90000)
    assert read(q)==beforeRollback
    print('Повторный запуск на том же профиле · данные v3 совпали')
    expect(q.locator('#offlineN')).to_contain_text('звук доступны офлайн',timeout=90000)
    q.evaluate("navigator.serviceWorker.addEventListener('message',e=>{if(e.data.type==='PAGES_INSTALL_ERROR') window.swErrors=e.data})")
    Handler.source=OLD
    q.evaluate("navigator.serviceWorker.addEventListener('controllerchange',()=>window.oldActive=true,{once:true})")
    q.get_by_role('button',name='Проверить обновление',exact=True).click()
    until(q,'!!window.oldActive',timeout=150000)
    print('Активирован предыдущий контроллер')
    q.reload(timeout=150000)
    expect(q.locator('footer')).to_contain_text('2.12.1')
    expect(q.locator('#offlineN')).to_contain_text('звук доступны офлайн',timeout=150000)
    assert q.evaluate('state.step===3 && state.first[4]===0 && state.done[4]===1')
    assert read(q)==beforeRollback
    print('Откат SW на том же адресе · 2.12.1 видит свою закладку и две попытки, v3 остался без изменений')
    assert not errors,errors
    ctx.close()
    Handler.source=CURRENT
    # Старая выгрузка действительно из браузера, а не вручную составленный образец.
    b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    fresh=b.new_context(service_workers='block')
    t=fresh.new_page()
    t.goto(host,timeout=90000)
    t.once('dialog',lambda d:d.accept())
    with t.expect_navigation(timeout=90000):
        t.locator('#fileN').set_input_files(dict(name='v2.json',mimeType='application/json',buffer=json.dumps(old).encode()))
    assert read(t)['log210']==old['data']['log210']
    assert read(t)['text']['15']=='Lila lit.' and read(t)['first']['4']==0
    print('Чистый профиль · импорт выгрузки 2.12.1 в 2.13.1 прошёл')
    fresh.close()
    b.close()
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        from tempfile import TemporaryDirectory
        try:
            with TemporaryDirectory() as directory:
                run(pw,directory)
        finally:
            server.shutdown()
