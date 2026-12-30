"""Регрессия обновления PWA 2.14.2 → 2.15.0 → 2.14.2. Только временный профиль.
Из каталога с orig и work
CHROME_BIN=/tmp/chromium python -u work/scripts/update-2150.py --base orig/docs --target work/docs --out proof/pwa
"""
import argparse
import hashlib
import importlib.metadata
import json
import os
import platform
import re
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

OLD, NEW = '2.14.2', '2.15.0'
SCOPE = '/baza-francais/'
BASE_ARCHIVE_SHA = '7057f90cba547efb9b0ea99711dd99ff27ae253eae86daf913a0e93e7704b9c6'
BASE_SW = '4bd24ce559449aae8c17211bb8508081d6092c21427aa5fe5e31bd61df538254'
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--js-flags=--optimize-for-size']


def sha(data):
    return hashlib.sha256(data).hexdigest()


def stable(data):
    return json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()


def manifest(root, expected):
    release = json.loads((root / 'release.json').read_text(encoding='utf-8'))
    assert release['appVersion'] == expected and release['progress'] == 'baza.fr.book.v3'
    sw = (root / 'sw.js').read_bytes()
    header = sw.splitlines()[0].decode()
    version, digest, body = re.fullmatch(r"const BUILD='v([.0-9]+)', DIGEST='([0-9a-f]{64})', FILES=(.*);", header).groups()
    files = json.loads(body)
    assert version == expected
    source = sw.split(b'\n',1)[1].decode()
    assert sha(json.dumps([version,files,source],ensure_ascii=False,separators=(',',':')).encode()) == digest
    for name, checksum in files.items():
        path = (root / name).resolve()
        assert path.is_relative_to(root) and sha(path.read_bytes()) == checksum, name
    return {'version': version, 'swSha256': sha(sw), 'digest': digest, 'files': len(files)}, files


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(args[2].root), **kwargs)

    def do_GET(self):
        if self.server.offline:
            self.server.rejected.append(self.path)
            return self.send_error(503)
        if not self.path.startswith(SCOPE):
            return self.send_error(404)
        self.path = self.path[len(SCOPE) - 1:]
        del self.headers['If-Modified-Since']
        try:
            super().do_GET()
        except (BrokenPipeError, ConnectionResetError):
            pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Permissions-Policy', 'camera=(), microphone=()')
        super().end_headers()

    def log_message(self, *args):
        pass


def until(page, condition, seconds=45):
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        if page.evaluate('()=>(' + condition + ')'):
            return
        page.wait_for_timeout(120)
    raise AssertionError((condition, page.locator('#offlineN').inner_text()))


def read(page):
    page.evaluate('progressBookStore.waiting()')
    assert page.evaluate("memory && !Object.keys(localStorage).some(k=>k.startsWith('baza.fr.book.v3.pending.'))")
    record = page.evaluate("JSON.parse(localStorage.getItem('baza.fr.book.v3'))")
    assert record['schema'] == 3
    return record['data']


def progress(page, expected):
    data = read(page)
    assert expected == data, [k for k in set(expected) | set(data) if expected.get(k) != data.get(k)]
    expect(page.locator('html')).to_have_attribute('data-theme', 'dark')
    expect(page.locator('html')).to_have_attribute('data-pal', '2')
    expect(page.locator('#pal .sw[aria-pressed=true]')).to_have_text('Бордо')
    return {'dataSha256': sha(stable(data)), 'logEntries': len(data['log210']),
            'page': data['step'], 'intro': data['intro']['position'], 'first4': data['first']['4'],
            'done4': data['done']['4'], 'draft15': data['text']['15'], 'aid15': data['aid']['15'],
            'theme': data['theme'], 'palette': data['palette'], 'slow': data['slow']}


