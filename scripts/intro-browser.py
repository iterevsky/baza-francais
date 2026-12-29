"""Самопроверка введения. Запускается на локальном сервере, только в чистых профилях."""
from os import getenv
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

URL = getenv('URL', 'http://127.0.0.1:4173/baza-francais/')
assert urlparse(URL).hostname in ('localhost', '127.0.0.1', '::1')
CHROME = getenv('CHROME_BIN')
KEYS = [1, 0, 1, 0, 1, 0, 1, 0]
AUDIO = {2:'Je regarde la photo.', 3:'lit', 4:'Tu parles ?'}

def choose(page, choice):
    page.locator('.pro-answers button').nth(choice).click()
    expect(page.locator('.pro-result')).to_be_focused()

def outcome(page, n, first, last, mode):
    result = page.locator('.pro-result')
    expect(result).to_have_attribute('data-ok', str(last==KEYS[n-1]).lower())
    expect(result).to_contain_text('Первая попытка')
    expect(page.locator('.pro-current small')).to_have_text('ответ верен' if last==KEYS[n-1] else 'повторите')
    expect(page.locator('.pro-answers button').nth(last)).to_have_attribute('aria-pressed','true')
    entry = page.evaluate('n=>state.intro.answers[n]',n)
    assert entry == dict(first=first,last=last,firstMode=mode,lastMode=mode), entry

def forward(page):
    page.locator('nav').get_by_role('button',name='Дальше').click()

