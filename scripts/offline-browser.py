"""Проверка SW в изолированных профилях Chromium, только 127.0.0.1.
Из каталога сборки запустите
python scripts/offline-browser.py --base ../base/docs --target docs --out ../proof/offline
Нужны Playwright для Python и Chromium. CHROME_BIN задаёт путь к браузеру.
Исходный сбой проверяет --mode before, старый обработчик на модели
обновления проверяет --mode oldpage. --mode quota и --mode update
используют готовую сборку. Исходный каталог остаётся без изменений.
"""
import os, argparse, json, hashlib, threading, time, shutil, subprocess
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from tempfile import TemporaryDirectory
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--base',type=Path,default=Path('base/docs'))
parser.add_argument('--target',type=Path,default=Path('book/docs'))
parser.add_argument('--out',type=Path,default=Path('proof/offline'))
parser.add_argument('--mode',default='all',choices=['all','before','quota','update','oldpage'])
options=parser.parse_args()
BASE=options.base.resolve(); CANDIDATE=options.target.resolve(); OUT=options.out.resolve()
OUT.mkdir(parents=True,exist_ok=True)
class Server(SimpleHTTPRequestHandler):
    root=BASE
    blocked=False
    rejected=[]
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(self.root),**kwargs)
    def do_GET(self):
        if Server.blocked:
            Server.rejected.append(self.path)
            return self.send_error(503)
        if 'If-Modified-Since' in self.headers: del self.headers['If-Modified-Since']
        if not self.path.startswith('/baza-francais/'):return self.send_error(404)
        self.path=self.path[len('/baza-francais'):]
        try:
            return super().do_GET()
        except (BrokenPipeError, ConnectionResetError):
            pass
    def end_headers(self):
        self.send_header('Cache-Control','no-cache')
        self.send_header('Permissions-Policy','microphone=(), camera=()')
        super().end_headers()
    def log_message(self,*args):pass