def seed(page):
    page.evaluate('go("pre3")')
    page.evaluate('go(4)')
    page.locator('#main .choice').nth(0).click()
    page.locator('#main .choice').nth(1).click()
    expect(page.locator('#main .choice.correct')).to_contain_text('/m/')
    page.evaluate('go(15)')
    page.locator('#written').fill('Lila lit.')
    page.locator('#main button[onclick="showKey()"]').click()
    page.locator('#main .rateBtn').first.click()
    page.locator('#sun').click()
    page.locator('#colors').click()
    page.locator('#pal .s2').click()
    page.keyboard.press('Escape')
    data = read(page)
    assert data['step'] == 15 and data['intro']['position'] == 3
    assert data['first']['4'] == 0 and data['done']['4'] == 1
    assert data['text']['15'] == 'Lila lit.' and data['aid']['15']
    assert data['slow'] and data['theme'] == 'dark' and data['palette'] == 2
    assert [row['ok'] for row in data['log210'][:2]] == [False, True]
    return data


def backup(page, out, version, expected):
    details = page.locator('footer details').first
    details.locator('summary').click()
    with page.expect_download() as event:
        details.get_by_role('button', name='Скачать копию', exact=True).click()
    path = out / f'synthetic-{version}.json'
    event.value.save_as(path)
    details.locator('summary').click()
    payload = json.loads(path.read_text(encoding='utf-8'))
    assert payload['format'] == 'baza.fr.N.v3' and payload['schemaVersion'] == 3
    assert payload['appVersion'] == version and payload['data'] == expected
    # Экспорт считает SHA-256 полей в порядке записи, без сортировки ключей.
    assert payload['sha256'] == sha(json.dumps(payload['data'], ensure_ascii=False, separators=(',', ':')).encode())
    return {'file':path.name, 'fileSha256':sha(path.read_bytes()), 'exportChecksum':payload['sha256']}


def worker(page, meta, url):
    until(page, "navigator.serviceWorker.controller?.state==='activated'", 100)
    stat = page.evaluate("""async () => {
        const sw = navigator.serviceWorker, worker = sw.controller
        const reg = await sw.getRegistration()
        const ch = new MessageChannel()
        const result = new Promise((resolve,reject) => {
            const deadline = setTimeout(()=>reject(Error('PAGES_STATUS timeout')), 30000)
            ch.port1.onmessage = ({data})=>{clearTimeout(deadline);ch.port1.close();resolve(data)}
        })
        worker.postMessage({type:'PAGES_STATUS',repair:false}, [ch.port2])
        return {active:reg.active===worker, state:worker.state, caches:await caches.keys(), ...(await result)}
    }""")
    assert stat['active'] and stat['state'] == 'activated'
    assert stat['build'] == 'v' + meta['version'] and stat['complete']
    assert stat['ready'] == stat['total'] == meta['files']
    assert stat['caches'] == [f"baza-fr-public:{url}:{stat['build']}:{meta['digest']}"], stat
    return stat


def ready(page, version):
    expect(page.locator('footer')).to_contain_text('v' + version)
    expect(page.locator('#offlineN')).to_contain_text('звук доступны офлайн', timeout=210000)


def swap(page, server, root, meta, url, old_version, saved, report):
    page.evaluate("navigator.serviceWorker.addEventListener('controllerchange',()=>window.changedSW=true,{once:true})")
    server.root = root
    line = page.locator('#offlineN')
    line.get_by_role('button', name='Проверить обновление', exact=True).click()
    expect(line).to_contain_text('Обновление готово', timeout=210000)
    until(page, 'window.changedSW===true')
    expect(page.locator('footer')).to_contain_text('v' + old_version)
    report('Смена контроллера на открытой странице ' + old_version, statusText=line.inner_text(),
           worker=worker(page, meta, url), progress=progress(page, saved))
    with page.expect_navigation(timeout=150000) as navigation:
        line.get_by_role('button', name='Открыть заново').click()
    assert navigation.value.ok and navigation.value.from_service_worker
    ready(page, meta['version'])
    report('Повторное открытие версии ' + meta['version'], servedByWorker=True,
           worker=worker(page, meta, url), progress=progress(page, saved))


