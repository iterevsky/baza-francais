"""Карта структуры уроков. Пишет CSV в stdout, краткое резюме — в stderr."""
import csv
import os
import sys
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

url = os.environ.get('URL', 'http://127.0.0.1:4173/baza-francais/')
assert urlparse(url).hostname in ('127.0.0.1', 'localhost', '::1')

# Используется настоящий переход книги без добавления 612 записей в историю.
# Не нажимаем ответы и не записываем в журнал вымышленные учебные результаты.
visit = r"""u => {
  const a=starts[u], b=starts[u+1]-1, checks=[], help=[], materials=[], overflow=[]
  for(let n=a; n<=b; n++){
    go(n,true)
    const h=root.querySelector('h1')
    const nav=root.querySelectorAll('nav button')
    if(!h || h.textContent.trim()!==title[n].trim() || screen!==n ||
       !root.querySelector('.unitline')?.innerText.includes('стр. '+n+' / '+last24) &&
       !root.querySelector('.unitline')?.innerText.includes('СТР. '+n+' / '+last24) ||
       nav.length<2 || n<last24 && nav[1].getAttribute('onclick')!=='go('+(n+1)+')' ||
       n>1 && nav[0].getAttribute('onclick')!=='go('+(n-1)+')')
       throw Error('Проверьте заголовок и переходы на стр. '+n)
    if(document.documentElement.scrollWidth>innerWidth+1)overflow.push(n)
    if(root.querySelector('.coach-options'))help.push(n)
    if(tasks.includes(n))checks.push(n)
    if(n<=52 ? [1,2,3,5,9,10,13,14,17,18,19,24,25,26,30,31,35,38,40,41,42,44,47,48].includes(n)
       : pages24[n].parts?.some(v=>['para','note','table','ex','flip'].includes(v[0])))materials.push(n)
    if(n===b && (!root.querySelector('.ac-practice[data-ac-unit="'+u+'"] .ac-check:disabled') ||
       root.querySelector('.ac-practice .ac-example')))throw Error('Самопроверка, урок '+u)
  }
  return {c:chap(a).no,u,name:units[u],a,b,checks,help,materials,overflow,
          target:root.querySelector('.ac-practice h2').innerText,
          task:root.querySelector('.ac-practice p').innerText}
}"""


def run(browser):
    errors, rows = [], []
    ctx = browser.new_context(viewport={'width':320, 'height':900}, service_workers='block')
    p = ctx.new_page()
    p.on('pageerror', lambda err:errors.append(str(err)))
    p.goto(url, wait_until='domcontentloaded', timeout=120000)
    p.wait_for_selector('h1')
    print('Chromium', browser.version, p.locator('footer').inner_text().splitlines()[0], file=sys.stderr)
    for lesson in range(1,122):
        r = p.evaluate(visit, lesson)
        assert r['materials'] and r['checks'] and r['materials'][0]<=r['checks'][0], r
        assert r['a']==(rows[-1]['b']+1 if rows else 1)
        rows.append(r)
        if lesson%10==0:
            print('Отображено страниц', r['b'], file=sys.stderr)
            p.evaluate('progressBookStore.waiting()')
    p.evaluate('progressBookStore.waiting()')
    assert rows[-1]['b']==612 and len(set(r['c'] for r in rows))==30
    assert p.evaluate("() => {const d=JSON.parse(localStorage.getItem(key)).data;return d.step===612 && !d.log210.length && !Object.keys(d.first).length && !Object.keys(d.done).length}")
    assert not errors, errors
    overflow=[n for r in rows for n in r['overflow']]
    print('Горизонтальный выход всей страницы при ширине 320 px',overflow or 'не обнаружен', file=sys.stderr)
    print('Отдельных проб',len(rows),'· страниц с контекстным выбором спутника',sum(len(r['help']) for r in rows), file=sys.stderr)
    print('612 страниц, ссылки вперёд/назад и заголовки, журнал ответов пуст — PASS',file=sys.stderr)
    out = csv.writer(sys.stdout, delimiter=';', lineterminator='\n')
    out.writerow(['Глава','Урок','Тема','Страницы','Материал и примеры, стр.','Основные задания, стр.','Самостоятельная проба, стр.','Название пробы','Самостоятельное действие','Выбор спутника, стр.'])
    for r in rows:
        out.writerow([r['c'],r['u'],r['name'],f"{r['a']}–{r['b']}",', '.join(map(str,r['materials'])),
                      ', '.join(map(str,r['checks'])),r['b'],r['target'],r['task'],', '.join(map(str,r['help']))])
    ctx.close()
    assert not overflow, overflow


if __name__ == '__main__':
    with sync_playwright() as w:
        b = w.chromium.launch(executable_path=os.environ.get('CHROME_BIN'))
        try:
            run(b)
        finally:
            b.close()
