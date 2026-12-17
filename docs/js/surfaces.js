/* Пилот 01. Дополнительная практика обособлена от основной траектории.
   Здесь используется только явный список учебных реплик, а не весь каталог аудио.
   Ни игра, ни самооценка не обновляют оценку основного урока. */
import {dayPlan,dayStep,plannedMinutes} from './day-content.js';
import {verdict,verdictTitle,focusVerdict} from './feedback.js';
import { vocab, audioCatalog, practiceAudio, lessonSteps } from './content.js';

const WORDS = new Map(vocab.map(word => [word.id, word]));
const ids = [...WORDS.keys()];
const BATCH = 5;
const WIN = 4;
const intervals = [1, 1, 3, 7, 14];
const grammarPair = 'Je cherche une pharmacie. / Je cherche la pharmacie.';

// Варианты по смыслу, не задания на точный перевод. Для воспроизведения ниже
// указана и цель, и требуемый формат: пишем именно выражение из словаря.
const situations = {
  look: [
    'С чего начать просьбу, если хочешь сказать «Я ищу…»?',
    'Ищешь нужное место в незнакомом городе. Напиши начало «Я ищу…» без самого названия.',
    'На улице ищешь пекарню. Напиши только «Я ищу…».'
  ],
  pharmacy: [
    'Тебе нужен пластырь. Как называется место, где его купить?',
    'За лекарством идёшь в аптеку. Напиши только название места с определённым артиклем.',
    'У тебя рецепт. Вспомни словарную форму слова «аптека» с определённым артиклем.'
  ],
  bakery: [
    'К завтраку нужен свежий хлеб. Где его пекут и продают?',
    'Пахнет свежим хлебом. Напиши только «пекарня» с определённым артиклем.',
    'Как подписать пекарню в своём словаре? Напиши название с определённым артиклем.'
  ],
  bookshop: [
    'Ищешь магазин, где можно купить книгу. Как называется такое место?',
    'Зашёл купить роман. Напиши словарную форму «книжный магазин» с определённым артиклем.',
    'Хочешь купить путеводитель. Вспомни название книжного магазина с определённым артиклем.'
  ],
  which: [
    'Собеседник говорит про определённую аптеку. Их рядом две. Как переспросить «Какую именно?»',
    'Пекарен несколько. Переспроси одним словом: «Какую именно?»',
    'На плане две аптеки. Уточни одним словом: «Которую?»'
  ],
  please: [
    'Что добавить к просьбе, чтобы вежливо обратиться к незнакомому человеку на «вы»?',
    'В конце просьбы к прохожему добавь «пожалуйста». Напиши только вежливое выражение на «вы».',
    'Просишь сотрудника о помощи. Напиши только «пожалуйста» в форме на «вы».'
  ],
  yes: [
    'Тебе предлагают помочь. Как одновременно согласиться и поблагодарить?',
    '«Показать дорогу?» Ответь двумя словами: «Да, спасибо».',
    'Запросили подтверждение. Скажи «Да, спасибо» двумя словами.'
  ]
};
const earScenes = [
  ['seekAny', 'pharmacy', 'une'], ['seekKnown', 'pharmacy', 'la'],
  ['bakeryAny', 'bakery', 'une'], ['bakeryKnown', 'bakery', 'la']
].filter(([id]) => practiceAudio.includes(id) && audioCatalog[id]);
const earMeanings = {
  une: 'Представляет место как одно из подходящих',
  la: 'Рассчитывает, что собеседник узнает это место'
};
const ears = Object.fromEntries(earScenes.map(([id, noun, article]) => [id, {noun, article}]));
const places = {pharmacy:'Аптеку', bakery:'Пекарню', bookshop:'Книжный магазин'};

// Собрать одну фразу из четырёх слов; среди пяти фишек ровно один лишний артикль.
const buildTasks = [
  ['Нужен пластырь. Подойдёт одна из открытых аптек.', 'une', 'pharmacie', 'Место ещё не выбрано: достаточно подсказать подходящую аптеку.'],
  ['Сотрудник обвёл аптеку на карте. Ищешь именно её, и вы оба видите отметку.', 'la', 'pharmacie', 'Общая отметка позволяет понять, какая аптека нужна.'],
  ['Только приехал и хочешь купить хлеб. Пекарню ещё не выбрал.', 'une', 'boulangerie', 'Ты не предлагаешь собеседнику узнать конкретную пекарню.'],
  ['Вы оба каждый день бываете в одной пекарне и только что её обсудили. Ищешь её.', 'la', 'boulangerie', 'Собеседник понимает, какую именно пекарню ты имеешь в виду.'],
  ['Хочешь перекусить. Попроси подсказать одну из ближайших пекарен.', 'une', 'boulangerie', 'Здесь подойдёт любая из ближайших пекарен.'],
  ['В вашем посёлке одна аптека. Вы оба это знаете. Ищешь её.', 'la', 'pharmacie', 'Даже без предыдущего упоминания понятно, о какой аптеке речь.'],
  ['Тебе нужны витамины. Спроси об аптеке, не выделяя какую-то одну.', 'une', 'pharmacie', 'Ты ещё не выделяешь конкретную аптеку для собеседника.'],
  ['На площади вы вместе заметили пекарню с синей дверью. Ищешь именно её.', 'la', 'boulangerie', 'У вас есть общий ориентир: та самая синяя дверь.']
];
// Редактор: первая правка в данных — решение, порядок на экране перемешивается.
// Оставить грамматически правильную фразу можно только при подходящем намерении.
const keep = 'Оставить как есть';
const editTasks = [
  ['Ищешь одну из аптек поблизости. Нужна полная фраза.', 'Je cherche pharmacie.',
    ['Вставить une', 'Вставить la', keep], 'Je cherche une pharmacie.', 'В этой фразе перед названием нужен артикль. Заранее выбранной аптеки нет.'],
  ['Вы вдвоём только что выбрали пекарню. Другую не предлагать.', 'Je cherche une boulangerie.',
    ['Заменить une на la', 'Убрать une', keep], 'Je cherche la boulangerie.', 'Исходная фраза грамматически возможна, но не выделяет нужную вам обоим пекарню.'],
  ['Знакомый отметил на карте аптеку. Ищешь именно её.', 'Je cherche le pharmacie.',
    ['Заменить le на la', 'Заменить le на une', keep], 'Je cherche la pharmacie.', 'Pharmacie женского рода. Для уже понятной обоим аптеки нужен артикль la.'],
  ['Подойдёт любая пекарня в этом районе.', 'Je cherche une boulangerie.',
    [keep, 'Заменить une на la', 'Убрать une'], 'Je cherche une boulangerie.', 'Здесь не нужно указывать на определённое место. Фраза подходит.'],
  ['Вы оба стоите у схемы с единственной аптекой. Ищешь именно её.', 'Je cherche la pharmacie.',
    [keep, 'Заменить la на une', 'Убрать la'], 'Je cherche la pharmacie.', 'Оба видите, о какой аптеке речь. Менять фразу не надо.'],
  ['Хочешь купить хлеб. Конкретной пекарни на примете нет.', 'Je cherche une pharmacie.',
    ['Заменить pharmacie на boulangerie', 'Заменить une на la', keep], 'Je cherche une boulangerie.', 'Артикль подходит, но pharmacie означает аптеку. Пекарня — boulangerie.'],
  ['Нужна аптека, но не какая-то определённая.', 'Je cherche un pharmacie.',
    ['Заменить un на une', 'Заменить un на la', keep], 'Je cherche une pharmacie.', 'Существительное pharmacie женского рода. В этой ситуации подходит une.'],
  ['Ищешь именно ту пекарню, о которой вы договорились.', 'Je cherche la pharmacie.',
    ['Заменить pharmacie на boulangerie', 'Заменить la на une', keep], 'Je cherche la boulangerie.', 'Форма la подходит, но собеседник сейчас направил бы тебя в аптеку.']
];
const games = {
  build: { title: 'Собери реплику', intro: 'Выбери четыре слова в нужном порядке. Одно останется.', tasks:buildTasks },
  edit: { title: 'Редактор', intro: 'Прочитай ситуацию и фразу. Исправь её одним действием или оставь как есть.', tasks:editTasks }
};

