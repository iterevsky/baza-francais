// One IDB record = one atomic change across lesson, exercises, settings and time.
// Only the portable payload is backed up. Revision, import generation and the
// overlapping-interval fence belong to the current installation, never to a file.
import {validBook} from './book.js';
import {programs as dayPrograms,dayStep} from './day-content.js';
const FORMAT = 'baza-francais';
const VERSION = 1;
const DB = 'baza-francais:progress:v1:' + new URL('../', import.meta.url).pathname;
const TABLE = 'progress';
const MAX_JSON = 2_000_000;
const MAX_SLICE = 5000;
const unsafe = new Set(['__proto__', 'prototype', 'constructor', 'toString', 'valueOf', 'toJSON']);
const clone = value => structuredClone(value);
export const sections = Object.freeze(['lesson', 'vocab', 'grammar', 'listening', 'review', 'blitz']);

export function localDate(instant) {
  const d = new Date(instant);
  const pad = n => String(n).padStart(2, '0');
  return [String(d.getFullYear()).padStart(4, '0'), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
}

function initial() {
  return {
    revision: 0, generation: 0, through: null,
    data: {lesson: {}, practice: {}, settings: {theme: 'system', timerPaused: false}, time: {}}
  };
}

function valid(test, message = 'Некорректный формат резервной копии.') {
  if (!test) throw new TypeError(message);
}
const object = value => value !== null && typeof value === 'object' &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));
const dayKey = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
  value === localDate(value + 'T12:00:00');
const instant = value => typeof value === 'string' && Number.isFinite(Date.parse(value));

function jsonOnly(value, depth = 0) {
  if (value === null || typeof value === 'boolean' || Number.isFinite(value)) return;
  if (typeof value === 'string') return valid(value.length <= MAX_JSON);
  valid(depth < 24 && (object(value) || Array.isArray(value)));
  const keys = Object.keys(value);
  valid(keys.length <= 20000);
  if (Array.isArray(value)) valid(value.length === keys.length);
  for (const key of keys) {
    valid(!unsafe.has(key));
    jsonOnly(value[key], depth + 1);
  }
}

function check(data) {
  jsonOnly(data);
  valid(object(data) && Object.keys(data).length === 4 &&
    object(data.lesson) && object(data.practice) && object(data.settings) && object(data.time));
  valid(['light', 'dark', 'system'].includes(data.settings.theme) &&
    typeof data.settings.timerPaused === 'boolean', 'Некорректные настройки.');
  for (const [day, totals] of Object.entries(data.time)) {
    valid(dayKey(day) && object(totals), 'Некорректная дата в статистике.');
    for (const [name, ms] of Object.entries(totals)) {
      valid(sections.includes(name) && Number.isSafeInteger(ms) && ms >= 0 && ms <= 172800000,
        'Некорректное время по разделам.');
    }
    // A repeated local date is possible after a time-zone change.
    valid(Object.values(totals).reduce((a, b) => a + b, 0) <= 172800000,
      'Слишком много часов на одну дату.');
  }
  valid(JSON.stringify(data).length <= MAX_JSON - 1024, 'Слишком большой объём данных.');
  return data;
}

