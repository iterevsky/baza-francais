"""Два окна, одна запись, миграция, отмена, отрицательные сценарии. Только localhost."""
import json, os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

def until(tab,expression,timeout=30000):
    # Не ослабляем CSP приложения для проверок Playwright после смены SW.
    import time
    end=time.monotonic()+timeout/1000
    while time.monotonic()<end:
        if tab.evaluate('()=>('+expression+')'):return
        tab.wait_for_timeout(100)
    raise AssertionError((expression,tab.locator('#offlineN').text_content()))

URL=os.getenv('URL','http://127.0.0.1:4173/baza-francais/')
assert urlparse(URL).hostname in ('127.0.0.1','localhost','::1')
errors=[]
def profile(b):
    ctx=b.new_context(service_workers='block',viewport={'width':390,'height':844})
    ctx.on('weberror',lambda e:errors.append(str(e.error)))
    return ctx
def tab(ctx):
    t=ctx.new_page()
    t.set_default_timeout(12000)
    t.set_default_navigation_timeout(110000)
    t.goto(URL)
    t.wait_for_selector('h1')
    return t
def flush(p):
    p.evaluate('progressBookStore.waiting()')
def record(p):
    flush(p)
    return p.evaluate('JSON.parse(localStorage.getItem(key)).data')
def assert_ok(p):
    flush(p)
    assert p.evaluate('memory'),p.locator('#storageNotice').inner_text()
    assert not errors,errors
def export(p,sel='.journal-tools button'):
    with p.expect_download() as info:
        p.locator(sel).first.click()
    return json.loads(Path(info.value.path()).read_text())
def restore(p,payload,accept=None):
    if accept is not None:p.once('dialog',lambda d:d.accept() if accept else d.dismiss())
    p.locator('#fileN').set_input_files(dict(name='test.json',mimeType='application/json',buffer=payload if isinstance(payload,bytes) else json.dumps(payload,ensure_ascii=False).encode()))
    if accept is not True:until(p,"document.getElementById('fileN').value===''")
def reset(p,scope):
    p.get_by_role('button',name='Сбросить прогресс',exact=True).first.click()
    p.locator('#resetScope').select_option(scope)
    p.locator('#resetYes').check()
def submit_reset(p):
    with p.expect_navigation(wait_until='load'):
        p.locator('#resetDo').click()
    assert_ok(p)
