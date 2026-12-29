"""Проверка маршрута FR-06/07. В новом контексте Chromium, без сети за пределами локального сервера."""
import os
import re
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

url = os.environ.get('URL', 'http://127.0.0.1:4173/baza-francais/')
assert urlparse(url).hostname in ('127.0.0.1', 'localhost', '::1')
options = {'headless': True}
if os.environ.get('CHROME_BIN'):
    options['executable_path'] = os.environ['CHROME_BIN']


def check_width(page):
    sizes = page.evaluate('() => [document.documentElement.scrollWidth, innerWidth]')
    assert sizes[0] <= sizes[1] + 1, (page.locator('h1').inner_text(), sizes)


def active(page, selector):
    assert page.evaluate('s => document.activeElement.matches(s)', selector), selector


def saved(page):
    page.evaluate("progressBookStore.waiting()")
    return page.evaluate('JSON.parse(localStorage.getItem(key)).data')


def run(browser):
    errors, outside = [], []
    ctx = browser.new_context(viewport={'width': 320, 'height': 900}, color_scheme='light',
                              service_workers='block', permissions=['clipboard-read', 'clipboard-write'])

    def local_only(route):
        if urlparse(route.request.url).netloc == urlparse(url).netloc:
            route.continue_()
        else:
            outside.append(route.request.url)
            route.abort()

    ctx.route(re.compile(r"^https?://(?!" + re.escape(urlparse(url).netloc) + "/)"), local_only)
    page = ctx.new_page()
    page.set_default_timeout(15000)
    page.set_default_navigation_timeout(120000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_selector('h1')
    print('Chromium', browser.version, '·', page.locator('footer').inner_text().splitlines()[0])
    page.locator('#toc').click()
    assert page.locator('.contentsII').count() == 30
    assert page.locator('.contentsII details').count() == 121
    assert page.locator('.contentsII .journal').count() == 612
    assert page.locator('.pro-contents .pro-menu button').count() == 8
    assert page.locator('.contentsII[open]').count() == 0
    assert page.evaluate('document.documentElement.scrollHeight') < 5500
    print('Высота оглавления, 320 px ·', page.evaluate('document.documentElement.scrollHeight'))
    page.locator('.route-tools summary').click()
    tools = page.locator('.route-tools').inner_text()
    for label in ['Сбросить прогресс', 'Скачать копию', 'Восстановить']:
        assert label in tools
    page.locator('.roman-index summary').click()
    page.locator('.goto241 button').last.click()
    active(page, '.contentsII[open]>summary')
    assert 'XXX' in page.locator('.contentsII[open]>summary').inner_text()
    page.locator('.contentsII').first.locator('summary').first.click()
    assert page.locator('.contentsII[open]').count() == 1
    page.locator('.contentsII').first.locator('details summary').first.click()
    page.locator('.contentsII .journal').nth(3).click()
    assert 'Имя буквы' in page.locator('h1').inner_text()
    page.locator('main .choice').first.focus()
    page.keyboard.press('Enter')
    active(page, '.note.wrong[role=status]')
    assert 'гласного' in page.locator('.note.wrong').inner_text()
    page.keyboard.press('Shift+Tab')
    active(page, '.choice')
    page.keyboard.press('Enter')
    active(page, '.note.ok')
    page.keyboard.press('Tab')
    active(page, 'main summary, main button')
    data = saved(page)
    assert data['first']['4'] == 0 and data['done']['4'] == 1
    page.locator('main nav button').last.press('Enter')
    assert saved(page)['step'] == 5
    print('FR-06 · Enter, объяснение, Shift+Tab, исправление, Tab и переход — PASS')

    # Частное действие с изображением не должно двигать страницу, вызывать ИИ или менять ответ.
    page.locator('.pro-scene .pro-image').click()
    page.locator('.pro-gallery button').nth(1).click()
    assert page.locator('.pro-gallery img').get_attribute('src') == 'media/lit.webp'
    page.keyboard.press('Escape')
    assert saved(page)['step'] == 5
    page.evaluate('go(8)')
    field = page.locator('#ac-write-1')
    assert 'Mami' in page.locator('.ac-practice').inner_text()
    assert page.locator('.ac-check').is_disabled() and not page.locator('.ac-example').count()
    field.fill('Ma-mi')
    page.locator('.ac-check').click()
    assert not page.locator('.ac-example').count()
    page.locator('[onclick*="state.shown"]').first.press('Enter')
    active(page, '.choice')
    page.locator('.paper .choice').nth(1).press('Enter')
    page.locator('.ac-check').click()
    assert 'Дважды' in page.locator('.ac-example').inner_text()
    assert saved(page)['acDraft210']['1'] == 'Ma-mi'
    print('С. 5, 13 и 8 · галерея, новая задача и защита образца — PASS')

    page.evaluate('go(15)')
    page.locator('#written').fill('Lila li.')
    page.locator('#written').press('Enter')
    assert 'что слышно' in page.locator('#result').inner_text()
    page.locator('#written').fill('Lila lit.')
    page.locator('main form details').first.evaluate('el=>el.open=true')
    bookmark = saved(page)['lastPosition']
    page.locator('#toc').click()
    assert page.locator('.contentsII[open] details[open]').count() == 1
    search = page.locator('#topicSearch')
    for term, target in [('неопределенный артикль',41),('носовые гласные',73),('местоимения',47),
                         ('/m/',3),('/ɑ̃/',73),('Губы и язык',35),('спряжение',56),
                         ('урок 121',612),('стр. 600',600),('Смена маршрута',612)]:
        search.fill(term)
        assert page.locator(f'[data-topic="{target}"]').is_visible(), term
    search.fill('<img src=x onerror=alert(1)>')
    assert 'Ничего не найдено' in page.locator('#topicCount').inner_text()
    assert not page.locator('#topicResults *').count()
    search.fill('артикль')
    page.locator('#topicResults .link').click()
    assert page.locator('[data-topic]').count() > 10
    page.locator('#resetTopic').click()
    active(page, '#topicSearch')
    assert page.locator('.contentsII[open] details[open]').count() == 1
    search.fill('неопределённый артикль')
    page.locator('[data-topic="41"]').press('Enter')
    assert 'Два звука' in page.locator('h1').inner_text()
    page.locator('main nav button').last.click()
    assert 'Что знает собеседник' in page.locator('h1').inner_text()
    assert saved(page)['lastPosition'] == bookmark
    page.go_back()
    assert 'Два звука' in page.locator('h1').inner_text()
    page.go_back()
    assert search.input_value() == 'неопределённый артикль'
    page.go_forward()
    assert page.locator('.topic-view').is_visible()
    page.locator('.topic-view button').first.click()
    assert search.input_value() == 'неопределённый артикль'
    assert saved(page)['step'] == 15
    page.get_by_role('button', name='К закладке · с. 15').click()
    assert page.locator('#written').input_value() == 'Lila lit.'
    assert page.locator('main form details[open]').count() == 1
    page.reload(wait_until="domcontentloaded")
    page.get_by_role('button', name='Продолжить · с. 15').click()
    assert page.locator('#written').input_value() == 'Lila lit.'
    print('FR-07 · поиск, пустая выдача, история, просмотр, точный возврат и reload — PASS')

    page.locator('#toc').click()
    search.fill('43')
    page.locator('[data-topic="43"]').click()
    page.get_by_role('button', name='Учиться отсюда').click()
    assert saved(page)['step'] == 43
    assert not page.locator('.topic-view').count()
    page.locator('.book-ai summary').click()
    prompt = page.locator('#prompt')
    expect(prompt).to_have_value(re.compile('^Базыч'))
    assert 'артикл' in prompt.input_value()
    page.get_by_role('button', name='Базье · проверить рассуждение').click()
    question = prompt.input_value()
    assert question.startswith('Базье') and 'страница 43' in question
    assert 'Не давайте готового ответа' in question and 'похожую задачу' in question
    assert 'Lila lit.' not in question and 'une table' not in question
    assert not page.evaluate('!!queryII().e.aid')
    page.get_by_role('button', name='Скопировать вопрос').click()
    expect(page.locator('#msg')).to_contain_text('скопирован')
    assert page.evaluate('navigator.clipboard.readText()') == question
    assert not page.evaluate('queryII().e.first!==undefined || queryII().e.ok || !queryII().e.aid')
    page.evaluate('go(12)')
    page.locator('.book-ai summary').click()
    expect(prompt).not_to_have_value('')
    assert 'не угадывайте' in prompt.input_value() and 'Mila' not in prompt.input_value()
    assert not page.locator('.coach-options').count()
    assert not page.locator('#listentry').is_visible()
    print('Базыч и Базье · помощь по запросу, буфер обмена, без автопередачи и разглашения диктанта — PASS')

    page.evaluate('go("pre7")')
    page.locator('#toc').click()
    page.get_by_role('button', name='К введению', exact=False).first.click()
    assert page.url.endswith('#intro-7') and saved(page)['step'] == 12
    for width in [320,390,768,1440]:
        page.set_viewport_size({'width':width,'height':900})
        for theme in ['light','dark']:
            if page.locator('html').get_attribute('data-theme') != theme:
                page.locator('#sun').click()
            assert page.locator('html').get_attribute('data-theme') == theme
            page.locator('#toc').click()
            search.fill('')
            check_width(page)
            height = page.evaluate('document.documentElement.scrollHeight')
            search.fill('носовые гласные')
            check_width(page)
            page.locator('[data-topic="73"]').click()
            check_width(page)
            page.locator('.book-ai summary').click()
            check_width(page)
            assert saved(page)['step'] == 12
            print(f'{theme} · {width} px · оглавление {height} px · поиск, просмотр и запрос без выхода по ширине — PASS')
    # Моделирование увеличенного текста на узком окне. Проверяем и саму смену размера.
    page.set_viewport_size({'width':390,'height':844})
    page.evaluate("document.documentElement.style.fontSize='150%'")
    assert page.evaluate('parseFloat(getComputedStyle(document.documentElement).fontSize)>=24')
    for section in ['home','pre1','pre8',4,15,43]:
        page.evaluate('n=>go(n)',section)
        check_width(page)
    page.locator('#toc').click()
    search.fill('артикль')
    check_width(page)
    print('Увеличение корневого шрифта до 150% · обложка, 00.1 и 00.8, 4, 15, 43, оглавление и поиск — PASS')
    assert not outside and not errors, (outside, errors)
    assert not page.locator('#storageNotice[data-danger]').count()
    ctx.close()


if __name__ == '__main__':
    with sync_playwright() as w:
        b = w.chromium.launch(**options)
        try:
            run(b)
        finally:
            b.close()