// Accept a 0.1.x export without daily data. For 0.2 verify stable exercise IDs,
// the sequential prefix and input types, not a client-provided score or markup.
function validDaily(daily){
  if(!object(daily)||daily.v!==1||!object(daily.runs))return false;
  const text=x=>typeof x==='string'&&x.length<=280;
  const flag=x=>typeof x==='boolean';
  const only=(o,keys)=>Object.keys(o).every(k=>keys.includes(k));
  const allowed=(task,value)=>{
    if(!text(value))return false;
    if(task.type==='choice')return task.options.includes(value);
    if(task.type==='edit')return task.toggle.reduce((all,words)=>
      all.flatMap(line=>words.map(w=>line.replace(words[0],w))),[task.initial]).includes(value);
    if(task.type==='build'){
      const bits=value.split(' ');
      return bits.length>0&&task.tiles.some(w=>value.includes(w))&&bits.every(w=>task.tiles.some(part=>part.split(' ').includes(w)));
    }
    return task.type==='write'&&value.trim()!=='';
  };
  if(!only(daily,['v','runs']))return false;
  for(const [name,run] of Object.entries(daily.runs)){
    if(!Object.hasOwn(dayPrograms,name)||!object(run)||!object(run.answers)||
      !only(run,['answers','draft','retry','first','read','heard','aid']))return false;
    const {tasks}=dayPrograms[name];
    if(!only(run.answers,tasks.map(t=>t.id)))return false;
    let next;
    for(const task of tasks){
      const a=run.answers[task.id];
      if(a===undefined){next??=task;continue;}
      if(next||!object(a)||!only(a,['kind','text','done','heard','read','aid','retry','first'])||
        !['done','heard','read','aid','retry'].every(k=>flag(a[k]))||
        !text(a.text)||a.retry&&(!text(a.first)||task.blind||task.type==='say')||
        !a.retry&&a.first!==undefined||!task.listen&&(a.heard||a.read)||
        a.aid&&!task.blind)return false;
      if(a.kind==='skip'){if(a.text)return false;}
      else if(task.type==='say'){if(a.kind!=='say'||a.text)return false;}
      else if(a.kind!==(task.type==='choice'?'pick':'answer')||!allowed(task,a.text)||
        task.listen&&!a.heard&&!a.read)return false;
      if(!a.done){
        if(task.blind&&task!==tasks.at(-1)||!only(run,['answers']))return false;
        next=task;
      }
    }
    if(!next&&!only(run,['answers']))return false;
    for(const k of ['read','heard','retry','aid'])if(k in run&&!flag(run[k]))return false;
    if((run.heard||run.read)&&!next?.listen||run.aid&&!next?.blind)return false;
    if(run.retry?(!text(run.first)||next?.blind||next?.type==='say'):run.first!==undefined)return false;
    if(run.draft!==undefined){
      if(!text(run.draft))return false;
      if(next?.type==='build'){
        const ids=run.draft?run.draft.split('|'):[];
        if(new Set(ids).size!==ids.length||ids.some(id=>!/^\d+$/.test(id)||String(+id)!==id||+id>=next.tiles.length))return false;
      }else if(next?.type!=='write'&&!(next?.type==='edit'&&allowed(next,run.draft)))return false;
    }
  }
  return true;
}

// Check the containers used by the pilot before a file can replace the lesson.
// Optional fields are absent in a fresh installation or in unfinished tasks.
function checkLearningData({lesson: l, practice: p}) {
  const optional = (obj, field, test) => {
    if (Object.hasOwn(obj, field)) valid(test(obj[field]), 'Некорректное поле в копии: ' + field + '.');
  };
  const text = x => typeof x === 'string' && x.length <= 400;
  const flag = x => typeof x === 'boolean';
  const count = x => Number.isSafeInteger(x) && x >= 0;
  const mapOf = test => obj => object(obj) && Object.values(obj).every(test);
  const ended = x => x === null || instant(x);
  optional(l, 'step', x => count(x) && x <= 6);
  optional(l, 'completedAt', ended);
  optional(l, 'dueDate', x => x === null || dayKey(x));
  optional(l, 'aid', flag);
  optional(l, 'delayed', object);
  optional(l.delayed ?? {}, 'completedAt', ended);
  optional(l.delayed ?? {}, 'aid', flag);
  for (const key of ['drafts','conflicts','pick']) optional(l, key, mapOf(text));
  for (const key of ['open','seen']) optional(l, key, mapOf(flag));
  const attempt = x => object(x) && text(x.text) && text(x.kind) && text(x.source) &&
    flag(x.help) && instant(x.at) && x.version === 1 &&
    ['goal','article','frame'].every(k => x[k] == null || flag(x[k])) &&
    (x.intent == null || text(x.intent));
  optional(l, 'answers', mapOf(a => object(a) && count(a.count) && a.count > 0 &&
    attempt(a.first) && attempt(a.last)));
  optional(p, 'book', validBook);
  optional(p, 'daily', validDaily);
  optional(p, 'grammarKnown', flag);
  optional(p, 'wordPanel', x => x === 'list' || x === 'quiz');
  optional(p, 'cards', mapOf(object));
  for (const card of Object.values(p.cards || {})) {
    for (const key of ['seen','heard','spell','use'])
      optional(card, key, stat => object(stat) && count(stat.n) && count(stat.ok) && stat.ok <= stat.n);
    for (const key of ['due','last','hintDay']) optional(card, key, dayKey);
    for (const key of ['help','self','level','rounds']) optional(card, key, count);
  }
  const session = x => x === null || (object(x) && text(x.token) &&
    Array.isArray(x.list) && x.list.length <= 14 && x.list.every(object) &&
    Array.isArray(x.history) && x.history.length <= x.list.length && x.history.every(object) &&
    count(x.index) && x.index <= x.list.length);
  for (const key of ['recognize','listening','review']) optional(p, key, session);
  optional(p, 'games', mapOf(session));
  optional(p, 'play', x => [null, 'build', 'edit'].includes(x));
  optional(p, 'best', mapOf(x => count(x) && x <= 5));
}

