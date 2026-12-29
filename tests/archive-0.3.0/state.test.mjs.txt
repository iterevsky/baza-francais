import test from 'node:test';
import assert from 'node:assert/strict';
import {openStore, readBackup, localDate, applySlice, sections, recoverDraft} from '../docs/js/state.js';
import {createClock, timeSummary} from '../docs/js/clock.js';

// No mocks for the counting or persistence logic. Only time, rendering and
// browser events are injected. Browser/IDB scenarios are listed in notes/state.md.
async function harness(initial = new Date(2026, 11, 15, 14).getTime(), path = 'lesson') {
  let wall = initial, mono = 0, page = path, enabled = false;
  const doc = Object.assign(new EventTarget(), {
    hidden: false, visibilityState: 'visible', focused: true, hasFocus() { return this.focused; }
  });
  const win = new EventTarget();
  const now = () => wall;
  const store = await openStore({indexedDB: null, now});
  const clock = createClock(store, {
    now, monotonic: () => mono, section: () => page, document: doc, window: win,
    schedule(fn, period) { assert.equal(period, 1000); enabled = true; return fn; },
    cancel() { enabled = false; }
  });
  await clock.start();
  return {
    clock, store, doc, win, now,
    get enabled() { return enabled; },
    move(ms, skew = 0) { wall += ms + skew; mono += ms; },
    go(id) { page = id; return clock.tick(); },
    async step(ms = 1000, skew = 0) { this.move(ms, skew); return clock.tick(); },
    async seconds(n) { for (let i = 0; i < n; i++) await this.step(); },
    async fire(target, kind) {
      target.dispatchEvent(new Event(kind));
      await store.refresh();
    }
  };
}

test('Хранилище без IDB предупреждает, отделяет снимки и сохраняет только JSON', async () => {
  const {store} = await harness();
  assert.equal(store.persistent, false);
  assert.ok(store.status().error.includes('резервную копию'));
  assert.deepEqual(store.state(), {lesson:{},practice:{},settings:{theme:'system',timerPaused:false},time:{}});
  const unsafe = {step:1, drafts:{x:'une p'}};
  const changes = [];
  const off = store.subscribe((s, why) => { changes.push(why); s.lesson.step = 5; });
  const result = await store.update(s => { s.lesson = unsafe; });
  result.lesson.step = 3;
  unsafe.step = 6;
  assert.equal(store.state().lesson.step, 1);
  off();
  await Promise.all(Array.from({length: 5}, () => store.update(s => { s.practice.n = (s.practice.n || 0) + 1; })));
  assert.equal(store.state().practice.n, 5);
  assert.deepEqual(changes, ['update']);
  for (const bad of [Infinity, NaN, undefined, new Date(), new Map()]) {
    await assert.rejects(store.update(s => { s.practice.n = bad; }));
    assert.equal(store.state().practice.n, 5);
  }
  await assert.rejects(store.update(async s => { s.practice.n = 0; }));
  assert.equal(store.state().practice.n, 5);
  await store.close();
  await assert.rejects(store.update(() => {}));
});

test('Копия перемещает все учебные данные, но не внутренние метки вкладок', async () => {
  const h = await harness();
  await h.store.update(s => {
    s.lesson = {step:2,drafts:{probe:'une phar'}};
    s.practice = {cards:{p:{level:1}}};
    s.settings.theme = 'dark';
  });
  await h.seconds(4);
  await h.clock.setPaused(true);
  const file = h.store.exportData();
  assert.deepEqual(Object.keys(file).sort(), ['data','format','savedAt','version']);
  assert.deepEqual(readBackup(file), h.store.state());
  const fresh = await harness();
  await fresh.store.importData(JSON.stringify(file));
  assert.deepEqual(fresh.store.state(), file.data);
  assert.equal(fresh.clock.summary().paused, true);
  await fresh.seconds(4);
  assert.equal(fresh.clock.summary().seconds, 4);
  await fresh.clock.setPaused(false);
  await fresh.seconds(2);
  assert.equal(fresh.clock.summary().seconds, 6);
  file.data.lesson.step++;
  assert.equal(fresh.store.state().lesson.step, 2);
});