def run(browser):
    errors = []
    ctx = browser.new_context(viewport={'width':390,'height':844}, service_workers='block')
    ctx.set_default_navigation_timeout(90000)
    ctx.on('weberror',lambda e:errors.append(str(e.error)))
    page = ctx.new_page()
    page.goto(URL)
    expect(page.locator('.pro-start .btn')).to_contain_text('Введение в язык')
    page.locator('.pro-start .btn').click()
    expect(page.locator('.pro-nav button')).to_have_count(8)
    # Неверная попытка, затем успешная. Обе видны после переходов и обновления.
    bad=page.locator('.pro-answers button').first
    bad.focus()
    page.keyboard.press('Enter')
    expect(page.locator('.pro-result')).to_be_focused()
    page.keyboard.press('Shift+Tab')
    expect(page.locator('.pro-answers button').last).to_be_focused()
    page.keyboard.press('Enter')
    expect(page.locator('.pro-result')).to_be_focused()
    forward(page)
    page.locator('nav').get_by_role('button',name='Назад').click()
    outcome(page,1,0,1,'choice')
    page.reload()
    outcome(page,1,0,1,'choice')
    print('00.1 · первая попытка и исправление после возврата и перезагрузки')
    forward(page)
    for n in range(2,9):
        assert page.url.endswith('#intro-'+str(n)),page.url
        expect(page.locator('.pro-top')).to_contain_text('00.'+str(n))
        assert page.evaluate('state.step===0')
        key=KEYS[n-1]
        probe=page.locator('.pro-test')
        expect(probe).to_have_attribute('data-probe',str(n-1))
        if n in AUDIO:
            button=probe.locator('.pro-answers button').first
            expect(button).to_be_disabled()
            expect(probe.locator('.pro-transcript')).to_have_count(0)
            # Попытка обойти disabled не должна выдать объяснение или создать ответ.
            button.evaluate('b=>firstSteps.answer(b,0)')
            assert page.evaluate('n=>!state.intro.answers[n]',n)
            expect(probe.locator('.pro-result')).to_be_empty()
            audio=probe.locator('[data-study-blind]')
            # Нажать и остановить в одном событии, включая самый короткий звук.
            audio.evaluate('b=>{b.click();halt()}')
            expect(button).to_be_disabled()
            assert page.evaluate('n=>!state.intro.heard[n]',n)
            audio.click()
            expect(page.locator('#now')).to_have_text('Аудирование')
            expect(button).to_be_enabled(timeout=8000)
            assert page.evaluate('n=>state.intro.heard[n]===true && audioTag.ended',n)
            expect(probe.locator('.pro-transcript')).to_have_count(0)
        if n==7:
            example=page.locator('.pro-compare')
            expect(example.locator('p')).to_be_hidden()
            example.locator('summary').click()
            expect(example.locator('p')).to_contain_text('Je voudrais un café.')
        choose(page,1-key)
        choose(page,key)
        outcome(page,n,1-key,key,'audio' if n in AUDIO else 'choice')
        print('00.'+str(n),'· проба, объяснение и коррекция'+(' · прерывание и воспроизведение' if n in AUDIO else ''))
        if n<8: forward(page)
    assert page.evaluate('Object.keys(state.done).length===0 && Object.keys(state.first).length===0')
    page.reload()
    outcome(page,8,1,0,'choice')
    page.go_back()
    expect(page.locator('.pro-top')).to_contain_text('00.7')
    page.go_forward()
    expect(page.locator('.pro-top')).to_contain_text('00.8')
    page.goto(URL+'#intro-6')
    expect(page.locator('.pro-top')).to_contain_text('00.6')
    page.goto(URL+'#intro-8')
    outcome(page,8,1,0,'choice')
    print('Назад и вперёд после обновления · ссылка на раздел в открытой вкладке')
    page.locator('nav').get_by_role('button',name='Глава I').click()
    assert page.evaluate('state.step===1')
    # Сохранение независимых закладок и черновика урока.
    page.evaluate('go(15)')
    page.locator('#written').first.fill('Lila lit.')
    page.get_by_role('button',name='На обложку',exact=True).first.click()
    page.get_by_role('button',name='Вернуться к введению · 00.8').click()
    expect(page.locator('.pro-test')).to_have_attribute('data-probe','7')
    page.get_by_role('button',name='Продолжить со стр. 15').click()
    expect(page.locator('#written').first).to_have_value('Lila lit.')
    page.reload()
    page.get_by_role('button',name='Вернуться к введению · 00.8').click()
    assert page.evaluate('state.step===15 && state.intro.position===8')
    print('Закладка 00.8 и черновик с. 15 сохранены отдельно')
    # Две страницы с разным состоянием в одном профиле, оба ответа должны сохраниться.
    other=ctx.new_page()
    other.goto(URL+'#intro-5')
    choose(page,1)
    choose(other,0)
    page.reload()
    assert page.evaluate("state.intro.answers[8].last===1 && state.intro.answers[5].last===0 && state.step===15")
    print('Вкладки · исправления разных ответов и основная позиция сохранились')
    ctx.close()
    ctx=browser.new_context(service_workers='block')
    ctx.set_default_navigation_timeout(90000)
    ctx.on('weberror',lambda e:errors.append(str(e.error)))
    page=ctx.new_page()
    page.goto(URL+'#intro-2')
    for n,t in AUDIO.items():
        probe=page.locator('.pro-test')
        expect(probe.locator('.pro-answers button').first).to_be_disabled()
        probe.locator('.pro-read').click()
        expect(probe.locator('.pro-transcript')).to_have_text(t)
        choose(page,KEYS[n-1])
        outcome(page,n,KEYS[n-1],KEYS[n-1],'text')
        assert page.evaluate('n=>!state.intro.heard[n]',n)
        probe.locator('[data-study-blind]').click()
        page.wait_for_function('n=>state.intro.heard[n]',arg=n,timeout=8000)
        choose(page,1-KEYS[n-1])
        outcome(page,n,KEYS[n-1],1-KEYS[n-1],'text')
        forward(page)
    page.reload()
    assert page.evaluate("Object.values(state.intro.answers).every(x=>x.firstMode==='text'&&x.lastMode==='text')")
    assert page.evaluate('!Object.keys(state.done).length && !Object.keys(state.heard).length && !state.log210.length')
    assert not errors,errors
    print('00.2–4 · явное чтение и последующий звук оставлены с текстовой опорой, без зачёта в главах')
    ctx.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=CHROME,headless=True)
        print('Chromium',browser.version)
        run(browser)
        browser.close()