def log(*args):print(*args,flush=True)
def version(root):return json.loads((root/'release.json').read_text())['appVersion']
def swHash(root):return hashlib.sha256((root/'sw.js').read_bytes()).hexdigest()
def observe(label,**kwargs):
    global report
    report.append(dict(step=label,**kwargs))
    log(label,kwargs)
    (OUT/(scenario+'.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2))
def openPage(ctx):
    p=ctx.new_page()
    p.set_default_timeout(30000)
    p.set_default_navigation_timeout(180000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("""window.testSW=[];navigator.serviceWorker?.addEventListener('message',e=>{if(e.data.type==='PAGES_INSTALL_ERROR')window.testSW.push(e.data)})""")
    return p
def limit(session,quota):
    options={'origin':origin}
    if quota is not None:options['quotaSize']=quota
    session.send('Storage.overrideQuotaForOrigin',options)
    return session.send('Storage.getUsageAndQuota',{'origin':origin})
def status(p):return p.locator('#offlineN').inner_text()
def wait(p,exp,timeout=150):
    start=time.monotonic()
    while time.monotonic()-start<timeout:
        if p.evaluate('()=>('+exp+')'):return
        p.wait_for_timeout(200)
    raise AssertionError((exp,status(p),p.evaluate('window.testSW')))
def screenshot(p,name):
    p.locator('#offlineN').evaluate("e=>e.scrollIntoView({block:'center'})")
    p.wait_for_timeout(350)
    p.screenshot(path=str(OUT/(name+'.png')))
def read(p):
    p.evaluate('progressBookStore.waiting()')
    return p.evaluate('JSON.parse(localStorage.getItem(key)).data')
def setup(p):
    p.evaluate('go(4)')
    p.locator('.choice').nth(0).click()
    p.locator('.choice').nth(1).click()
    p.evaluate('go(15)')
    p.locator('#written').fill('Lila lit.')
    p.evaluate('showKey();palette(2);speed()')
    if p.evaluate('document.documentElement.dataset.theme')!='dark':p.locator('#sun').click()
    d=read(p)
    assert d['step']==15 and d['text']['15']=='Lila lit.' and d['first']['4']==0 and d['done']['4']==1
    assert d['aid']['15'] and d['palette']==2
    return d
def comparison(p,old):
    d=read(p)
    assert d==old,[k for k in set(d)|set(old) if d.get(k)!=old.get(k)]
    return hashlib.sha256(json.dumps(d,sort_keys=True).encode()).hexdigest()
def quota(ctx,root,before):
    Server.root=root
    p=openPage(ctx)
    session=ctx.new_cdp_session(p)
    obs=limit(session,32*1024*1024)
    observe('Квота Chromium через CDP',quota=obs['quota'],version=version(root),sw=swHash(root))
    p.goto(url)
    d=setup(p)
    expect(p.locator('#offlineN')).to_contain_text('Повторить попытку',timeout=180000)
    screenshot(p,scenario+'-error')
    observe('Отказ установки',status=status(p),swErrors=p.evaluate('window.testSW'),caches=p.evaluate('caches.keys()'),record=comparison(p,d))
    if before:
        assert 'Недостаточно места' in status(p) and 'копию прогресса' not in status(p)
        return
    checkQuota(p,d)
    limit(session,None)
    p.locator('#offlineN').get_by_role('button',name='Повторить попытку').click()
    onlineReady(p)
    observe('Повторная установка без удаления сайта',status=status(p),caches=p.evaluate('caches.keys()'),record=comparison(p,d))
    screenshot(p,'quota-recovery')
    # Потерян один банк. При исчерпанной квоте он должен быть доступен
    # из сети, а статус офлайн остаётся неполным до восстановления.
    path='sound-30.js'
    deleted=p.evaluate("""async path=>{
      const cache=await caches.open((await caches.keys()).find(k=>k.includes(':v2.14.0:')))
      return cache.delete(new URL(path,location.href))
    }""",path)
    assert deleted
    current=session.send('Storage.getUsageAndQuota',{'origin':origin})
    limits=limit(session,current['usage']+65536)
    p.locator('#offlineN button').click()
    expect(p.locator('#offlineN')).to_contain_text('Недостаточно места',timeout=150000)
    evidence=p.evaluate("""async path=>{
      const r=await fetch(path)
      const sum=await crypto.subtle.digest('SHA-256',await r.arrayBuffer())
      return {http:r.status,digest:Array.from(new Uint8Array(sum),x=>x.toString(16).padStart(2,'0')).join(''),stored:!!await caches.match(path)}
    }""",path)
    assert evidence['http']==200 and not evidence['stored'],evidence
    assert evidence['digest']==hashlib.sha256((root/path).read_bytes()).hexdigest()
    observe('Сеть работает при нехватке места для восстановления',file=path,quota=limits['quota'],status=status(p),record=comparison(p,d),**evidence)
    limit(session,None)
    p.locator('#offlineN').get_by_role('button',name='Повторить попытку').click()
    onlineReady(p)
    assert p.evaluate("path=>caches.match(path).then(Boolean)",path)
    observe('Пропущенный банк восстановлен',file=path,status=status(p),record=comparison(p,d))
    assert not errors,errors

def checkQuota(p,d):
    text=status(p)
    for hint in ['Недостаточно места','Не очищайте данные сайта','Скачать копию прогресса','интернет','Повторить попытку']:assert hint in text,text
    assert p.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth")
    btn=p.locator('#offlineN').get_by_role('button',name='Скачать копию прогресса')
    btn.focus()
    with p.expect_download() as downloaded:
        p.keyboard.press('Enter')
    data=json.loads(Path(downloaded.value.path()).read_text())
    assert data['format']=='baza.fr.N.v3' and data['data']==d
    assert data['sha256']==hashlib.sha256(json.dumps(data['data'],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
    observe('Скачанный файл тождественен всем данным прогресса',format=data['format'],integrity=data['sha256'],record=comparison(p,d))
def onlineReady(p):
    expect(p.locator('#offlineN')).to_contain_text('звук доступны офлайн',timeout=210000)
    wait(p,'!!navigator.serviceWorker.controller')

def exerciseOffline(ctx,p,d):
    Server.blocked=True
    ctx.set_offline(True)
    net=ctx.new_cdp_session(p)
    net.send('Network.enable')
    net.send('Network.overrideNetworkState',dict(offline=True,latency=0,downloadThroughput=0,uploadThroughput=0))
    response=p.reload(timeout=160000)
    assert response.from_service_worker and response.ok
    # Проверяем доступность незакэшированного файла. Сам по себе системный
    # признак navigator.onLine не доказывает связь с сервером.
    probe=p.evaluate("""async()=>{try{return (await fetch('./sw.js?probe=offline',{cache:'no-store'})).status}catch{return 'offline'}}""")
    assert probe in ['offline',503],probe
    expect(p.locator('footer')).to_contain_text('2.14.0')
    onlineReady(p)
    observe('Перезагрузка без сети, данные не изменились',status=status(p),record=comparison(p,d),online=p.evaluate('navigator.onLine'),server='503',probe=probe,servedByWorker=response.from_service_worker)
    p.evaluate('go(15)')
    expect(p.locator('#written')).to_have_value('Lila lit.')
    p.evaluate('go(5)')
    p.locator('#main button.audio').first.click()
    wait(p,'audioTag.ended && audioTag.currentTime>0 && !audioTag.error',25)
    observe('С. 5, полная запись офлайн',seconds=p.evaluate('audioTag.currentTime'))
    p.evaluate('go(600)')
    wait(p,'screen===600 && !!root.querySelector("h1")')
    p.screenshot(path=str(OUT/'chapter-30.png'))
    p.evaluate('play(audioBanksFR["sound-30.js"][0],null,()=>window.bankPlayed=audioTag.ended&&audioTag.currentTime>0)')
    wait(p,"window.bankPlayed===true && audioTag.src.startsWith('data:audio/flac')",70)
    observe('Первая загрузка главы XXX офлайн, FLAC до конца',seconds=p.evaluate('audioTag.currentTime'),page=p.evaluate('screen'),title=p.locator('main h1').inner_text())
    p.evaluate('go("pre2")')
    p.locator('.pro-test [data-study-blind]').click()
    wait(p,'state.intro.heard[2]===true',30)
    p.locator('.pro-test .pro-answers button').first.click()
    data=read(p)
    assert data['intro']['answers']['2']['firstMode']=='audio' and data['step']==600
    observe('00.2, звук и ответ без сети, закладка книги цела',firstMode='audio',page=data['step'],serverRejected=Server.rejected,record=comparison(p,data))
    Server.blocked=False
    net.send('Network.overrideNetworkState',dict(offline=False,latency=0,downloadThroughput=-1,uploadThroughput=-1))
    net.detach()
    ctx.set_offline(False)
    return data

def update(ctx):
    Server.root=BASE
    p=openPage(ctx)
    session=ctx.new_cdp_session(p)
    p.goto(url)
    d=setup(p)
    expect(p.locator('#offlineN')).to_contain_text('звук доступны офлайн',timeout=200000)
    wait(p,'!!navigator.serviceWorker.controller')
    active=p.evaluate('caches.keys()')
    observe('Исходный комплект 2.13.1',status=status(p),caches=active,record=comparison(p,d))
    space=session.send('Storage.getUsageAndQuota',{'origin':origin})
    obs=limit(session,space['usage']+8*1024*1024)
    observe('Свободно 8 МиБ по квоте CDP',usage=obs['usage'],quota=obs['quota'],candidateSW=swHash(CANDIDATE))
    Server.root=CANDIDATE
    p.locator('#offlineN button').click()
    expect(p.locator('#offlineN')).to_contain_text('Повторить попытку',timeout=180000)
    screenshot(p,scenario+'-error')
    observe('Нехватка места при смене версии',status=status(p),swErrors=p.evaluate('window.testSW'),caches=p.evaluate('caches.keys()'),record=comparison(p,d))
    if scenario=='oldpage':
        assert 'Недостаточно места' not in status(p)
        assert p.evaluate('window.testSW.some(e=>e.detail.includes("Недостаточно места"))')
        return
    assert active==p.evaluate('caches.keys()')
    assert 'Недостаточно места' in status(p) and 'не очищая данные сайта' in status(p)
    limit(session,None)
    p.locator('#offlineN').get_by_role('button',name='Повторить попытку').click()
    expect(p.locator('#offlineN')).to_contain_text('Обновление готово',timeout=210000)
    wait(p,"caches.keys().then(ks=>ks.some(k=>k.includes('v2.14.0')) && !ks.some(k=>k.includes('v2.13.1')))")
    observe('Смена контроллера после повтора на том же адресе',caches=p.evaluate('caches.keys()'),oldPage=p.locator('footer').inner_text()[:48],record=comparison(p,d))
    with p.expect_navigation(timeout=160000):
        p.locator('#offlineN button').click()
    onlineReady(p)
    expect(p.locator('footer')).to_contain_text('2.14.0')
    observe('Обновлённая книга и нетронутый журнал',status=status(p),record=comparison(p,d))
    newRecord=exerciseOffline(ctx,p,d)
    assert not errors,errors
    Server.root=BASE
    p.locator('#offlineN button').click()
    expect(p.locator('#offlineN')).to_contain_text('Обновление готово',timeout=210000)
    p.reload(timeout=160000)
    onlineReady(p)
    expect(p.locator('footer')).to_contain_text('2.13.1')
    observe('Откат к исходной версии на том же адресе',caches=p.evaluate('caches.keys()'),record=comparison(p,newRecord))
    assert not errors,errors


def simulateVersionChange(temp):
    """Временная имитация новой версии без изменения логики 2.13.1."""
    root=Path(temp)
    docs=root/'docs'
    shutil.copytree(BASE,docs)
    (root/'scripts').mkdir()
    shutil.copyfile(BASE.parent/'scripts/build.mjs',root/'scripts/build.mjs')
    for name in ['index.html','release.json','chapter.js','progress.js']:
        f=docs/name
        f.write_bytes(f.read_bytes().replace(b'2.13.1',b'2.14.0'))
    subprocess.run(['node','scripts/build.mjs'],cwd=root,check=True)
    return docs

if __name__=='__main__':
    assert version(BASE)=='2.13.1'
    with ThreadingHTTPServer(('127.0.0.1',0),Server) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        origin='http://127.0.0.1:%d'%server.server_port
        url=origin+'/baza-francais/'
        try:
            for scenario in ['before','oldpage','quota','update'] if options.mode=='all' else [options.mode]:
                errors=[];report=[]
                with TemporaryDirectory() as profile,TemporaryDirectory() as tmp:
                    CANDIDATE=simulateVersionChange(tmp) if scenario=='oldpage' else options.target.resolve()
                    ctx=pw.chromium.launch_persistent_context(profile,viewport={'width':390,'height':844},
                        is_mobile=True,has_touch=True,executable_path=os.getenv('CHROME_BIN'),
                        headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
                    try:
                        observe('Изолированный профиль',browser=ctx.browser.version,origin=origin)
                        if scenario=='before':quota(ctx,BASE,True)
                        else:
                            assert version(CANDIDATE)=='2.14.0'
                            if scenario=='quota':quota(ctx,CANDIDATE,False)
                            if scenario in ('update','oldpage'):update(ctx)
                        assert not errors,errors
                        observe('Сценарий завершён',scenario=scenario,status='PASS')
                    finally:ctx.close()
        finally:server.shutdown()