def run(b):
    ctx=profile(b)
    a=tab(ctx)
    a.get_by_role('button',name='Алфавит со звуком').first.click()
    for _ in range(3):a.get_by_role('button',name='Дальше').click()
    assert record(a)['step']==4
    q=tab(ctx)
    a.locator('.choice').nth(1).click()
    assert record(a)['first']['4']==1
    q.get_by_role('button',name='Продолжить').first.click()
    q.get_by_role('button',name='Назад').click()
    assert record(q)['step']==3
    a.reload()
    a.get_by_role('button',name='Продолжить').first.click()
    a.get_by_role('button',name='Дальше').click()
    d=record(a)
    assert d['step']==4 and d['first']==d['done']=={'4':1} and len(d['log210'])==1
    expect(a.locator('.choice').nth(1)).to_have_class('choice correct')
    print('FR-01  A /m/ → B продолжить, назад → A reload, продолжить, дальше',d['step'],d['first'],d['done'])
    q.evaluate("go('home')")
    a.evaluate('go(15)')
    flush(a)
    q.get_by_role('button',name='Продолжить').first.click()
    expect(q.locator('#written')).to_be_visible()
    assert record(q)['step']==15 and q.evaluate('screen')==15
    print('Старая кнопка «Продолжить» открывает актуальную закладку')
    # Состязание записей. Обе операции созданы до начала записи под одной блокировкой.
    a.evaluate('go(7)');q.evaluate('go(10)')
    a.get_by_role('button',name='Сравнить после попытки').click()
    flush(a);flush(q)
    a.evaluate("()=>{navigator.locks.request(key,()=>new Promise(r=>window.releaseTest=r))}")
    until(a,'!!window.releaseTest')
    a.locator('.choice').nth(2).click()
    q.locator('.choice').first.click()
    a.evaluate('window.releaseTest()')
    assert_ok(a);assert_ok(q)
    d=record(a)
    assert d['done']=={'4':1,'7':2,'10':0} and d['first']==d['done'] and len(d['log210'])==3,d['done']
    print('Две вкладки · независимые ответы под блокировкой и журнал',d['done'])
    a.evaluate('go(15)');q.evaluate('go(15)')
    a.locator('#written').fill('Lila lit.')
    assert record(a)['text']['15']=='Lila lit.'
    q.locator('#written').fill('Mila parle.')
    expect(q.locator('#storageNotice[data-danger]')).to_contain_text('не сохранён')
    assert record(q)['text']['15']=='Lila lit.'
    assert export(q,'#storageNotice button')['data']['text']['15']=='Mila parle.'
    q.evaluate('go(20);theme()')
    assert record(a)['step']==15
    print('Один черновик · вторая запись остановлена, обе версии извлекаются')
    q.reload()
    a.evaluate("go(4)");q.evaluate("go(4)")
    a.locator('.choice').first.click()
    assert record(a)['done']['4']==0
    q.locator('.choice').first.click()
    expect(q.locator('#storageNotice[data-danger]')).to_be_visible()
    assert record(q)['first']['4']==1 and len(record(q)['log210'])==4
    q.close()
    print('Одна попытка · сохранена первая, конфликт виден, дубль не попал в журнал')
    a.evaluate('go("pre1")')
    a.locator('.pro-answers button').first.click()
    a.locator('.pro-answers button').nth(1).click()
    a.evaluate('go(27)')
    a.evaluate("aidPageBook(27);go(15);showKey();palette(2);speed();go('stats')")
    a.locator('#sun').click()
    assert_ok(a)
    data=record(a)
    assert data['step']==15 and data['aid']['15'] and data['rounds']['27'] and data['intro']['answers']['1']['first']==0
    file=export(a)
    assert file['data']==data
    print('Экспорт · обе закладки, первое и последнее решения, журнал, черновик и помощь')
    for bad in [b'{',{},dict(format='baza.fr.N.v2',data={'step':4,'done':[]}),dict(format='baza.fr.N.v2',data={'step':4,'done':{'4':'сломано'}}),dict(file,sha256='0'*64),dict(file,data=dict(data,step=19))]:
        restore(a,bad)
        assert record(a)==data
    restore(a,file,False)
    assert record(a)==data
    print('Шесть испорченных или подменённых файлов + отмена импорта · данные не изменились')
    ctx.close()
    ctx=profile(b)
    a=tab(ctx)
    q=tab(ctx)
    assert record(a)['step']==0 and not record(a)['log210'] and not record(a)['seenPages']
    with a.expect_navigation(wait_until='load'):restore(a,file,True)
    assert record(a)==data,[(k,v,record(a).get(k)) for k,v in data.items() if record(a).get(k)!=v]
    expect(q.locator('#storageNotice[data-danger]')).to_be_visible()
    q.evaluate('go(4)')
    q.locator('.choice').first.click()
    q.evaluate('go(28);theme()')
    assert record(a)==data
    a.get_by_role('button',name='Продолжить · с. 15').first.click()
    expect(a.locator('#written')).to_have_value('Lila lit.')
    print('Чистый профиль · полное равенство данных, видимый черновик, старая вкладка после импорта изолирована')
    a.evaluate("localStorage.setItem('another-course','stay');localStorage.setItem('baza.fr.book.v2',JSON.stringify({step:5,done:{4:0}}))")
    a.evaluate("go('stats')")
    reset(a,'all')
    a.locator('#resetScope').select_option('1')
    expect(a.locator('#resetYes')).not_to_be_checked()
    expect(a.locator('#resetDo')).to_be_disabled()
    a.get_by_role('button',name='Отмена',exact=True).click()
    assert record(a)==data
    q.reload()
    q.evaluate('go(15)'); flush(q)
    reset(a,'1')
    assert export(a,'#resetBook .soft')['data']==data
    submit_reset(a)
    d=record(a)
    assert d['step']==1 and not d['first'] and not d['text'] and '4' not in d['done']
    assert d['intro']==data['intro'] and d['rounds']['27']==data['rounds']['27'] and len(d['log210'])==1,d['log210']
    q.locator('#written').fill('Ancien texte')
    q.evaluate('go(19);theme()')
    a.reload()
    assert record(a)==d
    print('Сброс I · смена области снимает согласие, отмена, копия, сохранены II и 00, прежняя вкладка не воскрешает данные')
    q.close()
    reset(a,'intro')
    submit_reset(a)
    d2=record(a)
    assert not d2['intro']['visited'] and not d2['intro']['answers'] and d2['rounds']==d['rounds']
    reset(a,'all')
    submit_reset(a)
    d3=record(a)
    assert d3['step']==0 and not d3['rounds'] and not d3['log210'] and not d3['seenPages'] and not d3['aid']
    for k in ['theme','slow','palette']:assert d3[k]==data[k]
    assert a.evaluate("localStorage.getItem('another-course')==='stay'&&JSON.parse(localStorage.getItem('baza.fr.book.v2')).step===5")
    print('Сброс 00 и всего курса · настройки, старый ключ и другой курс сохранены')
    q=tab(ctx)
    reset(a,'all')
    q.evaluate('go(4)')
    q.locator('.choice').nth(1).click()
    flush(q)
    a.locator('#resetDo').click()
    expect(a.locator('#storageNotice[data-danger]')).to_contain_text('замена',ignore_case=True)
    assert record(q)['done']['4']==1
    print('Пока открыто подтверждение журнал изменился · операция остановлена')
    a.close()
    q.evaluate('go(15)');flush(q)
    q.evaluate("()=>{navigator.locks.request(key,()=>new Promise(r=>window.releaseTest=r))}")
    until(q,'!!window.releaseTest')
    q.locator('#written').fill('Lila lit.')
    assert q.evaluate('Object.keys(localStorage).some(x=>x.startsWith(key+".pending."))')
    q.reload()
    until(q,"JSON.parse(localStorage.getItem(key)).data.text[15]==='Lila lit.'")
    assert_ok(q)
    print('Обрыв до захвата блокировки · отложенная запись применена при загрузке')
    q.evaluate("go(23)")
    q.locator('#own').fill("Lila lit.")
    q.locator('#own').press('Enter')
    expect(q.locator('#freeOut')).to_contain_text('замените')
    flush(q)
    q.reload()
    q.evaluate("go(23)")
    expect(q.locator('#freeOut')).to_contain_text('замените')
    q.locator('#own').fill('Mila lit.')
    q.locator('#own').press('Enter')
    assert record(q)['pair23']==['Lila lit.','Mila lit.']
    assert_ok(q)
    print('Страница 23 · после перезагрузки виден разбор и записывается замена имени')
    q.evaluate("go(15)");flush(q)
    cached=record(q)
    q.evaluate("""()=>{const orig=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){
        if(k.startsWith(key))throw new DOMException('полная память','QuotaExceededError')
        return orig.call(this,k,v)}}""")
    q.locator('#written').fill('Mila lit.')
    expect(q.locator('#storageNotice[data-danger]')).to_be_visible()
    assert record(q)==cached and export(q,'#storageNotice button')['data']['text']['15']=='Mila lit.'
    print('Отказ записи · показана ошибка, работа выгружается, предыдущее состояние цело')
    assert not errors, errors
    ctx.close()
if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--js-flags=--optimize-for-size'])
        print('Chromium',b.version)
        try:run(b)
        finally:b.close()