export function readBackup(raw) {
  if (typeof raw === 'string') {
    valid(raw.length <= MAX_JSON, 'Слишком большой файл.');
    try { raw = JSON.parse(raw); } catch { throw new TypeError('Это не файл JSON.'); }
  }
  valid(object(raw) && raw.format === FORMAT && raw.version === VERSION &&
    Object.keys(raw).every(k => ['format','version','savedAt','data'].includes(k)),
    'Нужна резервная копия БАЗА. FRANÇAIS версии 1.');
  if ('savedAt' in raw) valid(instant(raw.savedAt));
  const data = check(raw.data);
  checkLearningData(data);
  return clone(data);
}

// IDB serializes read/write transactions across tabs. Accrue only the still
// uncovered suffix, even when two windows both claim the foreground. The wall
// clock locates a slice, but the measured duration comes from performance.now().
export function applySlice(record, {section, end, duration}, wallNow) {
  if (record.data.settings.timerPaused || !sections.includes(section) ||
      !Number.isSafeInteger(end) || Math.abs(end) > 8.64e15 ||
      !Number.isSafeInteger(duration) || duration < 1 || duration > MAX_SLICE ||
      Math.abs(wallNow - end) > MAX_SLICE) return false;
  if (record.through !== null && record.through > wallNow + MAX_SLICE) {
    // The OS clock moved backwards. Begin a fresh interval on the new timeline.
    record.through = null;
  }
  let cursor = Math.max(end - duration, record.through ?? -Infinity);
  if (cursor >= end) return false;
  while (cursor < end) {
    const date = new Date(cursor);
    const key = localDate(date);
    // A calendar day need not contain exactly 24 hours (e.g. DST).
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
    const until = Number.isFinite(next) && next > cursor ? Math.min(end, next) : end;
    const totals = record.data.time[key] ??= {};
    totals[section] = (totals[section] || 0) + until - cursor;
    cursor = until;
  }
  record.through = end;
  return true;
}

// A page can be reloaded between an input event and the IDB commit.
// Only rescue an uncommitted edit of the same task in the same import generation.
export function recoverDraft(row, draft) {
  if(object(draft)&&draft.scope==='daily'){
    if(draft.generation!==row.generation||!Object.hasOwn(dayPrograms,draft.name)||
      ![draft.value,draft.baseline,draft.first].every(x=>typeof x==='string'&&x.length<=280))return false;
    const {run,task}=dayStep(row.data,draft.name);
    if(task?.type!=='write'||task.id!==draft.id||run.answers[task.id]||!!run.retry!==draft.retry)return false;
    const current=run.draft??'';
    if(current===draft.value||(current!==draft.baseline&&current!==draft.first))return false;
    const day=row.data.practice.daily??={v:1,runs:{}};
    (day.runs[draft.name]??={answers:{}}).draft=draft.value;
    return true;
  }
  if (!object(draft) || draft.generation !== row.generation ||
      !['diagnostic','practice','talk','transferA','transferB','tomorrow'].includes(draft.id) ||
      ![draft.value, draft.baseline, draft.first].every(s => typeof s === 'string' && s.length <= 400))
    return false;
  const l = row.data.lesson, id = draft.id;
  if ((l.step ?? 0) !== draft.step || (l.answers?.[id]?.count ?? 0) !== draft.count) return false;
  const current = l.drafts?.[id] ?? '';
  if (draft.value === current || Object.hasOwn(l.conflicts ?? {}, id)) return false;
  if (current === draft.baseline || current === draft.first) (l.drafts ??= {})[id] = draft.value;
  else (l.conflicts ??= {})[id] = draft.value;
  return true;
}