// Чистые функции: дата всегда местная. В календаре переходим по дням,
// а не прибавляем 24 часа на границе летнего времени.
function dateKey(offset=0) {
  const d = new Date();
  d.setDate(d.getDate()+offset);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function readableDate(value) {
  const d = new Date(String(value)+'T12:00:00');
  return Number.isFinite(+d) ? d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'}) : 'позже';
}
const dueToday = l => Boolean(l.completedAt && l.dueDate && l.dueDate<=dateKey() && !l.delayed?.completedAt);
const isObject = o => Boolean(o && typeof o==='object' && !Array.isArray(o));
const number = n => Number.isSafeInteger(n) && n>0 ? n : 0;
const dayDue = (card,day) => !!card?.due && card.due<=day;

export function reviewCount(state) {
  const today = dateKey();
  return ids.filter(id => dayDue(state?.practice?.cards?.[id], today)).length;
}
function shuffle(array) {
  const items = [...array];
  for (let i=items.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
function cardFor(p,id) {
  if (!isObject(p.cards)) p.cards={};
  if (!isObject(p.cards[id])) p.cards[id]={};
  return p.cards[id];
}
function remember(p,id,skill,ok) {
  const card=cardFor(p,id);
  const stat=card[skill]??{};
  card[skill]={n:number(stat.n)+1, ok:number(stat.ok)+(ok?1:0)};
  // Узнавание не увеличивает интервал письменного воспроизведения.
  if (!card.due || (!ok && card.due>dateKey())) card.due=dateKey();
}
export function nextRecall(card,independent) {
  const today = dateKey();
  if (!independent) {
    // Новая попытка после показа образца не доказывает самостоятельное знание.
    card.level=0;
    card.hintDay=today;
    card.due=dateKey(1);
  } else if (card.last!==today && card.hintDay!==today && (!card.due || card.due<=today)) {
    card.level=Math.min(intervals.length-1,number(card.level)+1);
    card.due=dateKey(intervals[card.level]);
  } else if (!card.due || card.due<=today) {
    card.due=dateKey(1);
  }
  card.last=today;
  card.rounds=number(card.rounds)+1;
}
const norm = text => String(text??'').normalize('NFC').toLocaleLowerCase('fr-FR')
  .replace(/[’‘ʼ]/gu,"'").replace(/\s*'\s*/gu,"'").replace(/\s+/gu,' ').trim()
  .replace(/(?:\.{1,3}|…|[?!])$/u,'').trim();
const counter = (i,n) => `${i+1} из ${n}`;
function begin(list) {
  return {token:Date.now().toString(36)+Math.random().toString(36).slice(2), list,index:0,history:[]};
}
function current(session) { return session.list[session.index]; }
function sessionOK(s,valid,max=ids.length) {
  return isObject(s) && typeof s.token==='string' && Array.isArray(s.list) && s.list.length>0 &&
    s.list.length<=max && s.list.every(valid) && Array.isArray(s.history) &&
    s.history.length<=s.list.length && s.history.every(isObject) &&
    (s.history.length===s.index || s.history.length===s.index+1) &&
    Number.isInteger(s.index) && s.index>=0 && s.index<=s.list.length;
}
function same(s,original) { return s && s.token===original.token && s.index===original.index; }
const finished = s => s.index>=s.list.length;
const score = s => s.history.filter(item=>item.ok===true).length;
const action = (text, name, cls='secondary', val='', extra='') =>
  `<button type="button" class="${cls}" data-sx="${name}" data-v="${val}" ${extra}>${text}</button>`;
const go = (to,text,cls='secondary') => `<a href="#/${to}" class="${cls}">${text}</a>`;
const promptBtn = (mode='practice', text='Разобрать с ИИ') => action(text,'prompt','quiet',mode);
const heading = (name,kicker='Дополнительная практика') =>
  `<header class="page-head sx-head"><div><p class="eyebrow">${kicker}</p><h1>${name}</h1></div>
     ${go('lesson','К уроку','quiet')}</header>`;
const focusLine = (text, className='') => `<h2 data-sx-step tabindex="-1" class="${className}">${text}</h2>`;
function frPhrase(text, esc) {
  const html=esc(text).replace(/\b(une|la)\b/giu,'<span class="sx-article">$1</span>');
  return `<p class="sx-fr" lang="fr">${html}</p>`;
}
function listTools(label,example) {
  return `<div class="sx-filter"><label for="sx-search">${label}</label>
    <input type="search" id="sx-search" placeholder="${example}" autocomplete="off">
    <p class="meta" role="status" id="sx-empty" hidden>Совпадений нет. Попробуй другое слово.</p></div>`;
}
function bindSearch(host) {
  const input=host.querySelector('#sx-search');
  if (!input) return;
  const lower = s => s.normalize('NFC').toLowerCase().replace(/ё/g,'е').replace(/[’ʼ]/gu,"'");
  const rows=[...host.querySelectorAll('[data-sx-match]')].map(row=>[row,lower(row.dataset.sxMatch+' '+row.textContent)]);
  input.addEventListener('input',()=>{
    const q=lower(input.value.trim()).split(/\s+/u);
    rows.forEach(([row,text])=>{row.hidden=!q.every(t=>text.includes(t));});
    host.querySelector('#sx-empty').hidden=rows.some(([row])=>!row.hidden);
  });
}
function routePage({l,p,ctx}) {
  const pos=Math.min(number(l.step),lessonSteps.length-1);
  const done=!!l.completedAt, delayed=!!l.delayed?.completedAt, due=dueToday(l);
  const state={lesson:l,practice:p}, plan=dayPlan(state,dateKey());
  const streetDone=dayStep(state,'street').finished, deskDone=dayStep(state,'desk').finished;
  const stages=lessonSteps.map((name,i)=>{
    const complete=done || i<pos, now=!done && i===pos;
    return `<li ${now?'aria-current="step"':''}><span class="sx-index">${String(i+1).padStart(2,'0')}</span>
      <span>${name}</span><span class="sx-stage">${complete?'Пройдено':now?'Сейчас':'Впереди'}</span></li>`;
  }).join('');
  const branch = (id,label,available,finished) => '<li '+(plan.name===id&&!plan.summary?'aria-current="step"':'')+
    '><span class="sx-index">+</span><span>'+label+' · около '+plannedMinutes(id)+' мин</span><span class="sx-stage">'+
    (finished?'Пройдено':plan.name===id?'Сейчас':available)+'</span></li>';
  return heading('Маршрут','Два занятия · A1')+`<section class="panel sx-flow">
     <p class="eyebrow">Занятие дня · 0${plan.day}</p>
     <h2>${ctx.esc(plan.title)}</h2><p>${ctx.esc(plan.detail)}</p>
     <div class="actions">${go(plan.resume??plan.route,plan.action,'primary')}</div>
     </section><section class="panel sx-flow"><h2>01 · В гостинице и на улице</h2>
     <p class="meta">Семь шагов урока займут около 20 минут. Затем выйдешь с картой в квартал.</p>
     <ol class="sx-route">${stages}
     ${branch('street','Прогулка по кварталу',due?'После проверки':'После урока',streetDone)}</ol>
     <h2>02 · За стойкой</h2><ol class="sx-route">
      <li ${due?'aria-current="step"':''}><span class="sx-index">01</span><span>Проверка после перерыва</span>
      <span class="sx-stage">${delayed?'Пройдено':due?'Сейчас':done?readableDate(l.dueDate):'На следующий день'}</span></li>
     ${branch('desk','Помоги гостям','После проверки и прогулки',deskDone)}</ol>
     ${done&&!due?'<div class="actions">'+go('lesson','Итог урока')+(delayed?go('delayed','Итог проверки'):'')+(streetDone?go('walk-summary','Итог прогулки'):'')+'</div>':''}
     </section>
     <nav class="sx-flow" aria-label="Дополнительно"><h2>Отдельно от урока</h2>
     <div class="actions">${go('vocab','Словарь')}${go('grammar','Грамматика')}${go('listening','Аудирование')}
     ${go('review','Повторение'+(reviewCount({practice:p})?' · '+reviewCount({practice:p}):''))}${go('blitz','БАЗА. БЛИЦ')}</div>
     <p class="meta">Можно отвлечься на практику и вернуться к своему шагу. Результаты игр не заменяют проверку в уроке.</p></nav>`;
}

function grammarPage({ctx,p,on,save,ask}) {
  const known = p.grammarKnown===true, scene=known?'seekKnown':'seekAny';
  const situation = known
    ? 'Вы оба смотрите на обведённую на карте аптеку. Тебе нужна именно она.'
    : 'Нужен пластырь. Ты не выбрал аптеку и просишь подсказать подходящую.';
  const response = known?'point':'near';
  const {esc}=ctx;
  on('swap',()=>save(pr=>{pr.grammarKnown=!known;},'[data-sx="swap"]'));
  ask(()=>({mode:'grammar',context:situation,construction:grammarPair,
    task:'Спроси, по какому признаку собеседник поймёт, об одной из аптек речь или об определённой. Приведи контрпример к правилу «первое упоминание». Затем предложи другой случай.'}));
  return heading('Грамматика','Справочник · Урок 01')+`
    ${listTools('Найти правило или фразу','Артикль, ищу, pharmacie…')}
    <section class="panel sx-flow" data-sx-match="определённый неопределённый артикль la une сравнение аптека">
     ${focusLine('Ясно ли, о какой аптеке речь?')}
     <p>${situation}</p>${frPhrase(audioCatalog[scene].fr,esc)}
     <div class="actions">${action('Сменить ситуацию','swap','primary')}${promptBtn('grammar')}</div>
     <div class="sx-speech"><span class="meta">Что могут ответить</span>
       <p lang="fr">${esc(audioCatalog[response].fr)}</p><p>${esc(audioCatalog[response].ru)}</p>
       ${ctx.audio(response,{transcript:false})}</div>
     <p>Подчёркнутое слово перед названием — <strong>артикль</strong>. ${known?'Сейчас ты рассчитываешь, что собеседник поймёт, о каком месте речь.':'Сейчас достаточно предложить одну из подходящих аптек.'}</p>
    </section>
    <section class="panel sx-flow" data-sx-match="правило une la un le французские артикли род форма окончания булочная аптека pharmacie boulangerie">
     <h2>Две фразы рядом</h2>
     <div class="sx-contrast">
       <div>${frPhrase(audioCatalog.seekAny.fr,esc)}<p>Одна из подходящих. <b lang="fr">Une</b> — неопределённый артикль.</p>${ctx.audio('seekAny',{transcript:false})}</div>
       <div>${frPhrase(audioCatalog.seekKnown.fr,esc)}<p>Та, которую можно опознать. <b lang="fr">La</b> — определённый артикль.</p>${ctx.audio('seekKnown',{transcript:false})}</div>
     </div>
     <p><strong>Ловушка русского языка.</strong> В обоих случаях можно сказать «Я ищу аптеку». Во французском различие слышно перед словом <span lang="fr">pharmacie</span>.</p>
     <details><summary>Почему не просто «в первый раз» и «во второй»?</summary>
      <p>В посёлке единственная аптека, и вы оба об этом знаете. Даже в начале разговора можно сказать <span lang="fr">la pharmacie</span>. А если вчера ты уже ходил в аптеку, но сейчас снова подойдёт одна из многих, возможно <span lang="fr">une pharmacie</span>.</p>
      <p><span lang="fr">Une</span> не переводится автоматически как «любая». Ты можешь точно знать место, но пока не рассчитывать, что собеседник сам распознает его.</p>
     </details>
     <details><summary>Род и форма: почему здесь <span lang="fr">une</span> и <span lang="fr">la</span>?</summary>
      <p><span lang="fr">Pharmacie</span> и <span lang="fr">boulangerie</span> — существительные женского рода. Запоминай их с артиклем: <span lang="fr">la pharmacie</span>, <span lang="fr">la boulangerie</span>.</p>
      <p>В мужском роде в единственном числе перед согласным были бы <span lang="fr">un</span> и <span lang="fr">le</span>. Множественное число и сокращения здесь не проверяем.</p>
     </details>
    </section>
    <section class="panel sx-flow" data-sx-match="je cherche chercher искать ищу глагол порядок слов подлежащее калька фраза">
      <h2>Как начать просьбу</h2>
      <p class="sx-fr" lang="fr">Je cherche…</p>
      <p><span lang="fr">Je</span> — «я», <span lang="fr">cherche</span> — «ищу». Во французской фразе такого типа не пропускай <span lang="fr">je</span>, даже когда по-русски достаточно сказать «Ищу аптеку».</p>
      <p>После <span lang="fr">cherche</span> сразу ставим то, что ищем: артикль и название места. Предлог здесь не нужен.</p>
      ${ctx.audio('look',{transcript:false})}
    </section>
    <section class="panel sx-flow" data-sx-match="laquelle какую именно уточнить диалог вежливость пожалуйста s’il vous plaît">
     <h2>Если тебя не поняли</h2><p class="sx-fr" lang="fr">Laquelle ?</p>
     <p>«Какую именно?» Так можно переспросить об аптеке или булочной, когда собеседник сказал <span lang="fr">la</span>, а ты ещё не понял, о какой речь. Это не обязательно грамматическая ошибка: может не хватать общего ориентира.</p>
     <p>К просьбе можно добавить <span lang="fr">s’il vous plaît</span> — «пожалуйста». Имеется в виду вежливая просьба, а не ответ на благодарность.</p>
     ${ctx.audio('which',{transcript:false})}
    </section>
    <div class="actions">${go('listening','Услышать разницу')}${go('review','Вспомнить самому')}</div>`;
}

// Простые авторские пиктограммы; рядом всегда остаётся текст сцены.
const pictograms = {
  pharmacy:'M19 8h10v11h11v10H29v11H19V29H8V19h11z',
  bakery:'M11 28 28 10Q37 2 42 9t-4 14L20 41q-7 5-12-1t3-12Zm3-2 6 2m-1-8 7 2m-1-8 6 2',
  bookshop:'M24 15Q17 9 5 11v25q10-2 19 4 8-6 19-4V11Q31 9 24 15v25M11 18l7 1m-7 6 7 1m13-7 6-1m-6 8 6-1',
  look:'M32 20a12 12 0 1 1-24 0 12 12 0 0 1 24 0ZM29 29l12 12',
  which:'M15 16a9 9 0 1 1 14 7q-5 2-5 8m0 6v2',
  yes:'M8 24l10 11L40 11',
  please:'M7 10h34v24H24l-8 7v-7H7zM15 22h18m-9-6v12'
};
function icon(id) {
  return `<svg viewBox="0 0 48 48" aria-hidden="true" class="sx-sign"><path d="${pictograms[id]??''}"/></svg>`;
}
function wordStats(card={}) {
  const fields=[['seen','По сцене'],['heard','На слух'],['spell','По памяти'],['use','В реплике']];
  const shown=fields.filter(([key])=>number(card[key]?.n)).map(([key,label])=>
    `<span>${label}: <b>${number(card[key].ok)}/${number(card[key].n)}</b></span>`);
  if (number(card.help)) shown.push('<span>С опорой: '+number(card.help)+'</span>');
  if (number(card.self)) shown.push('<span>Самосверка: '+number(card.self)+'</span>');
  if (card.due) shown.push('<span>Повторение: '+(dayDue(card,dateKey())?'сегодня':readableDate(card.due))+'</span>');
  return shown.length?`<p class="sx-stats meta">${shown.join('')}</p>`:'<p class="meta">В тренировках ещё не встречалось.</p>';
}
function wordBlock(ctx,word,card) {
  return `<p>${ctx.esc(word.clue)}</p><p lang="fr" class="sx-example">${ctx.esc(word.example)}</p>
    ${ctx.audio(word.audio,{transcript:false})}${wordStats(card)}`;
}
function recognition() {
  return begin(shuffle(ids).map(id=>{
    const pool=ids.filter(x=>x!==id && Boolean(places[x])===Boolean(places[id]));
    return {id,choices:shuffle([id,...shuffle(pool).slice(0,2)])};
  }));
}
function vocabPage({ctx,p,on,save,ask}) {
  const session=p.recognize;
  const valid=sessionOK(session,item=>item && WORDS.has(item.id) && Array.isArray(item.choices) &&
    item.choices.length===3 && item.choices.includes(item.id) && item.choices.every(x=>WORDS.has(x)));
  const {esc}=ctx;
  const title=heading('Словарь','Урок 01 · Слова и выражения');
  on('words',()=>save(pr=>{pr.wordPanel='list';},'#sx-search'));
  on('recognize',()=>save(pr=>{
    if (!valid||finished(session)) pr.recognize=recognition();
    pr.wordPanel='quiz';
  }));
  if (p.wordPanel!=='quiz'||!valid) {
    return title+`<div class="actions">${action(valid&&!finished(session)?'Продолжить по сценам':'Узнать по сцене','recognize','primary')}
      ${go('review','Написать по памяти')}</div>
      ${listTools('Поиск по словарю','Аптека, cherche…')}
      <section class="panel sx-list" aria-label="Слова урока">${vocab.map(word=>
      `<details data-sx-match="${word.id==='bakery'?'пекарня':''}"><summary>
       <span class="sx-word">${icon(word.id)}<span><strong lang="fr">${esc(word.fr)}</strong><span>${esc(word.ru)}</span></span></span>
       </summary><div class="sx-flow">${wordBlock(ctx,word,p.cards?.[word.id])}</div></details>`).join('')}</section>
      <p class="meta">Открой строку, чтобы услышать слово и увидеть пример. Статистика показывает число точных ответов из всех проверенных, отдельно от самосверки и подсказок.</p>`;
  }
  if (finished(session)) return title+`<section class="panel sx-flow">
    ${focusLine('По ситуации: '+score(session)+' из '+session.list.length)}
    <p>Это узнавание среди готовых вариантов. Теперь попробуй сам написать реплику, не заглядывая в список.</p>
    <div class="actions">${go('review','Вспомнить самому','primary')}${action('К словам','words')}</div></section>`;
  const q=current(session), word=WORDS.get(q.id);
  const result=session.history[session.index], cue=situations[q.id][0];
  ask(()=>({mode:'practice',topic:'Словарь: выбор выражения по ситуации',construction:word.fr,
    context:cue, task:'Попроси составить новую короткую реплику с этим выражением одним из доступных мне способов.'}));
  on('select-word',id=>save(pr=>{
    const s=pr.recognize;
    if (!same(s,session) || s.history[s.index] || !q.choices.includes(id)) return;
    const ok=q.id===id;
    s.history.push({id:q.id,chosen:id,ok});
    remember(pr,q.id,'seen',ok);
  }));
  on('next-word',()=>save(pr=>{if(same(pr.recognize,session)&&result)pr.recognize.index++;}));
  const picked=WORDS.get(result?.chosen);
  const nounMark=item=>places[item?.id]?[1]:[];
  return title+`<section class="panel sx-flow"><p class="eyebrow">По ситуации · ${counter(session.index,session.list.length)}</p>
   ${focusLine(cue)}
   ${result?
     verdict({state:result.ok?'correct':'incorrect',title:result.ok?'Засчитано':places[q.id]?'Не засчитано: другое место':'Не засчитано: другое выражение',
       answer:picked?.fr,model:result.ok?null:word.fr,marks:nounMark(picked),modelMarks:nounMark(word),
       note:(result.ok?'Значение: ':'Здесь нужно: ')+word.ru+(/[.?!…]$/u.test(word.ru)?'':'.')})+wordBlock(ctx,word,p.cards?.[word.id])+
       '<div class="actions">'+action(session.index+1<session.list.length?'Дальше':'Подвести итог','next-word','primary')+promptBtn()+'</div>':
      '<div class="sx-options">'+q.choices.map(id=>action('<span lang="fr">'+esc(WORDS.get(id).fr)+'</span>','select-word','secondary',id)).join('')+'</div>'}
   <div class="actions">${action('К списку слов','words','quiet')}</div>
   </section>`;
}

function phonetics(ctx) {
  return `<details class="sx-guide"><summary>Звуки <span lang="fr">une / la</span> и ритм фразы</summary>
    <div class="sx-flow">
    <img class="lesson-figure" src="./art/lips.svg" alt="Для [y] губы округлены, для [a] рот открыт без округления">
    <p><b lang="fr">Une</b> [yn]. Подними язык вперёд и вверх, как для [i]. Удерживая язык на месте, округли губы. В конце выговори [n].</p>
    ${ctx.audio('articleUne',{transcript:false})}
    <p><b lang="fr">La</b> [la]. Для [l] кончик языка у верхних зубов. Затем спокойно открой рот для [a], не округляя губы.</p>
    ${ctx.audio('articleLa',{transcript:false})}
    <p>Произнеси <span lang="fr">une pharmacie</span> одним куском, не делая паузу после артикля. Затем повтори с <span lang="fr">la</span>. Приложение не слышит тебя и не оценивает произношение.</p>
    ${promptBtn('pronunciation','Разобрать произношение с ИИ')}
    </div></details>`;
}
function listeningRound() {
  return begin(shuffle(earScenes).map(([id])=>({id,places:shuffle(['pharmacy','bakery']),forms:shuffle(['une','la'])})));
}
// Промежуточный результат сообщает только о месте. До второго ответа
// не выводим ни правильный артикль, ни образец фразы.
function listeningVerdict(session,target,result,info) {
  const place=result?.noun??session.place;
  const placeOK=place===target.noun;
  const help=result?.help??session.help;
  const qualifier=help?'с расшифровкой':'на слух';
  if (!result) return verdict({
    state:placeOK?(help?'nuance':'correct'):'incorrect',
    title:placeOK?'Место определено верно':'Место не угадано',qualifier,assisted:placeOK&&help,
    answer:places[place],model:placeOK?null:places[target.noun],modelLabel:'На записи',lang:'ru',
    note:'Теперь послушай слово перед названием места.'
  });
  const meaningOK=result.article===target.article;
  const title=result.ok?'Обе детали верны':placeOK?'Не засчитано: смысл артикля':
    meaningOK?'Не засчитано: место':'Не засчитано: место и смысл';
  const note=(result.ok?'':placeOK?'Место выбрано верно. ':meaningOK?'Смысл артикля ты уловил. ':'')+
    info.ru+(help?' Ответ с текстом не входит в итог без подсказок.':'');
  return verdict({
    state:result.ok?(help?'nuance':'correct'):placeOK?'nuance':'incorrect',
    title,qualifier,assisted:result.ok&&help,answer:places[place]+'. '+earMeanings[result.article]+'.',
    model:info.fr,modelLabel:'На записи',lang:'ru',modelLang:'fr',
    modelMarks:result.ok?[2]:[...(!placeOK?[3]:[]),...(!meaningOK?[2]:[])],note
  });
}
function listeningPage({ctx,p,on,save,ask,after,write,host}) {
  const valid=sessionOK(p.listening,q=>q && Object.hasOwn(ears,q.id) &&
    [q.places,q.forms].every(list=>Array.isArray(list) && list.length===2) &&
    q.places.every(v=>['pharmacy','bakery'].includes(v)) && q.forms.every(v=>['une','la'].includes(v)),earScenes.length);
  const s=valid?p.listening:listeningRound();
  const title=heading('Аудирование','Сначала смысл, потом детали');
  const askPhonetics=()=>({mode:'pronunciation',context:'Просьба в городе. Нужно услышать и произнести артикль внутри короткой фразы.',construction:grammarPair,topic:'Звуки [yn] и [la]',
    task:'Покажи по шагам положение языка и губ при произнесении une и la. Помоги услышать ритм фразы без паузы после артикля.'});
  ask(askPhonetics);
  if (finished(s)) {
    const independent=s.history.filter(item=>!item.help);
    on('listen-again',()=>save(pr=>{pr.listening=listeningRound();}));
    return title+`<section class="panel sx-flow">${focusLine('Две детали без текста: '+independent.filter(item=>item.ok).length+' из '+s.list.length)}
    <p>С расшифровкой: ${s.history.length-independent.length}. На слух проверяли, что именно искали и как говорящий представил это место.</p>
    <div class="actions">${go('lesson','К уроку','primary')}${action('Перемешать реплики','listen-again')}</div></section>
    ${phonetics(ctx)}`;
  }
  const item=current(s), id=item.id, target=ears[id], {esc}=ctx;
  const result=s.history[s.index];
  const step2=!!s.place;
  const info=audioCatalog[id];
  const ready=!!(s.played||s.help);
  const status=(played,help)=>help?'Ты открывал текст. Отметим работу с опорой.':
    played?'Теперь выбери ответ. Можно прослушать ещё раз.':'Дослушай реплику или открой её текст для работы с опорой.';
  function checkedSession(pr) {
    if (!valid && (!pr.listening || pr.listening.token===p.listening?.token)) pr.listening=s;
    return same(pr.listening,s)?pr.listening:null;
  }
  if (!result) after(()=>{
    host.addEventListener('audio-evidence',async event=>{
      const d=event.detail;
      if (d.id!==id || !['ended','transcript'].includes(d.kind)) return;
      const exposed=d.kind==='transcript';
      await write(pr=>{
        const task=checkedSession(pr);
        if (!task || task.history[task.index]) return;
        if (exposed) task.help=true;
        else task.played=true;
      });
      if (!host.isConnected) return;
      const saved=ctx.state().practice?.listening;
      if (!same(saved,s)) return;
      host.querySelectorAll('[data-sx="ear-choice"]').forEach(button=>{button.disabled=false;});
      host.querySelector('#sx-ear-mode').textContent=status(saved.played,saved.help);
    });
  });
  on('ear-choice',choice=>save(pr=>{
    const q=checkedSession(pr);
    if (!q || q.history[q.index] || !(q.played||q.help)) return;
    if (host.querySelector('[data-sx-audio] details[open]')) q.help=true;
    if (!step2) {
      if (q.place || !item.places.includes(choice)) return;
      q.place=choice;
      const correct=choice===target.noun;
      if (!q.help) remember(pr,target.noun,'heard',correct);
      else {
        const card=cardFor(pr,target.noun);
        card.help=number(card.help)+1;
        if (!card.due) card.due=dateKey();
      }
    } else if (q.place===s.place && item.forms.includes(choice)) {
      q.history.push({id,noun:q.place,article:choice,ok:q.place===target.noun && choice===target.article,help:!!q.help});
    }
  },'[data-sx-feedback]'));
  on('ear-next',()=>save(pr=>{
    const q=checkedSession(pr);
    if (!q||!result) return;
    q.index++;
    q.place=null;
    q.played=false;
    q.help=false;
  }));
  const choices=(step2?item.forms:item.places).map(value=>
    action((step2?earMeanings:places)[value],'ear-choice','secondary',value,ready?'':'disabled')).join('');
  return title+`<section class="panel sx-flow">
    <p class="eyebrow">Реплика ${counter(s.index,s.list.length)} · ${step2?'Деталь':'Смысл'}</p>
    ${step2&&!result?listeningVerdict(s,target,null,info):''}
    ${focusLine(result?'Сверься с репликой':step2?'Как говорящий представляет место?':'Что ищет человек?')}
    ${result?listeningVerdict(s,target,result,info):''}
    <div data-sx-audio>${ctx.audio(id,{transcript:!result})}</div>
    ${result?
       '<div class="actions">'+action(s.index+1<s.list.length?'Следующая реплика':'Итог','ear-next','primary')+promptBtn('pronunciation')+'</div>':
       `<p class="meta" id="sx-ear-mode" role="status">${status(s.played,s.help)}</p><div class="sx-options">${choices}</div>`}
    </section>${phonetics(ctx)}`;
}

// В письменной практике одна и та же единица возвращается в другой ситуации.
// Ни нераспознанный ответ, ни открытие ключа не записываются как доказанная ошибка.
export function recallTask(q) {
  const {id,round}=q;
  const word=WORDS.get(id);
  const form=1+(round%2);
  const wordTask = {cue:situations[id][form],target:word.fr,skill:'spell',audio:word.audio};
  if (round===0 || !['pharmacy','bakery','look'].includes(id)) return wordTask;
  const use=round%3;
  if (use===0) return wordTask;
  if (id==='look') return use===1?
    {cue:'Ты ищешь аптеку, чтобы купить пластырь. Подходит любая. Напиши целиком фразу «Я ищу…».',audio:'seekAny',skill:'use',target:audioCatalog.seekAny.fr}:
    {cue:'Оба видите нужную булочную на карте. Скажи, что ищешь именно её. Напиши целиком фразу «Я ищу…».',audio:'bakeryKnown',skill:'use',target:audioCatalog.bakeryKnown.fr};
  const known=use===2;
  const audio=id==='pharmacy'?(known?'seekKnown':'seekAny'):(known?'bakeryKnown':'bakeryAny');
  const cue=id==='pharmacy'?(known?'В деревне одна аптека, и вы оба об этом знаете. Ищешь её.':'Ищешь аптеку для покупки витаминов. Подойдёт любая.'):
    (known?'Вы только что обсудили пекарню у парка. Ищешь именно её.':'Хочешь свежий хлеб. Подойдёт любая пекарня.');
  return {cue:cue+' Напиши целиком фразу «Я ищу…».',target:audioCatalog[audio].fr,skill:'use',audio};
}
export function checkRecall(q,value) {
  const task=recallTask(q), target=norm(task.target), v=norm(value);
  if (v===target || (q.id==='yes' && /^oui\s*,?\s+merci$|^oui,merci$/u.test(v)) ||
    (q.id==='please' && v==="s'il vous plait")) return {kind:'exact'};
  if (!v) return {kind:'empty'};
  if (task.skill==='spell' && places[q.id]) {
    const noun=target.slice(3);
    if (v===noun) return {kind:'form',hint:'Само название есть. Добавь определённый артикль, как в словаре.'};
    if (v==='une '+noun) return {kind:'form',hint:'Так сказать можно. Здесь нужна именно словарная форма с определённым артиклем.'};
    if ([ 'le '+noun,'un '+noun ].includes(v)) return {kind:'form',hint:'Здесь существительное женского рода. Нужен определённый артикль той же формы.'};
  }
  if (task.skill==='use') {
    const alternate=target.includes(' une ')?target.replace(' une ',' la '):target.replace(' la ',' une ');
    if (v===alternate) return {kind:'meaning',hint:'Фраза возможна, но меняет смысл. Ты ожидаешь, что человек поймёт, о каком месте речь?'};
    if (v===target.replace(/ (une|la) /,' ')) return {kind:'form',hint:'Перед названием нужен артикль. Есть ли у вас общий ориентир?'};
    if (v===target.replace(/^je /,'')) return {kind:'form',hint:'В этой фразе не пропускай того, кто ищет.'};
  }
  if (q.id==='please' && /^s ?il vous pla[iî]t$/u.test(v)) {
    return {kind:'spelling',hint:'Сверь написание: между s и il нужен апостроф.'};
  }
  return {kind:'unknown'};
}
export function makeReview(p) {
  const cards=p.cards??{}, day=dateKey();
  const pending=shuffle(ids.filter(id=>dayDue(cards[id],day)))
    .sort((a,b)=>String(cards[a].due).localeCompare(String(cards[b].due)));
  const fresh=shuffle(ids.filter(id=>!cards[id]?.due));
  const list=pending.length||fresh.length?[...pending,...fresh]:shuffle(ids);
  return begin(list.map(id=>({id,round:number(cards[id]?.rounds),retry:false})));
}
export function recallVerdict(q,result,{firstHint=false}={}) {
  const task=recallTask(q);
  const answer=String(result.answer??'');
  const model=firstHint||result.ok?null:task.target;
  const detail={answer,model,answerLabel:firstHint?'Первая попытка':'Твой ответ'};
  if (result.ok) return verdict({...detail,
    state:result.independent?'correct':'nuance',assisted:!result.independent,
    title:result.independent?'Засчитано: по памяти':result.retry?'Верно при повторе':'Верно с опорой',
    note:result.independent?'Форма совпала. Произнеси её и сравни с записью.':
      'Форма совпала, но это не самостоятельный ответ с первой попытки.'});
  if (result.kind==='shown') return verdict({...detail,state:'self',
    title:'Самопроверка: открыт образец',note:'Без оценки. Прочитай вариант и попробуй повторить его, не глядя.'});
  if (result.kind==='unknown') {
    // Самосверка остаётся самосверкой. Если это точное выражение с другой
    // словарной карточки, напомним его значение, не начисляя штраф.
    const other=task.skill==='spell'&&vocab.find(v=>v.id!==q.id&&norm(v.fr)===norm(answer));
    return verdict({...detail,state:'self',
      title:other?'Другое выражение · без оценки':'Нужна самопроверка · без оценки',
      note:other?'Твой ответ означает «'+other.ru.replace(/\.$/,'')+'». Сверь его с тем, что требовалось назвать.':
        'Не могу надёжно проверить твою формулировку. Сравни смысл и форму с образцом.'});
  }
  if (result.kind==='empty') return verdict({...detail,state:'skip',title:'Без оценки: нет слов',
    note:'Сравни с образцом. В следующий раз напиши ответ словами.'});
  const meaning=result.kind==='meaning', spelling=result.kind==='spelling';
  const possible=task.skill==='spell'&&norm(answer).startsWith('une ');
  const noSubject=task.skill==='use'&&norm(answer).startsWith('cherche ');
  const reason=meaning?'смысл изменился':spelling?'написание':
    possible?'нужна словарная форма':noSubject?'пропущено подлежащее':'артикль';
  const marks=spelling?['s','il','sil']:noSubject?[]:['la','le','un','une'];
  return verdict({...detail,state:meaning||possible?'nuance':'incorrect',
    title:'Не засчитано: '+reason,
    marks:(!meaning&&task.skill==='use'&&!spelling)?[]:marks,
    modelMarks:spelling?['s','il']:noSubject?['je']:['la','une'],
    note:(checkRecall(q,answer).hint||'')+(firstHint?' Исправь ответ и проверь ещё раз.':'')});
}
function reviewPage({ctx,p,l,on,save,ask,after,write,host}) {
  const {esc}=ctx, title=heading('Повторение','Слова и фразы · По памяти');
  const s=p.review, valid=sessionOK(s,q=>q && WORDS.has(q.id) && Number.isSafeInteger(q.round) && q.round>=0,ids.length*2);
  const due=reviewCount({practice:p}), fresh=ids.filter(id=>!p.cards?.[id]?.due).length;
  const later=ids.map(id=>p.cards?.[id]?.due).filter(d=>typeof d==='string' && d>dateKey()).sort()[0];
  on('new-review',()=>save(pr=>{pr.review=makeReview(pr);},null,()=>ctx.markAid?.('review')));
  const reminder=dueToday(l)?`<aside class="panel sx-flow"><h2>Проверка на следующий день</h2>
    <p>Сначала попробуй справиться без разогрева. Слова можно повторить после.</p>
    ${go('delayed','Пройти проверку','primary')}</aside>`:'';
  if (!valid || finished(s)) {
    const completed=valid && finished(s);
    const total=completed?s.history.filter(it=>!it.retry).length:0;
    const exact=completed?s.history.filter(it=>it.independent===true).length:0;
    return title+reminder+`<section class="panel sx-flow">
      ${focusLine(completed?'Самостоятельно: '+exact+' из '+total:'Сначала вспомни сам')}
      ${completed?'<p>С опорой или самосверкой: '+(total-exact)+'. Дополнительные попытки не прибавляются к числу самостоятельных ответов.</p>':''}
      <p>${due||fresh?'На сегодня: '+due+' к повторению, '+fresh+' новых.':
      'На сегодня всё.'+(later?' Ближайшее повторение: '+readableDate(later)+'.':'')+' Можно потренироваться отдельно.'}</p>
      <div class="actions">${action(due||fresh?'Начать повторение':'Свободная тренировка','new-review',reminder?'secondary':'primary')}${go('vocab','Открыть словарь')}</div>
      <details><summary>Как назначается повторение</summary>
      <p>Сначала вернутся слова, срок которых подошёл. Пишешь по памяти, затем сверяешься. Нераспознанную формулировку система не объявит ошибкой.</p>
      <p>После подсказки слово вернётся раньше. Успехи в разные дни отодвигают повторение: сначала на день, потом на 3, 7 и 14 дней. Повтор в тот же день не увеличивает интервал. Это пробный график, а не оценка владения словом.</p></details>
      </section>`;
  }
  const q=current(s), task=recallTask(q), result=s.history[s.index];
  const first=s.first?checkRecall(q,s.first):null;
  const inputValue=()=>host.querySelector('#sx-draft')?.value??String(result?.answer??s.draft??'');
  ask(()=>({topic:'Воспроизведение по памяти',mode:'review',construction:task.skill==='use'?'Je cherche + артикль + место':'Выражение из словаря первого урока',
    context:task.cue,task:'Дай мне попробовать ту же речевую задачу в другой ситуации. Обсуди отдельно смысл и оформление.',attempt:inputValue()}));
  if (!result) after(()=>{
    const input=host.querySelector('#sx-draft');
    input.addEventListener('input',()=>{
      const value=input.value;
      const warning=host.querySelector('#sx-ask');
      if (warning.hasAttribute('data-warn')) {
        warning.textContent='';warning.removeAttribute('data-warn');
      }
      void write(pr=>{if (same(pr.review,s) && !pr.review.history[s.index]) pr.review.draft=value;});
    });
    host.querySelector('form').addEventListener('submit',e=>{
      e.preventDefault();
      host.querySelector('[data-sx="check-recall"]').click();
    });
  });
  const check=show=>{
    const value=inputValue().trim(), verdict=checkRecall(q,value);
    const input=host.querySelector('#sx-draft');
    if (!show && !value) {
      const warning=host.querySelector('#sx-ask');
      warning.dataset.warn='';
      warning.textContent='Без оценки. Введи ответ или открой образец для самосверки.';
      input?.focus();return;
    }
    const firstHint=!show && !s.first && !!verdict.hint;
    return save(pr=>{
      const r=pr.review;
      if (!same(r,s)||r.history[r.index]||r.first!==s.first) return;
      r.draft=value;
      if (firstHint) {r.first=value;remember(pr,q.id,task.skill,false);return;}
      const card=cardFor(pr,q.id);
      const exact=verdict.kind==='exact' && !show;
      const independent=exact && !r.first && !q.retry && card.hintDay!==dateKey();
      const self=!show && verdict.kind==='unknown';
      if (independent) remember(pr,q.id,task.skill,true);
      else if (self) card.self=number(card.self)+1;
      else card.help=number(card.help)+1;
      nextRecall(card,independent);
      if (!independent && !q.retry && r.index+1<r.list.length && r.list.length<ids.length*2)
        r.list.push({...q,retry:true});
      r.history.push({id:q.id,answer:value,first:r.first||value,kind:show?'shown':verdict.kind,
        retry:!!q.retry,independent,ok:exact,assisted:!!(r.first||q.retry||show),skill:task.skill});
    },'[data-sx-feedback]');
  };
  on('check-recall',()=>check(false));
  on('show-recall',()=>check(true));
  on('recall-next',()=>save(pr=>{
    const r=pr.review;
    if (!same(r,s)||!result) return;
    r.index++;r.draft='';r.first='';
  }));
  return title+reminder+`<section class="panel sx-flow">
    <p class="eyebrow">${q.retry?'Ещё раз':'По памяти'} · ${counter(s.index,s.list.length)}</p>
    ${focusLine(task.cue)}
    ${result?
      recallVerdict(q,result)+ctx.audio(task.audio,{transcript:false})+
       '<div class="actions">'+action(s.index+1<s.list.length?'Дальше':'Подвести итог','recall-next','primary')+promptBtn('review')+'</div>':
      `${first?.hint?recallVerdict(q,{...first,answer:s.first},{firstHint:true}):''}
       <form class="sx-flow">
       <label for="sx-draft">${first?.hint?'Исправь ответ':'Твой ответ по-французски'}</label>
       <input type="text" id="sx-draft" lang="fr" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200"
          aria-describedby="sx-ask" value="${esc(typeof s.draft==='string'?s.draft:'')}">
       <p class="meta" role="status" id="sx-ask">${first?.hint?'':'Можно без точки в конце.'}</p>
       <div class="actions">${action('Проверить','check-recall','primary')}${action('Показать образец','show-recall')}${promptBtn('review')}</div>
       </form>`}
    </section>`;
}

export function gameSession(mode) {
  const tasks=games[mode].tasks;
  const rounds=shuffle(tasks.map((_,i)=>i)).slice(0,BATCH).map(i=>{
    const t=tasks[i];
    if (mode==='edit') return {i,order:shuffle([0,1,2])};
    const order=shuffle(['Je','cherche','une','la',t[2]]);
    if (order[0]==='Je' && order[1]==='cherche') [order[0],order[4]]=[order[4],order[0]];
    return {i,order,picked:[]};
  });
  return begin(rounds);
}
function gameOK(s,mode) {
  return sessionOK(s,item=>{
    if (!isObject(item) || !Number.isInteger(item.i) || !games[mode].tasks[item.i] || !Array.isArray(item.order)) return false;
    const task=games[mode].tasks[item.i];
    const expected=mode==='build'?['Je','cherche','une','la',task[2]]:[0,1,2];
    if (item.order.length!==expected.length || !expected.every(t=>item.order.includes(t))) return false;
    return mode==='edit'||(Array.isArray(item.picked)&&item.picked.length<=4&&item.picked.every(n=>Number.isInteger(n)&&n>=0&&n<5));
  },BATCH)&&s.list.length===BATCH;
}
// Рендер одного хода и его повтора после партии общий. Источник балла
// только history.ok. Пояснения не проверяют ход заново и не меняют счёт.
export function gameVerdict(mode, index, result) {
  const task=games[mode].tasks[index];
  const answer=String(result.answer??'');
  if (mode==='edit') {
    const [,source,,model,why]=task;
    const changedPlace=source.includes('pharmacie') && model.includes('boulangerie');
    const article=model.split(' ')[2];
    const detail={answer,model,lang:'ru',modelLang:'fr',modelMarks:changedPlace?['boulangerie']:[article]};
    const original='<p class="meta">Исходная фраза: <span lang="fr">'+source+'</span></p>';
    if (result.ok) return original+verdict({...detail,state:'correct',title:'Засчитано',note:why});
    // Различаем неверную правку и ситуацию, в которой сама фраза возможна.
    const kept=answer===keep;
    const missing=answer.startsWith('Убрать ') || (kept && source==='Je cherche pharmacie.');
    const gender=kept && / (un|le) pharmacie/.test(source);
    const reason=changedPlace?'название места':missing?'пропущен артикль':
      gender?'род существительного':'смысл изменился';
    const note=changedPlace?'В исходной фразе артикль уже подходит. Меняем название: pharmacie значит «аптека», boulangerie значит «пекарня».':
      missing?'Перед названием места в этой фразе нужен артикль. '+(article==='une'?'Подойдёт одно из мест.':'Вы оба знаете, о каком месте речь.'):
      gender?why:article==='une'?'Здесь место ещё не выбрано. С la ты ожидал бы, что собеседник его узнает.':
        'Вы оба понимаете, какое именно место нужно. С une собеседник может предложить другое.';
    return original+verdict({...detail,state:changedPlace||missing||gender?'incorrect':'nuance',
      title:'Не засчитано: '+reason,note});
  }

  const [,article,noun,why]=task;
  const target=['Je','cherche',article,noun];
  const model=target.join(' ')+'.';
  if (result.ok) return verdict({state:'correct',title:'Засчитано',answer,marks:[article],note:why});
  const picked=answer.replace(/\.$/,'').split(' ');
  const other=article==='une'?'la':'une';
  const missing=target.find(w=>w!==article&&!picked.includes(w));
  if (missing) return verdict({state:'incorrect',title:'Не засчитано: два артикля',
    answer,model,marks:[other],modelMarks:[missing.toLowerCase()],
    note:'Вместо '+other+' нужно слово '+missing+'. Оставь перед названием один артикль: '+article+'. '+why});
  const inOrder=picked[0]==='Je' && picked[1]==='cherche' && picked[3]===noun;
  if (inOrder) return verdict({state:'nuance',title:'Не засчитано: смысл изменился',
    answer,model,marks:[other],modelMarks:[article],
    note:'Фраза построена верно. '+why+' Поэтому нужен артикль '+article+'.'});
  const wrongArticle=picked.includes(other);
  const reason=wrongArticle?'порядок слов и артикль':'порядок слов';
  const moved=target.findIndex((word,i)=>picked[i]!==word);
  const note=answer==='Je la cherche '+noun+'.'
    ? 'Je la cherche значит «Я её ищу». Здесь ты называешь место: после cherche ставь '+article+' '+noun+'. '+
      (article==='une'?'Ты ещё не выбрал конкретное место.':'Вы оба знаете, о каком месте речь.')
    : 'Начни с Je cherche («я ищу»), затем поставь артикль перед названием места. '+why;
  return verdict({state:'incorrect',title:'Не засчитано: '+reason,answer,model,note,
    marks:wrongArticle?[other]:[moved],modelMarks:wrongArticle?[article]:[target.indexOf(picked[moved])]});
}

function blitzPage({ctx,p,on,save,ask}) {
  const {esc}=ctx;
  const mode=Object.hasOwn(games,p.play)?p.play:null;
  const s=p.games?.[mode], game=games[mode];
  const title=heading('БАЗА. БЛИЦ','Сыграть за 1–5 минут');
  on('pick-game',key=>save(pr=>{
    if (!Object.hasOwn(games,key))return;
    if (!isObject(pr.games))pr.games={};
    const open=pr.games[key];
    if (!gameOK(open,key)||finished(open)) pr.games[key]=gameSession(key);
    pr.play=key;
  }));
  on('modes',()=>save(pr=>{pr.play=null;}));
  if (!mode || !gameOK(s,mode)) {
    return title+`<p class="lede">Пять ходов. Для победы нужны четыре точных ответа. Без подсказок и гонки на время.</p>
    <div class="sx-games">${Object.entries(games).map(([key,g])=>{
      const old=p.games?.[key], active=gameOK(old,key)&&!finished(old);
      const hasRecord=Number.isInteger(p.best?.[key]);
      return `<section class="panel sx-flow"><h2>${g.title}</h2>
        <p>${g.intro}</p>
        <p class="meta">${hasRecord?'Личный рекорд: '+number(p.best[key])+' из '+BATCH:'Ещё нет завершённых партий'}</p>
        ${action(active?'Продолжить · '+counter(old.index,old.list.length):'Играть: '+g.title,'pick-game','primary',key)}
      </section>`;
    }).join('')}</div><p class="meta">Блиц проверяет знакомые ситуации, а не уровень языка. К режимам можно вернуться в любой момент: незаконченная партия сохранится.</p>`;
  }
  if (finished(s)) {
    const points=score(s);
    return title+`<section class="panel sx-flow"><p class="eyebrow">${game.title} · Конец партии</p>
       ${focusLine(verdictTitle({state:points>=WIN?'correct':'incorrect',title:points>=WIN?'Победа!':'На этот раз поражение'},true))}
       <p class="sx-score" data-result="${points>=WIN?'correct':'incorrect'}">${points} / ${BATCH}</p>
       <p>Личный рекорд в этом режиме: ${number(p.best?.[mode])} из ${BATCH}.</p>
       ${points<BATCH?'<details><summary>Разобрать ошибки партии</summary>'+
         s.history.map((answer,i)=>{
           if (answer.ok) return '';
           const task=game.tasks[s.list[i].i];
           return '<div class="sx-recap"><p>'+esc(task[0])+'</p>'+gameVerdict(mode,s.list[i].i,answer)+'</div>';
         }).join('')+'</details>':''}
       <div class="actions">${go('lesson','Вернуться к уроку','primary')}${action('К режимам','modes')}</div>
       </section>`;
  }
  const q=current(s), task=game.tasks[q.i], result=s.history[s.index];
  const built=mode==='build', phrase=built?'Je cherche '+task[1]+' '+task[2]+'.':task[3];
  const words=built?q.picked.map(index=>q.order[index]):[];
  const menu=action('К режимам','modes','quiet');
  const step=`<p class="eyebrow">${game.title} · ${counter(s.index,s.list.length)}${s.history.length?' · Верно: '+score(s):''}</p>`;
  const saveTurn=(mutate,focus)=>save(pr=>{
    const active=pr.games?.[mode];
    if (pr.play!==mode || !same(active,s) || active.history.length!==s.history.length) return;
    if (built && current(active).picked.join()!==q.picked.join()) return;
    mutate(active,current(active),pr);
  },focus);
  function answer(choice) {
    return saveTurn((active,item,pr)=>{
      if (active.history[active.index] || (built && item.picked.length!==4)) return;
      const response=built?words.join(' ')+'.':task[2][choice];
      if (!response)return;
      const ok=built?response===phrase:choice===0;
      active.history.push({ok,answer:response});
      if (active.history.length===BATCH) {
        if (!isObject(pr.best))pr.best={};
        pr.best[mode]=Math.max(number(pr.best[mode]),score(active));
      }
    },'[data-sx-feedback]');
  }
  on('take',key=>{
    const i=Number(key);
    if (!built || !q.order[i] || q.picked.includes(i) || q.picked.length>=4) return;
    return saveTurn((_,item)=>{item.picked.push(i);},
      q.picked.length===3?'[data-sx="check-build"]':'[data-sx="take"]:not(:disabled)');
  });
  on('undo',()=>saveTurn((_,item)=>{item.picked.pop();},'[data-sx="take"]:not(:disabled)'));
  on('check-build',()=>answer());
  on('edit',value=>answer(Number(value)));
  on('game-next',()=>saveTurn(active=>{if(active.history[active.index])active.index++;},'[data-sx-step]'));
  ask(()=>({mode:'grammar',construction:phrase,topic:'Блиц: '+game.title,
    context:task[0],task:built?game.intro:'Проверь, подходит ли фраза: '+task[1],
    attempt:result?.answer}));
  let body;
  if (result) {
    body=gameVerdict(mode,q.i,result)+
       '<div class="actions">'+action(s.index+1===BATCH?'Итог партии':'Следующий ход','game-next','primary')+promptBtn('grammar')+'</div>';
  } else if (built) {
    body=`<p class="meta">${game.intro}</p>
      <div class="sx-work" aria-live="polite" aria-atomic="true">
      <span lang="fr">${esc(words.join(' '))}</span>
      <span aria-label="Осталось слов: ${4-words.length}">${'＿ '.repeat(4-words.length)}</span></div>
      <div class="sx-pool">${q.order.map((word,i)=>action('<span lang="fr">'+esc(word)+'</span>','take','secondary',i,
        q.picked.includes(i)||q.picked.length===4?'disabled':'')).join('')}</div>
      <div class="actions">${action('Проверить','check-build','primary','',q.picked.length===4?'':'disabled')}
      ${action('Убрать последнее','undo','quiet','',q.picked.length===0?'disabled':'')}</div>`;
  } else {
    body=`<p class="sx-fr" lang="fr">${esc(task[1])}</p><p class="meta">${game.intro}</p>
      <div class="sx-options">${q.order.map(i=>action(esc(task[2][i]),'edit','secondary',i)).join('')}</div>`;
  }
  return title+`<section class="panel sx-flow">${step}${focusLine(task[0])}${body}<div>${menu}</div></section>`;
}

const renderers={route:routePage,grammar:grammarPage,vocab:vocabPage,listening:listeningPage,review:reviewPage,blitz:blitzPage};

export function renderSurface(root,ctx,route) {
  const state=ctx.state();
  const host=document.createElement('div');
  host.className='sx-page';
  const controls=new Map();
  const afterRender=[];
  let busy=false;
  function report() {
    const message=host.querySelector('[data-sx-failure]');
    if (!message) return;
    message.hidden=false;
    message.textContent='Изменение не сохранилось. Оставь страницу открытой и попробуй ещё раз. В настройках доступна резервная копия.';
  }
  async function write(change) {
    try {
      await ctx.update(draft=>{
        if (!isObject(draft.practice))draft.practice={};
        change(draft.practice);
      });
      return true;
    } catch { report();return false; }
  }
  async function save(change,focus,beforeRefresh) {
    if (busy)return;
    busy=true;
    try {
      if (!await write(change) || !host.isConnected)return;
      if (beforeRefresh) await beforeRefresh();
      if (!host.isConnected)return;
      const query=host.querySelector('#sx-search')?.value;
      await ctx.refresh();
      const search=root.querySelector('#sx-search');
      if (search && query) {
        search.value=query;
        search.dispatchEvent(new Event('input'));
      }
      const target=(focus && root.querySelector(focus)) ||
        root.querySelector('[data-sx-feedback]') || root.querySelector('[data-sx-step]') || root.querySelector('.sx-head h1');
      if (!target||focusVerdict(target))return;
      if (!target.matches('input,button,a,[tabindex]'))target.tabIndex=-1;
      target.focus({preventScroll:true});
      const rect=target.getBoundingClientRect();
      if (rect.top<0 || rect.bottom>window.innerHeight)target.scrollIntoView({block:'nearest'});
    } catch(error) {
      report();
      console.error(error);
    } finally {busy=false;}
  }
  const on=(key,fn)=>controls.set(key,fn);
  const ask=fn=>on('prompt',mode=>ctx.prompt({mode,...fn(mode)}));
  const view={p:state.practice??{},l:state.lesson??{},ctx,host,on,ask,save,write,after:fn=>afterRender.push(fn)};
  host.innerHTML=renderers[route](view)+'<p role="alert" class="sx-error" data-sx-failure hidden></p>';
  if(dueToday(view.l)){
    for(const link of host.querySelectorAll('a[href="#/lesson"]')){
      if(link.textContent.trim()!=='К уроку')continue;
      link.href='#/delayed';
      link.textContent='К проверке';
    }
  }
  root.replaceChildren(host);
  host.addEventListener('click',event=>{
    const button=event.target.closest('button[data-sx]');
    if (!button || button.disabled || busy)return;
    const handler=controls.get(button.dataset.sx);
    if (handler)void handler(button.dataset.v);
  });
  bindSearch(host);
  afterRender.forEach(fn=>fn());
}