def play(page, selector, format_name):
    page.evaluate("audioTag.addEventListener('ended',()=>window.playedCount=(window.playedCount||0)+1,{once:true})")
    count = page.evaluate('window.playedCount || 0')
    page.locator(selector).first.click()
    until(page, f'window.playedCount>{count} && audioTag.ended && !audioTag.error', 75)
    audio = page.evaluate("""() => ({type:audioTag.currentSrc.split(';')[0], duration:audioTag.duration,
        seconds:audioTag.currentTime, speed:audioTag.playbackRate, ended:audioTag.ended,
        intervals:Array.from({length:audioTag.played.length},(_,i)=>[audioTag.played.start(i),audioTag.played.end(i)])})""")
    assert audio['type'] == 'data:audio/' + format_name and audio['speed'] == 0.8, audio
    assert audio['duration'] > 0 and len(audio['intervals']) == 1, audio
    start, end = audio['intervals'][0]
    assert start <= .05 and end >= audio['duration'] * .95, audio
    return audio


def stop_focus(page, version, report):
    page.evaluate("go(14)")
    origin = page.locator('main .cell .audio').first
    next_one = page.locator('main .cell .audio').nth(1)
    origin.focus()
    page.keyboard.press('Tab')
    expect(next_one).to_be_focused()
    page.keyboard.press('Shift+Tab')
    expect(origin).to_be_focused()
    saved = read(page)
    stop = page.locator('#dock').get_by_role('button', name='Стоп', exact=True)
    page.keyboard.press('Enter')
    page.wait_for_function("()=>!audioTag.paused&&!audioTag.ended&&audioTag.currentTime>0&&!!document.querySelector('.cell .sounding')")
    stop.focus()
    page.keyboard.press('Enter')
    page.wait_for_timeout(300)
    before_tab = origin.evaluate("""b=>({
        exactNode:b===document.activeElement,
        active:document.activeElement.nodeName, focusVisible:b.matches(':focus-visible'),
        hidden:document.querySelector('#dock').hidden,
        paused:audioTag.paused, ended:audioTag.ended, time:audioTag.currentTime, duration:audioTag.duration,
        playing:!!document.querySelector('.sounding')
    })""")
    assert before_tab['hidden'] and before_tab['paused'] and not before_tab['playing']
    assert not before_tab['ended'] and 0 < before_tab['time'] < before_tab['duration'], before_tab
    page.keyboard.press('Tab')
    after_tab = next_one.evaluate("""b=>({exactNode:b===document.activeElement,active:document.activeElement.outerHTML.slice(0,170)})""")
    assert before_tab['exactNode']==after_tab['exactNode']==True, (before_tab,after_tab)
    assert before_tab['focusVisible']
    assert read(page)==saved
    report('С. 14 · Enter на Mila и Enter на «Стоп», далее Tab', version=version,
           at300ms=before_tab, tabToSecond=after_tab,
           progressUnchanged=True, online=page.evaluate('navigator.onLine'))


