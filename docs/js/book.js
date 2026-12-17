// Книга хранит закладку и попытки отдельно от прежнего пилота.
// Перелистывание не отвечает за ученика и никогда не выдаёт зачёт.
import {bookPages} from './book-content.js';
import {audioCatalog} from './content.js';
import {verdictTitle,answerRows} from './feedback.js';

const esc = x => String(x ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pageById = new Map(bookPages.map((p,i) => [p.id,i]));
const taskKey = (page,i) => page.id + ':' + i;
const tasks = new Map();
const isTask = b => ['choice','order'].includes(b.type);
const hearing = b => b.type === 'choice' && !!b.audio;
const isObject = o => o && typeof o === 'object' && !Array.isArray(o);
const only = (o, keys) => isObject(o) && Object.keys(o).every(k => keys.includes(k));
const optText = o => typeof o === 'string' ? o : o.text;
const lang = x => /[а-яё]/iu.test(x) ? 'ru' : 'fr';
for (const page of bookPages) {
  page.blocks.forEach((b,i) => {if (isTask(b)) tasks.set(taskKey(page,i),b);});
}
export function bookIndex(hash, data) {
  const requested = String(hash).replace(/^#?\/?book\//,'');
  return pageById.get(requested) ?? pageById.get(data?.practice?.book?.page) ?? 0;
}
export const bookURL = index => '#/book/' + bookPages[index].id;
export function markPage(data, index) {
  const page = bookPages[index];
  if (!page) return;
  const b = data.practice.book ??= {v:1, page:page.id, answers:{}};
  b.page = page.id;
}
const blank = () => ({draft:[], tries:0, read:false, heard:false});
function validIds(b,ids,complete) {
  const max = b.type === 'choice' ? b.options.length : b.parts.length;
  const size = b.type === 'choice' ? 1 : max;
  return Array.isArray(ids) && (complete ? ids.length === size : ids.length < size) &&
    ids.every(n => Number.isInteger(n) && n >= 0 && n < max) && new Set(ids).size === ids.length;
}
export function validBook(b) {
  if (!only(b,['v','page','answers']) || b.v !== 1 || !pageById.has(b.page) || !isObject(b.answers)) return false;
  for (const [key,a] of Object.entries(b.answers)) {
    const t = tasks.get(key);
    if (!t || !only(a,['tries','read','heard','first','last','draft']) ||
      !Number.isSafeInteger(a.tries) || a.tries < 0 || typeof a.read !== 'boolean' ||
      typeof a.heard !== 'boolean' || (!hearing(t) && (a.read || a.heard))) return false;
    if (a.draft !== null && !validIds(t,a.draft,false)) return false;
    if (!a.tries) {
      if (a.first !== undefined || a.last !== undefined || a.draft === null) return false;
      continue;
    }
    for (const attempt of [a.first,a.last]) {
      if (!only(attempt,['ids','read']) || !validIds(t,attempt.ids,true) ||
        typeof attempt.read !== 'boolean' || (attempt.read && !a.read) ||
        (hearing(t) && !a.heard && !attempt.read)) return false;
    }
    if (a.first.read && !a.last.read) return false;
    if (a.tries === 1 && (a.first.read !== a.last.read ||
      a.first.ids.some((id,i) => id !== a.last.ids[i]))) return false;
  }
  return true;
}
export function right(b,ids) {
  if (!validIds(b,ids,true)) return false;
  if (b.type === 'choice') return ids[0] === b.correct;
  return ids.every((id,i) => b.parts[id] === b.parts[i]);
}
// Индекс различает два вхождения одинакового слова. Порядок кнопок
// не должен раскрывать ключ до первой попытки.
export function shuffledTiles(parts, key) {
  const ids = parts.map((_,i) => i);
  let seed = 0;
  for (const c of String(key)) seed = (Math.imul(seed,33) + c.codePointAt(0)) >>> 0;
  for (let i = ids.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    const j = seed % (i+1);
    [ids[i],ids[j]] = [ids[j],ids[i]];
  }
  if (ids.every((id,i) => parts[id] === parts[i])) ids.push(ids.shift());
  return ids;
}
export function bookStep(b, previous, action, value) {
  const a = structuredClone(previous ?? blank());
  if (hearing(b) && (action === 'read' || action === 'heard')) {
    a[action] = true;
    return a;
  }
  if (action === 'retry') {a.draft = []; return a;}
  if (b.type === 'order' && action === 'undo') {
    a.draft = (a.draft ?? a.last.ids).slice(0,-1);
    return a;
  }
  if (action !== 'pick' || a.draft === null || (hearing(b) && !a.heard && !a.read)) return a;
  const ids = [...a.draft,value];
  if (validIds(b,ids,true)) {
    a.tries++;
    a.last = {ids,read:a.read};
    a.first ??= a.last;
    a.draft = null;
  } else if (validIds(b,ids,false)) a.draft = ids;
  return a;
}
export function bookReport(data) {
  const entries = data?.practice?.book?.answers ?? {};
  const result = {total:tasks.size, first:0, helped:0, remaining:0, next:null};
  for (const [key,b] of tasks) {
    const a = entries[key];
    if (a?.last && right(b,a.last.ids)) {
      if (!a.first.read && right(b,a.first.ids)) result.first++;
      else result.helped++;
    } else {
      result.remaining++;
      result.next ??= pageById.get(key.split(':')[0]);
    }
  }
  return result;
}
const getEntry = (data,key) => data?.practice?.book?.answers?.[key] ?? blank();
const canPick = (b,a) => !hearing(b) || a.heard || a.read;
const icon = '<svg focusable="false" aria-hidden="true" width="17" height="17" viewBox="0 0 20 20"><path d="M3 7h3l4-4v14l-4-4H3z" fill="currentColor"/><path d="M13 6q4 4 0 8M15 3q7 7 0 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
function clip(id, transcript = false) {
  if (!id || !Object.hasOwn(audioCatalog,id)) return '';
  const info = audioCatalog[id];
  return `<div class="book-clip" data-audio-wrapper="${esc(id)}">
    <audio preload="metadata" data-study-audio data-audio-id="${esc(id)}" src="./audio/${encodeURIComponent(id)}.mp3"></audio>
    <div class="book-clip-row"><button type="button" class="book-play" data-book-play>${icon}<span>Послушать</span></button>
    <select data-audio-rate aria-label="Скорость аудио" title="Скорость аудио"><option value="1">1×</option><option value=".8">0,8×</option><option value=".65">0,65×</option></select></div>
    ${transcript ? `<details class="transcript"><summary>Показать текст записи</summary><p lang="fr">${esc(info.fr)}</p><p>${esc(info.ru)}</p></details>` : ''}
    <p data-audio-error role="status" class="hint" hidden></p></div>`;
}
function mark(fr,focus) {
  const pos = focus ? fr.toLocaleLowerCase('fr').indexOf(focus.toLocaleLowerCase('fr')) : -1;
  return pos < 0 ? esc(fr) : esc(fr.slice(0,pos)) + '<strong>' +
    esc(fr.slice(pos,pos+focus.length)) + '</strong>' + esc(fr.slice(pos+focus.length));
}
function illustration(b) {
  return ['map','map-known','lips','quartier'].includes(b.map) ?
    `<img class="book-art" src="./art/${b.map}.svg" alt="${esc(b.alt)}">` : '';
}
function phrase(b) {
  const map = illustration(b);
  return `<section class="book-example${map?' book-illustrated':''}">
    <div class="book-model"><p class="book-fr" lang="fr">${mark(b.fr,b.focus)}</p>
    <p class="book-ru">${esc(b.ru)}</p>${clip(b.audio)}
    ${b.note?`<p class="book-note">${esc(b.note)}</p>`:''}</div>
    ${map}
    ${b.parts?.length?`<dl class="book-parts">${b.parts.map(p=>`<div><dt lang="fr">${esc(p.fr)}</dt><dd>${esc(p.ru)}${clip(p.audio)}</dd></div>`).join('')}</dl>`:''}
  </section>`;
}
function feedback(b,a) {
  if (a.draft !== null) return '';
  const ids = a.last.ids, ok = right(b,ids), read = a.last.read;
  const option = b.type==='choice' ? b.options[ids[0]] : null;
  const note = ok ? b.why : option?.why || b.wrong ||
    (b.type==='order' ? 'Проверь, с какой части начиналась фраза. Попробуй собрать её ещё раз.' : 'Сверь свой выбор с ситуацией. Попробуй ещё раз.');
  const state = ok ? (read?'nuance':'correct') : b.nuance ? 'nuance':'incorrect';
  const title = ok ? (read ? 'Верно с опорой на текст' : a.tries>1 ? 'Теперь верно' : 'Верно')
    : b.nuance ? 'Другой смысл · не засчитано' : 'Не засчитано';
  const fill = text => b.frame ? b.frame.replace('___',()=>text) : text;
  const reply = option ? fill(optText(option)) : ids.map(i=>b.parts[i]).join(' ')+'.';
  const goal = option ? fill(optText(b.options[b.correct])) : b.parts.join(' ')+'.';
  const words = text => text.match(/[\p{L}\p{M}]+/gu) ?? [];
  const own = words(reply), target = words(goal);
  const changes = !ok && lang(reply)==='fr' && own.length===target.length ?
    own.flatMap((w,i)=>w===target[i]?[]:[i]) : [];
  return `<div class="feedback verdict" data-result="${state}">
    ${verdictTitle({state,title,assisted:ok&&read})}
    ${answerRows({answer:reply,model:ok?'':goal,lang:lang(reply),modelLang:lang(goal),marks:changes,modelMarks:changes})}
    <p class="verdict-note">${esc(note)}</p>
    ${b.type==='order' && ok ? clip(b.audio):''}
    <button type="button" data-book-act="retry" class="quiet">${ok?'Повторить':'Попробовать ещё раз'}</button>
  </div>`;
}
function exercise(b,key,a) {
  const ready = canPick(b,a);
  const now = a.draft ?? a.last.ids;
  const selected = a.draft === null;
  const hint = hearing(b) && !selected ? `<p class="book-listen-tip">${!ready?'Сначала дослушай запись или открой текст.':a.read?'Текст открыт или уже был показан. Проверим понимание по тексту.':'Теперь выбери ответ.'}</p>`:'';
  if (b.type === 'choice') {
    const frame = b.frame && !selected ? `<p lang="fr" class="book-frame">${esc(b.frame).replace('___','<strong>___</strong>')}</p>` : '';
    const options = selected ? '' : `<div class="book-options">${b.options.map((o,n)=>`<button type="button" class="secondary" lang="${lang(optText(o))}" data-book-act="pick" data-tile="${n}" ${ready?'':'disabled'}>${esc(optText(o))}</button>`).join('')}</div>`;
    return frame + hint + options + feedback(b,a);
  }
  if (selected) return feedback(b,a);
  const tiles = shuffledTiles(b.parts,key);
  const sentence = now.map(i => b.parts[i]).join(' ');
  return `<div class="book-line">${sentence?`<p lang="fr">${esc(sentence)}</p>`:'<p class="hint">Нажимай на части фразы по порядку.</p>'}
    ${now.length?'<button type="button" class="quiet" data-book-act="undo">Убрать последнее</button>':''}</div>
    <div class="book-options">${tiles.map(i=>`<button type="button" lang="fr" class="secondary" data-book-act="pick" data-tile="${i}" ${now.includes(i)?'disabled':''}>${esc(b.parts[i])}</button>`).join('')}</div>`;
}
function block(b,page,i,data) {
  if (b.type==='phrase') return phrase(b);
  if (b.type==='compare') return `<div class="book-compare">${b.items.map(phrase).join('')}${illustration(b)}</div>`;
  if (!isTask(b)) return `<section class="book-text">${b.title?`<h2>${esc(b.title)}</h2>`:''}<p>${esc(b.text)}</p></section>`;
  const key = taskKey(page,i);
  return `<section class="book-exercise" data-book-task="${esc(key)}">
    <h2>${esc(b.question)}</h2>${hearing(b)?clip(b.audio,true):''}
    <div data-book-work>${exercise(b,key,getEntry(data,key))}</div>
    <p class="book-status" role="status" hidden></p></section>`;
}
function recap(data) {
  const s=bookReport(data);
  return `<section class="book-recap"><h2>Твои упражнения</h2>
    <dl><div><dt>Верно с первой попытки</dt><dd>${s.first}</dd></div>
    <div><dt>После повтора или с текстом записи</dt><dd>${s.helped}</dd></div>
    <div><dt>Пока не решено</dt><dd>${s.remaining}</dd></div></dl>
    ${s.next!==null?`<a class="book-inline" href="${bookURL(s.next)}">К первому нерешённому · стр. ${s.next+1}</a>`:''}
    <p class="hint">Это результат упражнений, не оценка произношения или уровня языка.</p></section>`;
}
export function bookMarkup(index,data) {
  const page=bookPages[index], total=bookPages.length, last=index===total-1;
  return `<article class="book-leaf" data-book-page="${esc(page.id)}">
    <header class="book-heading"><div class="book-position">
      <span>${esc(page.chapter)}</span><span>Стр. ${index+1} из ${total}</span></div>
      <h1 tabindex="-1">${esc(page.title)}</h1>
      ${page.lead?`<p class="book-lead">${esc(page.lead)}</p>`:''}</header>
    ${page.blocks.map((b,i)=>block(b,page,i,data)).join('')}
    ${last ? recap(data) : ''}
    <nav class="book-turn" aria-label="Листать книгу">
      ${index>0?`<a href="${bookURL(index-1)}" rel="prev" class="quiet"><span aria-hidden="true">←</span> Назад</a>`:''}
      ${last?'<a class="primary" href="#/contents">Оглавление</a>':`<a href="${bookURL(index+1)}" rel="next" class="primary">Далее <span aria-hidden="true">→</span></a>`}
    </nav></article>`;
}
function bindClips(host) {
  host.querySelectorAll('[data-book-play]').forEach(button=>{
    if (button.dataset.ready) return;
    button.dataset.ready='1';
    const wrapper=button.closest('[data-audio-wrapper]'), el=wrapper.querySelector('audio');
    const text=button.querySelector('span');
    const error=wrapper.querySelector('[data-audio-error]');
    button.onclick=async()=>{
      if (!el.paused) {el.pause();return;}
      try {
        if (el.error) el.load();
        if (el.ended) el.currentTime=0;
        await el.play();
        error.hidden=true;
      } catch {
        error.hidden=false;
        error.textContent='Не удалось запустить запись. Можно продолжить по тексту.';
      }
    };
    el.addEventListener('playing',()=>{text.textContent='Пауза';});
    el.addEventListener('pause',()=>{text.textContent=el.ended?'Ещё раз':'Продолжить запись';});
    el.addEventListener('ended',()=>{text.textContent='Ещё раз';});
  });
}
function reveal(work,b,a,action) {
  if(action==='heard'||action==='read')return;
  const heading=work.querySelector('.verdict-title');
  const el=heading ?? (action==='retry' || action==='undo' || action==='pick' ?
    work.querySelector('button[data-tile]:not(:disabled)') : null);
  if (!el) return;
  el.focus({preventScroll:true});
  const notice=document.getElementById('announce');
  if (notice) notice.textContent=heading?work.querySelector('.verdict-note').textContent:
    b.type==='order'?a.draft.map(i=>b.parts[i]).join(' '):'Можно попробовать ещё раз.';
  const box=el.getBoundingClientRect(), h=window.visualViewport?.height ?? window.innerHeight;
  if (heading && (box.top<8 || box.top>h*.43 || box.bottom>h-32)) {
    heading.closest('.verdict').scrollIntoView({block:'start'});
  } else if(box.top<8 || box.bottom>h-28) el.scrollIntoView({block:'center'});
}
export function renderBook(root,ctx,index) {
  const page=bookPages[index], initial=ctx.state();
  document.title=page.title+' · БАЗА. FRANÇAIS';
  root.innerHTML=bookMarkup(index,initial);
  const host=root.querySelector('.book-leaf');
  bindClips(host);
  if(host.querySelector('.book-recap')){
    let previous=recap(initial);
    host.addEventListener('book-sync',()=>{
      const next=recap(ctx.state());
      if(next!==previous)host.querySelector('.book-recap').outerHTML=next;
      previous=next;
    });
  }
  for(const wrap of host.querySelectorAll('[data-book-task]')) {
    const key=wrap.dataset.bookTask, b=tasks.get(key);
    const work=wrap.querySelector('[data-book-work]'), notice=wrap.querySelector('.book-status');
    let entry=getEntry(initial,key);
    const apply=(next,action)=>{
      const same=JSON.stringify(next)===JSON.stringify(entry);
      entry=next;
      if (same || ((action==='read'||action==='heard') && entry.draft===null)) return;
      work.innerHTML=exercise(b,key,entry);
      bindClips(work);
      if (action!=='remote') reveal(work,b,entry,action);
      const totals=host.querySelector('.book-recap');
      if(totals) totals.outerHTML=recap(ctx.state());
    };
    const submit=async(action,value)=>{
      const expected=JSON.stringify(entry);
      const evidence=action==='read'||action==='heard';
      let conflict=false;
      try {
        const data=await ctx.update(s=>{
          if (!s.practice.book) markPage(s,index);
          const old=getEntry(s,key);
          if (!evidence && expected!==JSON.stringify(old)) {conflict=true;return;}
          s.practice.book.answers[key]=bookStep(b,old,action,value);
        });
        if (!host.isConnected) return;
        apply(getEntry(data,key),conflict?'remote':action);
        notice.hidden=!conflict;
        if (conflict) notice.textContent='Ответ изменился в другой вкладке. Показан сохранённый вариант.';
      } catch {
        notice.hidden=false;
        notice.textContent='Попытка не сохранилась. Открой страницу заново и проверь данные.';
      }
    };
    // Stop a rapid second click from applying to a new state. Evidence and
    // actions for this one task are processed in the order they arrived.
    let pending=Promise.resolve();
    function queue(action,value) {pending=pending.then(()=>submit(action,value));}
    wrap.addEventListener('audio-evidence',e=>{
      if (!hearing(b))return;
      if (e.detail.kind==='ended') queue('heard');
      if (e.detail.kind==='transcript') queue('read');
    });
    work.addEventListener('click',e=>{
      const btn=e.target.closest('button[data-book-act]');
      if (!btn || btn.disabled || !work.contains(btn)) return;
      if (wrap.querySelector('details.transcript[open]') && !entry.read) queue('read');
      queue(btn.dataset.bookAct,Number(btn.dataset.tile));
    });
    host.addEventListener('book-sync',()=>apply(getEntry(ctx.state(),key),'remote'));
  }
}
export function renderContents(root,ctx) {
  const data=ctx.state(), index=bookIndex('',data), here=bookPages[index];
  const groups = new Map();
  bookPages.forEach((p,i)=>{
    if (!groups.has(p.chapter)) groups.set(p.chapter,[]);
    groups.get(p.chapter).push(i);
  });
  root.innerHTML=`<section class="book-index" data-book-current="${index}"><h1 tabindex="-1">Оглавление</h1>
    <a class="book-return" href="${bookURL(index)}"><strong>Вернуться к чтению</strong><span>Стр. ${index+1} · ${esc(here.title)}</span></a>
    <nav aria-label="Страницы книги">${Array.from(groups,([title,ids])=>`<section><h2>${esc(title)}</h2>
      <ol>${ids.map(i=>`<li><a href="${bookURL(i)}" ${i===index?'aria-current="page"':''}>
        <span>${esc(bookPages[i].title)}${i===index?' <small>· Последняя открытая страница</small>':''}</span><span>${i+1}</span></a></li>`).join('')}</ol></section>`).join('')}</nav>
    <details class="book-extra"><summary>Дополнительные материалы</summary>
      <p class="hint">Прежние занятия, словарь и блиц сохранены отдельно. В них могут встретиться незнакомые слова и задания с вводом текста. Для чтения книги они не нужны.</p>
      <div><a href="#/archive">Архив пилота</a></div>
      <button type="button" class="quiet" data-book-ai>Разобрать страницу ${index+1} с ИИ</button>
    </details></section>`;
  root.querySelector('[data-book-ai]').onclick=()=>{
    const topic=here.title;
    const parts=here.blocks.flatMap(b=>b.items??[b]);
    const example=parts.map(b=>b.fr??b.frame??b.parts?.filter(x=>typeof x==='string').join(' ')).filter(Boolean).join(' / ');
    const question=parts.find(isTask);
    ctx.prompt({level:'С нуля, первые шаги до A1',topic,context:here.lead || here.chapter,
      construction:example || question?.options?.map(optText).join(' / ') || topic,
      task:(question?.question??'Объясни пример на этой странице.')+' Начни с перевода и модели. Дай выбрать или подставить готовую часть без самостоятельного письма.'});
  };
}