test('Ошибочный импорт не меняет текущий прогресс и не загрязняет прототип', async () => {
  const h = await harness();
  await h.step();
  const key = localDate(h.now());
  const file = h.store.exportData();
  const makeTime = time => ({...file, data:{...file.data, time}});
  const inputs = [
    'not JSON', null, {...file,version:2}, {...file,format:'other'}, {...file,token:'x'},
    {...file,data:{...file.data, lesson:[]}}, {...file,data:{...file.data, practice:null}},
    {...file,data:{...file.data, settings:{theme:'light',timerPaused:'false'}}},
    {...file,data:{...file.data, settings:{theme:'blue',timerPaused:true}}},
    {...file,data:{...file.data, lesson:JSON.parse('{"__proto__":{"bad":true}}')}},
    {...file,data:{...file.data, lesson:{x:{constructor:{prototype:{bad:true}}}}}},
    {...file,data:{...file.data, lesson:{x:'x'.repeat(2_000_001)}}},
    makeTime({'2026-02-30':{lesson:1}}),
    ...[{home:42}, {lesson:-1}, {lesson:0.2}, {lesson:1e16}, {lesson:'42'}, {lesson:NaN}]
      .map(row => makeTime({[key]:row}))
  ];
  for (const raw of inputs) {
    await assert.rejects(h.store.importData(raw));
    assert.deepEqual(h.store.state(), file.data);
  }
  assert.equal(({}).bad, undefined);
});

test('Время на главной, в настройках и маршруте не считается, переход сохраняет предыдущий раздел', async () => {
  const h = await harness(undefined, 'home');
  for (const page of ['route', 'settings', 'home', null, 'unknown']) {
    await h.go(page); await h.step(2500);
    assert.equal(h.clock.summary().reason, 'outside');
    assert.equal(h.clock.summary().seconds, 0);
  }
  for (const key of sections) {
    await h.go(key);
    h.move(2000);
    await h.go('home');
  }
  assert.deepEqual(h.clock.summary().sections, Object.fromEntries(sections.map(s => [s, 2])));
  assert.equal(h.clock.summary().seconds, 12);
  assert.equal(h.enabled, true);
  await h.clock.stop();
  assert.equal(h.enabled, false);
  await h.go('lesson'); await h.step(2000);
  assert.equal(h.clock.summary().reason, 'stopped');
  assert.equal(h.clock.summary().seconds, 12);
});

test('Сворачивание, переключение окна, уход со страницы и возврат исключают скрытые интервалы', async () => {
  const h = await harness();
  h.move(1750);
  h.doc.hidden = true;
  await h.fire(h.doc, 'visibilitychange');
  assert.equal(h.clock.summary().reason, 'background');
  await h.seconds(3);
  h.doc.hidden = false;
  await h.fire(h.doc, 'visibilitychange');
  h.move(1250); h.doc.focused = false;
  await h.fire(h.win, 'blur');
  await h.seconds(4);
  h.doc.focused = true;
  await h.fire(h.win, 'focus');
  h.move(1000);
  await h.fire(h.win, 'pagehide');
  await h.seconds(4);
  assert.equal(h.clock.summary().seconds, 4);
  await h.fire(h.win, 'pageshow');
  await h.seconds(2);
  assert.equal(h.clock.summary().seconds, 6);
});

test('После 120 секунд чтения учёт ждёт действия; пропущенное время не догоняется', async () => {
  const h = await harness();
  await h.seconds(119);
  await h.step(2000);
  assert.equal(h.clock.summary().idle, true);
  await h.seconds(9);
  assert.equal(h.clock.summary().seconds, 120);
  await h.fire(h.doc, 'keydown');
  assert.equal(h.clock.summary().active, true);
  await h.seconds(5);
  assert.equal(h.clock.summary().seconds, 125);
  await h.clock.setPaused(true);
  await h.fire(h.doc,'pointerdown');
  await h.step(2500);
  assert.equal(h.clock.summary().seconds, 125);
  assert.equal(h.clock.summary().reason, 'paused');
  await h.clock.setPaused(false);
  await h.step(2000);
  assert.equal(h.clock.summary().seconds, 127);
});