def run(ctx, server, out, versions, verify_paths, report):
    url = 'http://127.0.0.1:%d%s' % (server.server_port, SCOPE)
    page = ctx.pages[0] if ctx.pages else ctx.new_page()
    page.set_default_timeout(30000)
    page.set_default_navigation_timeout(150000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    report('Изолированный профиль', url=url, browser=ctx.browser.version, python=platform.python_version(),
           playwright=importlib.metadata.version('playwright'), viewport=page.viewport_size, flags=ARGS)

    assert page.goto(url).ok
    ready(page, OLD)
    stop_focus(page, OLD, report)
    initial = seed(page)
    report('Исходная установка и синтетические данные', statusText=page.locator('#offlineN').inner_text(),
           progress=progress(page, initial), worker=worker(page, versions[OLD], url), journal=initial['log210'])
    report('Копия перед обновлением', **backup(page, out, OLD, initial))
    swap(page, server, server.target, versions[NEW], url, OLD, initial, report)

    # Две независимые преграды. Сервер отвечает 503, даже если процесс SW не унаследует
    # состояние сети Playwright. Состояние браузера также проверяем незакэшированным запросом.
    server.offline = True
    ctx.set_offline(True)
    net = ctx.new_cdp_session(page)
    net.send('Network.enable')
    settings = dict(offline=True, latency=0, downloadThroughput=0, uploadThroughput=0)
    net.send('Network.overrideNetworkState', settings)
    response = page.reload()
    assert response.ok and response.from_service_worker
    ready(page, NEW)
    # Некоторые версии Chromium при навигации заново инициализируют индикатор navigator.onLine.
    # Фактические ограничения сети Playwright и HTTP 503 остаются в силе.
    indicator = page.evaluate('navigator.onLine')
    net.send('Network.overrideNetworkState', settings)
    probe = page.evaluate("""async()=>{try{return (await fetch('./sw.js?offline-probe',{cache:'no-store'})).status}
                          catch{return 'offline'}}""")
    assert probe in ('offline', 503), probe
    report('Перезагрузка без сети', probe=probe, server='503', online=page.evaluate('navigator.onLine'),
           indicatorAfterReload=indicator,
           servedByWorker=response.from_service_worker, statusText=page.locator('#offlineN').inner_text(),
           worker=worker(page, versions[NEW], url), progress=progress(page, initial))
    verified = {}
    for asset, checksum in verify_paths.items():
        with page.expect_response(lambda r: r.url == url + asset) as event:
            digest = page.evaluate("""async name=>{
                const r = await fetch(name, {cache:'no-store'})
                const h = await crypto.subtle.digest('SHA-256',await r.arrayBuffer())
                return Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join('')
            }""", asset)
        assert event.value.ok and event.value.from_service_worker and digest == checksum, asset
        verified[asset] = digest
    page.locator('#colors').click()
    expect(page.locator('#pal .s2')).to_have_attribute('aria-pressed', 'true')
    report('Код и стили из кэша, выбранная палитра', verifiedFiles=verified,
           progress=progress(page, initial))
    page.keyboard.press('Escape')
    page.locator('#studyLink').click()
    expect(page.locator('#written')).to_have_value('Lila lit.')
    expect(page.locator('#main .rateBtn').first).to_have_attribute('aria-pressed', 'true')
    report('Черновик на с. 15 после нажатия «Учиться»', value=page.locator('#written').input_value())
    page.evaluate('go(4)')
    expect(page.locator('#main .choice.correct')).to_contain_text('/m/')
    expect(page.locator('#main .choice.correct')).to_have_attribute('aria-pressed', 'true')
    report('Исправленный ответ на с. 4')
    stop_focus(page, NEW, report)
    page.evaluate('go(5)')
    report('Воспроизведение на с. 5', audio=play(page, '#main button.audio', 'wav'))

    def bank_play(bank, selector):
        assert page.evaluate("f=>typeof clips[recordings[audioBanksFR[f][0]]]==='object'", bank)
        with page.expect_response(lambda r: r.url == url + bank) as event:
            audio = play(page, selector, 'flac')
        assert event.value.ok and event.value.from_service_worker
        return dict(audio, bank=bank, servedByWorker=event.value.from_service_worker, http=event.value.status)

    page.evaluate('go(600)')
    expect(page.locator('#main h1')).to_contain_text('Прочитайте билет и табло')
    expect(page.locator('#answerII')).to_be_hidden()
    chapter_audio = bank_play('sound-30.js', '#main .exerciseII button.audio')
    expect(page.locator('#readyII')).to_contain_text('Можно ответить')
    expect(page.locator('#answerII')).to_be_visible()
    report('Первое открытие главы XXX без сети, с. 600', title=page.locator('#main h1').inner_text(),
           audio=chapter_audio, statusText=page.locator('#readyII').inner_text())
    page.evaluate('go("pre2")')
    intro_audio = bank_play('sound-11.js', '.pro-test [data-study-blind]')
    page.locator('.pro-test .pro-answers button').first.click()
    final = read(page)
    assert final['step'] == 600 and final['intro']['position'] == 2
    assert final['intro']['heard']['2'] and final['intro']['answers']['2']['firstMode'] == 'audio'
    for key in ['log210', 'first', 'done', 'aid', 'text', 'theme', 'palette', 'slow']:
        assert initial[key] == final[key], key
    report('Ответ по записи во введении 00.2 и отдельная закладка книги', audio=intro_audio,
           answer=final['intro']['answers']['2'], progress=progress(page, final), rejected=server.rejected[:])
    report('Копия без сети перед откатом', **backup(page, out, NEW, final))
    assert not errors, errors
    server.offline = False
    net.send('Network.overrideNetworkState', dict(offline=False, latency=0, downloadThroughput=-1, uploadThroughput=-1))
    net.detach()
    ctx.set_offline(False)
    swap(page, server, server.base, versions[OLD], url, NEW, final, report)
    page.locator('#studyLink').click()
    expect(page.locator('#main h1')).to_contain_text('Прочитайте билет и табло')
    expect(page.locator('#readyII')).to_contain_text('Можно ответить')
    assert not errors, errors
    report('Возврат к с. 600 после отката', pageErrors=errors, progress=progress(page, final))
    stop_focus(page, OLD, report)
    assert not errors,errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', type=Path, default=Path('orig/docs'))
    parser.add_argument('--target', type=Path, default=Path('work/docs'))
    parser.add_argument('--out', type=Path, default=Path('proof/pwa'))
    args = parser.parse_args()
    base, target, out = [p.resolve() for p in (args.base, args.target, args.out)]
    if not __debug__ or base == target or any(out.is_relative_to(r.parent) for r in (base, target)):
        raise ValueError('Для двух разных сборок используйте отдельный каталог результатов и Python без -O.')
    out.mkdir(parents=True, exist_ok=True)
    results = []
    start = time.monotonic()

    def report(step, **kwargs):
        item = dict(step=step, elapsedSeconds=round(time.monotonic()-start, 2), **kwargs)
        results.append(item)
        (out / 'update.json').write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print(json.dumps(item, ensure_ascii=False), flush=True)

    try:
        old, before = manifest(base, OLD)
        new, after = manifest(target, NEW)
        css = {k: v for k, v in after.items() if k.endswith('.css') and before.get(k) != v}
        assert set(before) <= set(after) and 'palette.css' in css
        changed = [k for k,v in after.items() if before.get(k)!=v]
        audio = [k for k in before if k.startswith(('voice','sound-')) or k=='banks.js' or k.endswith('.mp3')]
        assert audio and not set(audio).intersection(changed), changed
        paths = {k:after[k] for k in sorted(set(changed) | {'chapter.js','index.html','reader.css'})}
        assert before['chapter.js'] != after['chapter.js']
        assert old['digest'] != new['digest'] and old['swSha256'] == BASE_SW
        report('Сверка файлов с манифестами SW', base=old, referenceZipSha256=BASE_ARCHIVE_SHA, target=new, changedCss=sorted(css), unchangedVoiceFiles=len(audio), newFiles=sorted(set(after)-set(before)))
        with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as pw, TemporaryDirectory() as profile:
            server.root = server.base = base
            server.target = target
            server.offline, server.rejected = False, []
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                ctx = pw.chromium.launch_persistent_context(profile, viewport={'width': 390, 'height': 844},
                    is_mobile=True, has_touch=True, color_scheme='light', executable_path=os.getenv('CHROME_BIN'),
                    headless=True, args=ARGS)
                try:
                    run(ctx, server, out, {OLD: old, NEW: new}, paths, report)
                finally:
                    ctx.close()
            finally:
                server.shutdown()
        assert manifest(base, OLD) == (old, before) and manifest(target, NEW) == (new, after)
        report('Проверка завершена. Файлы обеих сборок не изменились', status='PASS')
    except Exception as exc:
        report('Сценарий остановлен', status='FAIL', error=repr(exc))
        raise


if __name__ == '__main__':
    main()