function journal(storage, key, limit) {
  try {
    const area = globalThis[storage], raw = area.getItem(key);
    if (!raw || raw.length > limit) return;
    return {value: JSON.parse(raw), clear() {
      try { if (area.getItem(key) === raw) area.removeItem(key); } catch { /* replay is idempotent */ }
    }};
  } catch { /* The main IDB store can be available independently. */ }
}

function connect(indexedDB, name) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    let blocked = false;
    req.onupgradeneeded = () => req.result.createObjectStore(TABLE);
    req.onerror = () => reject(req.error);
    req.onblocked = () => { blocked = true; reject(new Error('blocked')); };
    req.onsuccess = () => blocked ? req.result.close() : resolve(req.result);
  });
}

// Mutators run synchronously *inside* the read/write transaction. Do not await
// another request in a mutator: the IDB transaction would become inactive.
function transaction(db, mutate) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TABLE, mutate ? 'readwrite' : 'readonly');
    const table = tx.objectStore(TABLE);
    const req = table.get('current');
    let result;
    req.onsuccess = () => {
      const row = req.result || initial();
      if (!mutate) { result = {row, changed: false}; return; }
      try {
        const changed = mutate(row);
        if (changed) { row.revision++; table.put(row, 'current'); }
        result = {row, changed};
      } catch (error) {
        // A rejected input is not a storage failure. Keep the old record intact.
        result = {error};
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => result?.error ? resolve(result) : reject(tx.error || new Error('aborted'));
  });
}