test('Звучащий образец даёт время повторить, зацикливание не накручивает минуты', async () => {
  const h = await harness(undefined, 'listening');
  const audio = Object.assign(new EventTarget(), {currentTime:0, paused:false});
  const off = h.clock.trackAudio(audio);
  await h.seconds(100);
  for (let i = 0; i < 215; i++) {
    audio.currentTime++;
    await h.fire(audio, 'timeupdate');
    await h.step();
  }
  assert.equal(h.clock.summary().seconds, 300);
  assert.equal(h.clock.summary().idle, true);
  off();
  await h.fire(h.doc, 'click');
  await h.seconds(115);
  audio.currentTime++;
  await h.fire(audio,'timeupdate');
  await h.seconds(29);
  assert.equal(h.clock.summary().seconds, 420);
});

test('Остановка системного таймера, перевод часов вперёд/назад не добавляют фиктивные минуты', async () => {
  const h = await harness();
  await h.step();
  await h.step(40000);
  await h.step(1000, 3600000);
  await h.step(2000);
  await h.step(1000, -7200000);
  await h.step(1000);
  assert.equal(h.clock.summary().seconds, 4);
  assert.equal(h.clock.summary().active, true);
});

test('Местная полночь и смена года: одна секунда вчера, две сегодня, семь календарных дней', async () => {
  const h = await harness(new Date(2026,11,31,23,59,59).getTime());
  const info = await h.step(3000);
  assert.equal(info.date, '2027-01-01');
  assert.equal(info.days.length, 7);
  assert.equal(info.days[0].date,'2026-12-26');
  assert.deepEqual(info.days.slice(-2), [{date:'2026-12-31',seconds:1},{date:'2027-01-01',seconds:2}]);
  assert.equal(info.seconds, 2);
  assert.equal(info.sections.lesson, 2);
});

test('Взаимное перекрытие двух вкладок и запоздалые повторы не удваивают время', () => {
  const row = {data:{settings:{timerPaused:false}, time:{}}, through:null};
  const base = new Date(2026, 11, 15, 13).getTime();
  const next = (section, end) => applySlice(row, {section, end:base + end, duration:1000}, base + end);
  for (let ms = 1000; ms <= 60000; ms += 1000) {
    assert.equal(next('lesson', ms), true);
    assert.equal(next('vocab', ms), false);
    assert.equal(next('vocab', ms + 100), true);
    assert.equal(next('lesson', ms), false);
  }
  assert.equal(Object.values(row.data.time[localDate(base)]).reduce((a,b)=>a+b), 60100);
  assert.equal(applySlice(row,{section:'review',end:base+60500,duration:1000},base+80000),false);
});

test('60 минут не предел, доли секунды не теряются при переходах', async () => {
  const h = await harness();
  const date = localDate(h.now());
  await h.store.update(s => { s.time[date] = {vocab:3599800}; });
  await h.step(250);
  const done = h.clock.summary();
  assert.equal(done.seconds, 3600);
  assert.equal(done.remainingSeconds, 0);
  assert.equal(done.percent, 100);
  assert.equal(Object.values(done.sections).reduce((a,b) => a + b), 3600);
  await h.seconds(72);
  const over = timeSummary(h.store.state().time, h.now());
  assert.equal(over.seconds, 3672);
  assert.equal(over.percent, 102);
  assert.equal(over.remainingSeconds, 0);
});