export async function openStore(options = {}) {
  const name = options.name || DB;
  const tailKey = name + ':last-interval';
  const draftKey = name + ':unfinished-edit';
  const now = options.now ?? Date.now;
  const listeners = new Set();
  let db, channel, current = initial(), closed = false, queue = Promise.resolve();
  let editing = null;
  const state = () => clone(current.data);
  const status = () => ({
    persistent: !!db,
    error: db ? '' : 'Не удалось сохранить данные в браузере. До закрытия вкладки выгрузите резервную копию.'
  });

  function emit(reason) {
    for (const listener of listeners) {
      try { listener(state(), reason); } catch (error) { console.error(error); }
    }
  }
  function temporary() {
    const old = db;
    db = null;
    channel?.close();
    channel = null;
    old?.close();
    if (old && !closed) emit('storage');
  }
  function enqueue(work) {
    const job = queue.then(() => {
      if (closed) throw new Error('Хранилище закрыто.');
      return work();
    });
    queue = job.catch(() => {});
    return job;
  }

  // Some browsers cancel an asynchronous IDB transaction during pagehide.
  // Keep only the last interval (at most 5 s), never text, in a synchronous
  // journal. Its generation and the IDB fence make replay idempotent.
  function checkpoint({section, end, duration}) {
    if (!db) return;
    try {
      localStorage.setItem(tailKey, JSON.stringify({generation: current.generation, section, end, duration}));
    } catch { /* IDB remains usable even when localStorage is disabled. */ }
  }
  // Personal text is never placed in localStorage. If and only if leaving mid-
  // transaction, a tab-local recovery note survives an immediate reload.
  function leaving() {
    if (!db || !editing) return;
    try { sessionStorage.setItem(draftKey, JSON.stringify(editing)); } catch { /* best effort */ }
  }
  const hidden = () => { if (globalThis.document?.hidden) leaving(); };
  async function readLatest() {
    const tail = journal('localStorage', tailKey, 256);
    const draft = !editing && journal('sessionStorage', draftKey, 8192);
    if (!tail && !draft) return (await transaction(db)).row;
    const result = await transaction(db, row => {
      const edited = draft ? recoverDraft(row, draft.value) : false;
      const pending = tail?.value;
      if (!pending || pending.generation !== row.generation || !Number.isSafeInteger(pending.end) ||
          pending.end > now() + MAX_SLICE || (row.through !== null && pending.end <= row.through)) return edited;
      return applySlice(row, pending, pending.end) || edited;
    });
    if (result.error) throw result.error;
    tail?.clear();
    if (draft) draft.clear();
    if (result.changed) channel?.postMessage(result.row.revision);
    return result.row;
  }
  const refresh = () => enqueue(async () => {
    if (db) {
      let row;
      try { row = await readLatest(); } catch { temporary(); }
      if (row?.revision > current.revision) {
        const replaced = row.generation !== current.generation;
        current = row;
        emit(replaced ? 'import' : 'remote');
      }
    }
    return state();
  });

  try {
    db = await connect('indexedDB' in options ? options.indexedDB : globalThis.indexedDB, name);
    db.onversionchange = db.onclose = temporary;
    current = await readLatest();
    check(current.data);
  } catch {
    temporary();
    current = initial();
  }
  if (db) {
    globalThis.addEventListener?.('pagehide', leaving);
    globalThis.document?.addEventListener('visibilitychange', hidden);
    try {
      channel = new BroadcastChannel(name);
      // No responses or personal content travel through the notification bus.
      channel.onmessage = ({data}) => {
        if (!closed && data > current.revision) void refresh().catch(() => {});
      };
    } catch { /* Refresh on focus or at the next transaction instead. */ }
  }

  function write(reason, change) {
    // A queued keystroke from an old tab must not overwrite a restored backup.
    const generation = current.generation;
    return enqueue(async () => {
      const mutate = row => {
        if (reason !== 'import' && row.generation !== generation) return false;
        return change(row);
      };
      let result;
      if (db) {
        try { result = await transaction(db, mutate); } catch { temporary(); }
      }
      if (!result) {
        const row = clone(current);
        const changed = mutate(row);
        if (changed) row.revision++;
        result = {row, changed};
      }
      if (result.error) throw result.error;
      const replaced = current.generation !== result.row.generation;
      const advanced = current.revision < result.row.revision;
      current = result.row;
      if (result.changed) channel?.postMessage(current.revision);
      if (advanced) emit(replaced ? 'import' : result.changed ? reason : 'remote');
      if (!result.changed && reason === 'update' && generation !== current.generation)
        throw new Error('В другой вкладке восстановлена копия. Проверьте данные и повторите действие.');
      return state();
    });
  }

  return {
    state, status, refresh,
    get persistent() { return !!db; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    update(fn, {draft} = {}) {
      let pending;
      if (draft && db) {
        const first = editing?.id === draft.id ? editing.first : draft.baseline;
        editing = pending = {...draft, first, generation: current.generation};
      }
      const result = write('update', row => {
        const out = fn(row.data);
        valid(!out?.then, 'Обновление должно быть синхронным.');
        check(row.data);
        // A mutator can assign external arrays or objects; detach them.
        row.data = clone(row.data);
        return true;
      });
      if (!pending) return result;
      return result.finally(() => {
        if (editing !== pending) return;
        editing = null;
        if (db) journal('sessionStorage', draftKey, 8192)?.clear();
      });
    },
    recordTime(sample, {boundary = false} = {}) {
      if (boundary) checkpoint(sample);
      return write('time', row => applySlice(row, sample, now()));
    },
    exportData() {
      return {format: FORMAT, version: VERSION, savedAt: new Date(now()).toISOString(), data: state()};
    },
    async importData(raw) {
      const data = readBackup(raw);
      if (options.validateData) options.validateData(clone(data));
      return write('import', row => {
        row.data = data;
        row.generation++;
        row.through = now();
        return true;
      });
    },
    async close() {
      await queue;
      closed = true;
      globalThis.removeEventListener?.('pagehide', leaving);
      globalThis.document?.removeEventListener('visibilitychange', hidden);
      listeners.clear();
      temporary();
    }
  };
}