test('Импорт проверяет вложенные ответы, формат задания и игру до замены данных', async () => {
  const h = await harness();
  const attempt = {
    text:'Je cherche une pharmacie.', kind:'model', goal:true, article:true, frame:true,
    intent:'any', source:'limited-phrases', help:false, at:new Date(h.now()).toISOString(), version:1
  };
  const file = h.store.exportData();
  file.data.lesson = {
    step:1, drafts:{diagnostic:attempt.text}, answers:{diagnostic:{first:attempt,last:attempt,count:1}},
    completedAt:null, delayed:{completedAt:null}, dueDate:null, open:{hint:true}, seen:{hint:true}
  };
  file.data.practice = {
    cards:{pharmacy:{heard:{n:2,ok:1}, due:localDate(h.now()), level:1}},
    play:'edit', best:{edit:4},
    games:{edit:{token:'session', list:[{i:0,order:[0,2,1]}], index:0, history:[]}}
  };
  await h.store.importData(file);
  assert.deepEqual(h.store.state(), file.data);
  for (const breakIt of [
    s => { s.lesson.step = 7; },
    s => { s.lesson.answers.diagnostic.count = -1; },
    s => { s.lesson.answers.diagnostic.first.text = 'a'.repeat(401); },
    s => { s.lesson.delayed.completedAt = []; },
    s => { s.lesson.seen.hint = 'false'; },
    s => { s.practice.games.edit.list = [null]; },
    s => { s.practice.cards.pharmacy.heard.ok = 3; },
    s => { s.practice.cards.pharmacy.due = '15.12.2026'; },
    s => { s.practice.best.edit = 15; }
  ]) {
    const copy = structuredClone(file);
    breakIt(copy.data);
    await assert.rejects(h.store.importData(copy));
    assert.deepEqual(h.store.state(), file.data);
  }
});

test('Импорт инвалидирует старую очередь и не подмешивает старый интервал', async () => {
  const h = await harness();
  await h.step(1500);
  const file = h.store.exportData();
  file.data.time = {};
  file.data.lesson = {step:2};
  h.move(800);
  const restored = h.store.importData(file);
  const stale = h.store.update(s => { s.lesson.step = 1; });
  await restored;
  await assert.rejects(stale);
  await h.step(1000);
  assert.equal(h.store.state().lesson.step, 2);
  assert.equal(Object.values(h.store.state().time)[0].lesson, 1000);
});

test('При сдвиге часового пояса в марте и октябре неделя содержит семь календарных дат', async () => {
  for (const [month, day, expected] of [[2,29,'2026-03-23'],[9,25,'2026-10-19']]) {
    const h = await harness(new Date(2026,month,day,1,59,59).getTime());
    const info = await h.step(2000);
    assert.equal(info.seconds, 2);
    assert.equal(info.days[0].date, expected);
    assert.equal(new Set(info.days.map(d=>d.date)).size, 7);
  }
});

test('Без продвижения звука и вне активного окна дополнительные секунды не начисляются', async () => {
  const h = await harness(undefined, 'listening');
  const media = Object.assign(new EventTarget(), {currentTime:0, paused:false});
  h.clock.trackAudio(media);
  await h.seconds(115);
  await h.fire(media,'timeupdate');
  await h.seconds(20);
  assert.equal(h.clock.summary().seconds, 120);
  h.doc.hidden = true;
  await h.fire(h.doc,'visibilitychange');
  media.currentTime = 20;
  await h.fire(media,'timeupdate');
  await h.seconds(10);
  assert.equal(h.clock.summary().seconds, 120);
  h.doc.hidden = false;
  await h.fire(h.doc, 'visibilitychange');
  await h.seconds(5);
  assert.equal(h.clock.summary().seconds, 125);
});

test('Черновик незавершённой транзакции восстанавливается ровно один раз и не затирает чужой ввод', () => {
  const draft = {id:'diagnostic', step:0, count:0, first:'', baseline:'Je cher', value:'Je cherche', generation:1};
  const row = {data:{lesson:{}}, generation:1};
  assert.equal(recoverDraft(row,draft), true);
  assert.equal(row.data.lesson.drafts.diagnostic, 'Je cherche');
  assert.equal(recoverDraft(row,draft), false);
  for (const invalid of [{id:'constructor'}, {generation:0}, {count:1}, {step:1}, {value:'x'.repeat(401)}]) {
    assert.equal(recoverDraft(row,{...draft, value:'réponse', ...invalid}), false);
  }
  assert.equal(recoverDraft(row,{...draft, value:'Où est la pharmacie ?'}), true);
  assert.equal(row.data.lesson.drafts.diagnostic, 'Je cherche');
  assert.equal(row.data.lesson.conflicts.diagnostic, 'Où est la pharmacie ?');
  assert.equal(recoverDraft(row,{...draft,value:'ancien brouillon'}),false);
  assert.equal(row.data.lesson.conflicts.diagnostic, 'Où est la pharmacie ?');
});
