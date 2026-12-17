// БАЗА. FRANÇAIS | 01. Механика пилота. Содержимое и стабильные ID: content.js.
import {dayPlan} from './day-content.js';
import {verdict,verdictTitle,focusVerdict} from './feedback.js';
import {
  appLabels, audioCatalog, contrasts, lessonSteps, listening, minutes, nouns, scenes, wordPreview
} from './content.js';

const localDay = (d=new Date()) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function nextDay(d) { return localDay(new Date(d.getFullYear(),d.getMonth(),d.getDate()+1,12)); }
function dateLabel(value) {
  const d = new Date(value+'T12:00:00');
  return Number.isFinite(+d) ? new Intl.DateTimeFormat('ru',{day:'numeric',month:'long'}).format(d) : 'на следующий день';
}
const fr = text => `<span lang="fr">${text}</span>`;
const frame = (noun,article) => `<p class="lesson-phrase" lang="fr">Je cherche <strong>${article}</strong> ${noun}.</p>`;
const button = (action,label,style='primary',extra='') =>
  `<button type="button" class="${style}" data-lesson-action="${action}" ${extra}>${label}</button>`;
const nav = (...controls) => `<div class="actions">${controls.join('')}</div>`;
const ai = (id,mode='grammar',label='Разобрать с ИИ') => button('ai',label,'quiet',`data-id="${id}" data-mode="${mode}"`);
const dest = (route,label,style='secondary') => button('go',label,style,`data-route="${route}"`);
const section = html => `<section class="lesson-block">${html}</section>`;
const note = html => `<div class="lesson-note">${html}</div>`;
function target(id) { const s=scenes[id]; return nouns[s.noun][s.intent]; }

// Keep French letters, accent marks, words, negation and internal punctuation.
// Only accept whole reviewed turns and a small list of optional polite wrappers.
export function normaliseTurn(text) {
  return String(text??'').normalize('NFC').toLocaleLowerCase('fr')
    .replace(/[’‘ʼ]/g,"'").replace(/[‑‐]/g,'-').replace(/\s+/gu,' ').trim()
    .replace(/\s*'\s*/gu,"'").replace(/^[«“"]\s*/u,'').replace(/\s*[»”"]$/u,'')
    .replace(/[.!?…\s]+$/u,'').trim()
    .replace(/^(?:bonjour|bonsoir|pardon|excusez-moi)(?: madame| monsieur)?(?:\s*[,!.:]\s*|\s+)/u,'')
    .replace(/(?:\s*[,!.:]\s*|\s+)(?:s'il vous pla[iî]t|svp|merci)$/u,'').trim();
}
const blank = (kind='unknown') => ({kind,goal:null,article:null,frame:null,intent:null});
const graded = (kind,goal,article,frame,intent) => ({kind,goal,article,frame,intent});
const standard = new Set(['je cherche','je recherche','je voudrais trouver','je cherche à trouver',
  "j'aimerais trouver",'où trouver','où puis-je trouver','où est-ce que je peux trouver',
  'où est','où se trouve','vous savez où est','savez-vous où est','savez-vous où se trouve',
  'vous savez où se trouve','pouvez-vous me dire où est','pouvez-vous me dire où se trouve',
  'pourriez-vous me dire où est','pourriez-vous me dire où se trouve','je voudrais savoir où est',
  'je voudrais savoir où se trouve','vous pouvez me dire où est','est-ce que vous savez où est']);
const typos = new Set(['je cherce','je cerche','je cherhce','je chèrche','je cherchee','je cherch','je sherche','ou est','ou se trouve','ou puis-je trouver']);
const locationTails = [' tout près',' ici',' dans le quartier',' près de la gare',' près d’ici',' dans les environs',' à proximité',' par ici',' dans le coin',' pas loin'].map(s=>s.replace('’',"'"));
export function evaluateReply(raw, scene) {
  const s = typeof scene==='string' && Object.hasOwn(scenes,scene) ? scenes[scene] : scene;
  if (!s || !Object.hasOwn(nouns,s.noun)) return blank();
  const q = normaliseTurn(raw);
  if (!q) return blank(String(raw??'').trim() ? 'unknown' : 'empty');
  const n = nouns[s.noun], w = n.word;
  const result = (intent,usesFrame,alt='alternative') => {
    const fit = intent === s.intent;
    return graded(fit ? (usesFrame?'model':alt) : 'meaning',fit,fit,usesFrame,intent);
  };
  // The closest one is identifiable by a comparison, not a preselected address.
  // It CAN satisfy the practical aim without testing this lesson's contrast.
  if (s.intent==='any' && ['où est','où se trouve','je cherche','savez-vous où est'].some(
    base=>q===base+' la '+w+' la plus proche')) {
    return graded('nearest',true,null,q.startsWith('je cherche '),'any');
  }
  if (s.intent==='known' && s.pointing) {
    const variants = s.noun==='bookshop' ? [' sur la photo',' de la photo']
      : [" que tu m'as montrée"," que vous m'avez montrée"," que tu m'as indiquée"," que vous m'avez indiquée"];
    if(variants.some(tail=>q==='je cherche la '+w+tail)) return result('known',true);
  }
  if (Object.values(nouns).some(other=>other.word!==w &&
    ['je cherche la ','je cherche une ','où est la ','où se trouve la '].some(start=>q===start+other.word))) {
    return graded('place',false,null,q.startsWith('je cherche '),null);
  }
  if (q==='je cherche '+w) return graded('missing',null,false,true,null);
  if (q==='je cherche un '+w || q==='je cherche le '+w) return graded('gender',null,false,true,null);
  if (q==='je cherche cette '+w || q==='où est cette '+w || q==='où se trouve cette '+w) {
    return s.pointing ? graded('pointing',true,null,q.startsWith('je cherche '),'known') : blank();
  }
  for (const intent of ['any','known']) {
    const art=contrasts[intent].article, pair=art+' '+w;
    const end=' '+pair, fits=intent===s.intent;
    if (q==='je cherches'+end || q==='je cherchez'+end) return graded('agreement',null,fits,false,intent);
    if (q==='je veux'+end) return graded('register',null,fits,false,intent);
    if (n.typos.some(t=>q==='je cherche '+art+' '+t))
      return graded('spelling',null,fits,true,intent);
    if (s.noun==='bookshop' && q==='je cherche '+art+' libraire') return graded('person',false,fits,true,intent);
    if (q.endsWith(end)) {
      const begin = q.slice(0,-end.length);
      if (standard.has(begin)) return result(intent,begin==='je cherche');
      if (typos.has(begin)) return graded('spelling',null,fits,null,intent);
      if (intent==='any' && ['il y a',"est-ce qu'il y a",'y a-t-il'].includes(begin)) return result(intent,false);
    }
    if (q===pair && /(?:s'il vous pla[iî]t|svp)[.?!…\s]*$/iu.test(String(raw).replace(/[‘’]/g,"'")))
      return result(intent,false,'short');
    // Never assume the nearest place and the place being sought are interchangeable.
    if (intent==='any') {
      if (q==="j'ai besoin d'une "+w) return result(intent,false);
      for (const suffix of locationTails) {
        if (!q.endsWith(end+suffix)) continue;
        const prefix=q.slice(0,-end.length-suffix.length);
        if (['il y a',"est-ce qu'il y a",'y a-t-il','je cherche','où puis-je trouver','où est-ce que je peux trouver'].includes(prefix))
          return result(intent,prefix==='je cherche');
      }
    }
  }
  return blank();
}

// Успешная просьба и показ целевой формы — не одно и то же.
// Первый экран и итог используют один и тот же сохранённый результат.
const messages = {
  model:['correct','Засчитано','Смысл передан. Подходят и артикль, и оборот «я ищу».'],
  alternative:['correct','Засчитано: другой способ спросить','По смыслу подходит. Выбор артикля виден, а оборот «я ищу» здесь не проверялся.'],
  short:['correct','Засчитано: короткая просьба','В этой ситуации короткой просьбы достаточно. Полное предложение пока не проверено.'],
  pointing:['nuance','Смысл засчитан, артикль не проверен','Вы оба видите изображение. Можно указать на место словом cette («эта»), не выбирая между une и la.'],
  nearest:['nuance','Смысл засчитан, артикль не проверен','Ближайшее место выделяется по расстоянию. Здесь уместно la даже без заранее выбранного адреса. Это другая конструкция.'],
  place:['incorrect','Не засчитано: другое место','Проверь название в конце реплики. Оно знакомое, но соответствует другой ситуации.'],
  unknown:['self','Нужна самопроверка · без оценки','Не могу надёжно проверить эту реплику. Сверь её смысл с ситуацией и сравни форму с образцами урока.'],
  order:['incorrect','Не засчитано: порядок слов','Если называешь место, сначала скажи «Je cherche», затем поставь артикль перед названием.'],
  orderArticle:['incorrect','Не засчитано: порядок слов и артикль','Если называешь место, сначала скажи «Je cherche», затем поставь артикль перед названием. Проверь и выбор артикля: собеседник знает, какое место тебе нужно?'],
  skip:['skip','Пропуск · без оценки','Разбери образец, а позже попробуй сказать это без него.'],
  missing:['incorrect','Не засчитано: пропущен артикль','Здесь перед названием места нужен артикль или слово, которое его заменяет. Собеседник узнает нужное место?'],
  gender:['incorrect','Не засчитано: род существительного','Французское название этого места женского рода. Вспомни, какие две формы женского рода мы сравнивали.'],
  agreement:['incorrect','Не засчитано: форма глагола','Форма глагола должна подходить к «я». Вспомни, как заканчивается слово после je.'],
  spelling:['nuance','Без зачёта: проверь написание','Возможно, это опечатка или пропуск знака над буквой. Сравни написание по частям. Всю фразу по такому совпадению не оцениваю.'],
  register:['nuance','Без зачёта: просьба звучит иначе','«Я хочу» может быть уместно в другом разговоре. Здесь нужно объяснить, что ты ищешь место.'],
  person:['incorrect','Не засчитано: человек вместо магазина','Libraire обозначает человека, который продаёт книги. Нам нужно название самого магазина.'],
  meaning:['nuance','Не засчитано: смысл изменился',''],
  empty:['skip','Без оценки: нет слов','Напиши реплику или пропусти попытку.']
};
const trainingNote='Это тренировочный ответ, не самостоятельный зачёт.';
const assistedTitles={
  model:'Верно', alternative:'Верно: другой способ спросить', short:'Верно: короткая просьба',
  pointing:'Смысл передан, артикль не проверен', nearest:'Смысл передан, артикль не проверен'
};
// Узкая подсказка только для знакомых четырёхсловных реплик. Не меняет
// сохранённую попытку и не объявляет ошибкой «Je la cherche.» или новые обороты.
function feedbackKind(a,id) {
  const key=Object.hasOwn(messages,a?.kind)?a.kind:'unknown';
  if (key!=='unknown'||a?.goal!=null||!Object.hasOwn(scenes,id)) return key;
  const part=normaliseTurn(a.text).match(/^je (la|une) cherche (pharmacie|boulangerie|librairie)$/u);
  if (!part) return key;
  const [,article,word]=part, scene=scenes[id];
  return word===nouns[scene.noun].word && article!==contrasts[scene.intent].article?'orderArticle':'order';
}
export function replyResult(a,count=1,hint=false,id) {
  const key=feedbackKind(a,id);
  const [tone,title,text]=messages[key];
  const qualifier=a?.help&&key!=='skip' ? (count>1?'повторная попытка':hint?'с подсказкой':'с опорой') : '';
  const state=qualifier&&tone==='correct'?'nuance':tone;
  const note=key!=='meaning'?text:'Грамматика в порядке. '+(a.intent==='known'
    ? 'Собеседник должен узнать нужное место. А есть ли у вас общий ориентир?'
    : 'Теперь собеседник может предложить одно из подходящих мест. Решит ли это твою задачу?');
  if (qualifier && a.goal && Object.hasOwn(assistedTitles,key))
    return {state,title:assistedTitles[key],qualifier,note:trainingNote+' '+note,assisted:tone==='correct'};
  return {state,title,qualifier,note};
}
function savedReply(l,id) {
  const item=l.answers[id];
  return replyResult(item.last,item.count,!!l.seen['hint-'+id],id);
}

const misspelledVerbs=[...typos].filter(t=>t.startsWith('je ')).map(t=>t.slice(3));
function replyFeedback(l,id,showModel) {
  const item=l.answers[id], a=item.last;
  const sample=audioCatalog[target(id)];
  const names=Object.values(nouns).map(n=>n.word);
  const articles=['une','la'];
  const marks={
    model:articles, alternative:articles, short:articles, pointing:['cette'], nearest:['plus','proche'],
    meaning:articles, order:articles, orderArticle:articles, gender:['le','un'], agreement:['cherches','cherchez'],
    person:['libraire'],place:names, register:['veux'],
    spelling:[...nouns[scenes[id].noun].typos,...misspelledVerbs,'ou']
  };
  const kind=feedbackKind(a,id);
  const ownMarks=Object.hasOwn(marks,kind)?marks[kind]:[];
  const changedName=a.kind==='person'||a.kind==='place'||(a.kind==='spelling'&&
    nouns[scenes[id].noun].typos.some(t=>normaliseTurn(a.text).endsWith(' '+t)));
  const verbError=a.kind==='agreement'||a.kind==='register'||(a.kind==='spelling'&&normaliseTurn(a.text).startsWith('je '));
  const modelMarks=changedName?names:verbError?['cherche']:articles;
  const duplicate=a.kind==='model'&&a.text.trim().toLowerCase()===sample.fr.toLowerCase();
  return verdict({...savedReply(l,id),answer:a.text,
    answerLabel:id==='diagnostic'?'Твой ответ до объяснения':'Твой ответ',
    model:showModel&&!duplicate?sample.fr:null,marks:ownMarks,modelMarks});
}

// Только подтверждение предыдущего действия, без оценки и утечки ключа.
function receipt(previous,when) {
  if (!previous) return '';
  const saved=previous.kind==='skip'?'Пропуск отмечен.':'Попытка сохранена.';
  return `<p class="receipt"><span aria-hidden="true">…</span> ${saved} Разбор ${when}.</p>`;
}

function initLesson(s) {
  const l=s.lesson??={};
  l.step??=0; l.completedAt??=null; l.dueDate??=null;
  l.drafts??={}; l.answers??={}; l.delayed??={}; l.delayed.completedAt??=null;
  l.seen??={}; l.pick??={}; l.open??={}; l.conflicts??={};
  return l;
}
function record(l,id,text,result,source,help=false) {
  const old=l.answers[id];
  const entry={text:text.slice(0,400),...result,source,help:Boolean(help),at:new Date().toISOString(),version:1};
  l.answers[id]={first:old?.first??entry,last:entry,count:(old?.count??0)+1};
}
function independent(l,id) {
  const last=l.answers[id]?.last;
  return !!last?.goal && l.answers[id].count===1 && !last.help;
}
function canFinish(item) {
  return item && (item.last?.goal===true || item.count>=2 || item.last?.kind==='skip');
}
function pageHead(l,delayed,title,subtitle='') {
  const mode=delayed?'На следующий день · 2 мин':`Урок 01 · ${l.step+1}/${lessonSteps.length} · ${lessonSteps[l.step]} · ${minutes[l.step]} мин`;
  return `<header class="page-head"><p class="eyebrow">${mode}</p><h1 tabindex="-1">${title}</h1>${subtitle?`<p class="lede">${subtitle}</p>`:''}</header>`;
}
const strip = (l,key,title,body) => `<details data-panel="${key}"${l.open[key]?' open':''}><summary>${title}</summary>${body}</details>`;

function field(ctx,l,id,label,skipLabel='Пока не знаю') {
  const current=l.drafts[id]??'';
  const competing=Object.hasOwn(l.conflicts,id);
  const retry=!!l.answers[id];
  const clear=(value)=>ctx.esc(String(value??'').slice(0,400));
  const conflict=competing?`<div class="feedback review"><strong>Два варианта ответа</strong>
    <p>В другой вкладке ответ изменился. Выбери, что оставить в поле.</p>
    <p>Основной: ${fr(clear(current)||'…')}</p>
    <p>Вторая версия: ${fr(clear(l.conflicts[id])||'…')}</p>
    ${nav(button('resolve','Основной','secondary','data-choice="main"'),button('resolve','Второй','secondary','data-choice="copy"'))}</div>`:'';
  return `<div class="lesson-field" data-field="${id}">${conflict}
    <label for="turn-${id}">${retry?'Попробуй ещё раз':'Твоя реплика по-французски'}</label>
    <textarea class="lesson-answer" id="turn-${id}" name="turn-${id}" rows="2" maxlength="400" lang="fr" autocomplete="off" spellcheck="false" autocorrect="off" ${competing?'readonly':''}>${clear(current)}</textarea>
    <div data-warning role="status"></div>
    ${competing?'':nav(button('reply',label),button('skip',skipLabel,'quiet'))}</div>`;
}

function diagnostic(ctx,l) {
  const s=scenes.diagnostic;
  return pageHead(l,false,s.title,s.task)
    +field(ctx,l,'diagnostic','Сохранить попытку','Начинаю с нуля')
    +`<p class="hint">Не знаешь, с чего начать? Пропусти без штрафа. К этой попытке вернёмся в конце.</p>`;
}

function audioTurn(ctx,l,id,clip,order='') {
  return `<div class="lesson-control" data-ear="${id}">${order?`<p class="eyebrow">${order}</p>`:''}${ctx.audio(clip)}</div>`;
}
function earTask(ctx,l,id) {
  const ex=listening[id], answered=l.answers[id]?.first;
  const explanation=id==='place'
    ? strip(l,'earWords','Сначала познакомиться со словами',`<p>${fr('Je cherche…')} означает «я ищу…». В конце прозвучит одно из двух мест:</p>
      <p>${fr('la pharmacie')} · аптека</p>${ctx.audio('pharmacy',{transcript:false})}
      <p>${fr('la boulangerie')} · булочная</p>${ctx.audio('bakery',{transcript:false})}`)
    : id==='detail'
      ? strip(l,'earSound','Как звучат два коротких слова?',`<p lang="fr">une</p>${ctx.audio('articleUne',{transcript:false})}<p lang="fr">la</p>${ctx.audio('articleLa',{transcript:false})}`)
      : '';
  const audioItems=ex.clips.map((clip,i)=>audioTurn(ctx,l,id,clip,ex.clips.length>1?`Реплика ${i+1}`:'')).join('');
  const question=nav(...ex.options.map(([key,label])=>button('heard',label,key==='skip'?'quiet':'secondary',`data-value="${key}" data-id="${id}"`)));
  const saved=answered?'':id==='place'?receipt(l.answers.diagnostic?.first,'в конце урока'):
    id==='delayedEar'?receipt(l.answers.tomorrow?.first,'после аудио'):'';
  return saved+pageHead(l,id==='delayedEar',ex.title,ex.intro)+audioItems+explanation+
    (answered?earFeedback(ctx,l,id)+nav(button('next-ear',id==='place'?'Услышать разницу':'Разобрать фразы'))
      : question+`<p class="hint">Если нужна расшифровка, её можно открыть. Тогда отметим опору на текст.</p>`);
}
export function earResult(a) {
  if (!a || a.kind==='skip') return {state:'skip',title:'Пропуск · без оценки'};
  const unverified=a.source==='unverified';
  const qualifier=unverified?'без полного прослушивания':a.source==='transcript'?'с расшифровкой':
    a.help?'с подсказкой':'на слух';
  return {
    state:a.goal?(unverified||a.help?'nuance':'correct'):'incorrect',
    title:a.goal?(unverified?'Ответ совпал':'Верно'):'Ответ не совпал',qualifier,
    assisted:a.goal&&a.help&&!unverified
  };
}
function earFeedback(ctx,l,id) {
  const a=l.answers[id]?.first;
  if (!a) return '';
  const ex=listening[id], choice=key=>ex.options.find(row=>row[0]===key)?.[1];
  const extra=a.kind!=='skip'&&a.source==='unverified'?'Как ответ на слух не засчитываем. ':
    a.help&&a.goal?trainingNote+' ':'';
  return section(verdict({...earResult(a),lang:'ru',answer:a.kind==='skip'?null:choice(a.text),
    model:a.goal?null:choice(ex.correct),note:extra+ex.why})+
    (id==='place'?[]:ex.clips).map(key=>`<p class="lesson-phrase" lang="fr">${audioCatalog[key].fr.replace(/\b(une|la)\b/g,'<strong>$1</strong>')}</p>`).join(''));
}

function phonetic(ctx,l) {
  return strip(l,'phonetic','Произнести вслух: губы и ритм',`
    <img class="lesson-figure" src="./art/lips.svg" width="336" height="118" alt="Для [y] губы округлены, для [a] рот открыт без округления.">
    <p><strong lang="fr">une [yn]</strong>. Подними переднюю часть языка, как для [i]. Сохрани её положение и округли губы. В конце отчётливо произнеси [n].</p>
    ${ctx.audio('articleUne',{transcript:false})}
    <p><strong lang="fr">la [la]</strong>. Начни с [l], затем открой рот для [a]. Губы не вытягивай.</p>
    ${ctx.audio('articleLa',{transcript:false})}
    <p>Теперь скажи всю просьбу слитно, не делая паузы за артиклем. Слушай, как голос выделяет конец группы: ${fr('une pharma<strong>cie</strong>')}.</p>
    <p class="meta">Проговаривай самостоятельно. Курс ничего не записывает и не оценивает твоё произношение.</p>
    ${nav(ai('sounds','pronunciation','Подготовить разбор произношения с ИИ'))}`);
}
function rule(ctx,l) {
  const active=l.pick.scene==='known'?'known':'any';
  const scene=contrasts[active];
  const switches=Object.entries(contrasts).map(([key,v])=>button('switch',fr(v.article),key===active?'primary':'secondary',`data-value="${key}" aria-pressed="${key===active}"`));
  const both=l.seen.compared;
  const predict=l.answers.prediction?.first;
  const beClear=`<p class="hint">${fr('Je')} значит «я», ${fr('cherche')} значит «ищу». Подчёркнутое слово перед ${fr('pharmacie')} называется <strong>артиклем</strong>.</p>`;
  const compare=section(`<h2>Сравни две просьбы</h2>
    <div class="lesson-control">${frame('pharmacie','une')}<p>Мне нужна аптека. Можно предложить ближайшую.</p></div>
    <div class="lesson-control">${frame('pharmacie','la')}<p>Мне нужна та самая аптека. Другой адрес не решит задачу.</p></div>
    <p><strong>Ключ к языку.</strong> ${appLabels.question} В русском эту разницу часто подсказывает сама ситуация. Во французском здесь ещё и меняется артикль.</p>
    ${strip(l,'limits','А если я говорю об этом впервые?',`<p>${appLabels.idea}</p><p>Это два случая из многих. Сейчас сравниваем только просьбы о месте, а не все значения артиклей.</p>`)}
    ${phonetic(ctx,l)}`);
  const prediction=section(`<h2>Проверь догадку</h2>
    <p>Портье молча отметил аптеку и протянул тебе карту. До этого вы не произнесли ни слова. Можно ли сразу сказать ${fr('la pharmacie')}?</p>`+
    (predict
      ? verdict({state:predict.goal?'nuance':'incorrect',assisted:!!predict.goal,
          title:predict.goal?'Верно с опорой':'Не засчитано: отметки достаточно',
          lang:'ru',answer:predict.text==='yes'?'Да, оба видим отметку':'Нет, сначала надо назвать',
          model:predict.goal?null:'Да, оба видим отметку',
          note:'Необязательно сначала назвать аптеку вслух. Вы оба видели, какую он отметил.'})+
        nav(button('next','Попробовать самому'),ai('rule'))
      : nav(button('predict','Да, оба видим отметку','secondary','data-value="yes"'),button('predict','Нет, сначала надо назвать','secondary','data-value="no"'))));
  return pageHead(l,false,'Что изменится от одного слова?',appLabels.hook)
    +frame('pharmacie',scene.article)
    +nav(...switches)+beClear
    +section(`<h2>${scene.label}</h2><p>${scene.scene}</p>
      <img class="lesson-figure" src="./art/${scene.map}.svg" width="432" height="184" alt="${scene.alt}">
      <p>${scene.nuance}</p>
      ${ctx.audio(scene.audio,{transcript:false})}
      ${note(`<p class="eyebrow">Сотрудник может ответить</p><p lang="fr">${audioCatalog[scene.response].fr}</p><p>${audioCatalog[scene.response].ru}</p>${ctx.audio(scene.response,{transcript:false})}`)}`)
    +(both ? compare+prediction : nav(button('switch','Заменить '+fr('une')+' на '+fr('la'),'primary','data-value="known"')));
}
function preview(ctx,l) {
  return pageHead(l,false,'Как назвать место?','Вспомни место по картинке в голове. Произнеси слово с артиклем, затем сравни с записью.')
    +wordPreview.map(v=>`<div class="lesson-control"><p class="lesson-phrase" lang="fr">${v.fr}</p><p><strong>${v.ru}${v.ru.endsWith('…')?'':'.'}</strong> ${v.why}</p>${ctx.audio(v.audio,{transcript:false})}</div>`).join('')
    +`<p>Аптека, булочная и книжный магазин здесь обозначены словами женского рода: ${fr('la pharmacie')}, ${fr('la boulangerie')}, ${fr('la librairie')}. По-русски «магазин» мужского рода, но род по переводу не угадаешь. Запоминай их с ${fr('la')}, но в самой просьбе выбирай между ${fr('une')} и ${fr('la')} по смыслу.</p>
      <p>Добавить вежливости можно словами ${fr('s’il vous plaît')} («пожалуйста») в конце просьбы. А ${fr('excusez-moi')} («простите») привлекает внимание в начале. Оба дополнения необязательны.</p>`
    +nav(button('ready','Закрыть слова и проверить себя'));
}
function model(ctx,id) {
  const slot=target(id);
  return `<div class="lesson-control"><p>${audioCatalog[slot].ru}</p>${ctx.audio(slot,{transcript:false})}</div>`;
}
function branch(ctx,l) {
  const a=l.answers.talk?.last, chosen=l.pick.intent;
  if (!a || a.kind==='skip') return '';
  const reliable=['model','alternative','meaning','short','nearest'].includes(a.kind);
  if (!reliable && !['any','known'].includes(chosen))
    return note(`<p>Какую мысль ты хотел передать? Покажу возможную реакцию, не оценивая исходную реплику.</p>`+
      nav(button('intent','Подойдёт одна из аптек','secondary','data-value="any"'),button('intent','Я имею в виду конкретную','secondary','data-value="known"')));
  const key=(reliable?a.intent:chosen)==='known'?'which':'near';
  const turn=audioCatalog[key];
  return note(`<p class="eyebrow">Сотрудник · возможный ответ</p>
      ${reliable?'':'<p class="meta">Это реакция на твоё пояснение, не оценка французского.</p>'}
      <p class="lesson-phrase" lang="fr">${turn.fr}</p><p>${turn.ru}</p>${ctx.audio(key,{transcript:false})}
      <p>${key==='which'?'Ты оставил сотруднику вопрос: о какой аптеке речь? Если адрес неважен, уточни свою просьбу.':'Он готов подсказать дорогу и предлагает показать её на карте. Если согласен, скажи вслух «Да, спасибо».'}</p>
      ${key==='near'?strip(l,'thanks','Сравнить с ответом гостя',`<p lang="fr">Oui, merci.</p>${ctx.audio('yes',{transcript:false})}`):''}
      `);
}
function exercise(ctx,l,id) {
  const s=scenes[id], item=l.answers[id], talk=id==='talk';
  const last=item?.last, finished=canFinish(item)||l.seen['model-'+id];
  const answer=last?replyFeedback(l,id,finished)+(finished?model(ctx,id):'')+(talk?branch(ctx,l):''):'';
  const help=strip(l,'hint-'+id,'Нужна подсказка?',`<p>${appLabels.question}</p>
      <p>Начни с ${fr('Je cherche…')} («Я ищу…»). Выбери артикль и назови место: ${fr(nouns[s.noun].word)}.</p>`);
  const label=finished?'':talk?(last?'Уточнить просьбу':'Обратиться к сотруднику'):(last?'Проверить ещё раз':'Проверить фразу');
  const after=finished
    ? nav(button('next',talk?'Перейти к двум ситуациям':'Начать диалог'),ai(id,talk?'dialogue':'grammar'))
    : field(ctx,l,id,label,last?'Показать образец':'Пока не знаю')+help
      +nav(dest('grammar','Вернуться к объяснению','quiet'),ai(id,talk?'dialogue':'grammar'));
  return pageHead(l,false,s.title,s.task)+answer+after;
}

function transfer(ctx,l,id) {
  const s=scenes[id], later=id==='tomorrow', second=id==='transferB';
  const title=(later?'':second?'2 из 2. ':'1 из 2. ')+s.title;
  const used = later?l.delayed.aid:l.aid;
  return (second?receipt(l.answers.transferA?.first,'после второй ситуации'):'')+pageHead(l,later,title,s.task)
    +field(ctx,l,id,second?'Разобрать обе ситуации':later?'Сохранить и послушать':'Сохранить и перейти ко второй','Оставить без ответа')
    +`<p class="hint">${later?'После своей реплики ты услышишь новую просьбу.':'Сначала обе попытки, затем разбор. Можно ответить своими словами.'}</p>`
    +`<p class="meta">${used?'Отметим, что ты заходил в другие учебные материалы.':'При возврате к материалам отметим, что у тебя была опора.'}</p>`
    +nav(dest('grammar','Вернуться к объяснению','quiet'));
}
function reviewOne(ctx,l,id) {
  const s=scenes[id], a=l.answers[id]?.first;
  if(!a) return '';
  const explain={
    transferA:'Фотография помогает волонтёру понять, о каком магазине речь. Другой магазин не приведёт тебя на встречу.',
    transferB:'Книгу можно купить в разных местах. Прохожий волен предложить один из магазинов.',
    tomorrow:'Друг уже знает точку выдачи, даже если ещё ни разу не произнёс её название.'
  };
  return section(`<h2>${s.title}</h2><p>${s.task}</p>`+replyFeedback(l,id,true)
    +`<p>${explain[id]}</p>`+model(ctx,id)
    +nav(ai(id,'review')));
}
function resultsList(l,items) {
  return `<dl class="lesson-evidence">${items.map(([title,id])=>{
    const item=l.answers[id], a=item?.last;
    const outcome=Object.hasOwn(listening,id)?earResult(a):a?savedReply(l,id):{state:'skip',title:'Нет ответа'};
    return `<dt><strong>${title}</strong></dt><dd>${verdictTitle(outcome,true)}</dd>`;
  }).join('')}</dl>`;
}
function continueDay(ctx) {
  const plan=dayPlan(ctx.state(),ctx.today?.()??localDay());
  return '<div class="day-handoff"><p class="eyebrow">Занятие дня · 0'+plan.day+'</p><p>'+ctx.esc(plan.detail)+'</p>'+
    nav(dest(plan.resume??plan.route,plan.action,'primary'))+'</div>';
}
function summary(ctx,l) {
  const first=l.answers.diagnostic?.first;
  const date=ctx.today?.()??localDay();
  const due=l.dueDate && date>=l.dueDate;
  const label=l.delayed.completedAt?'Проверка пройдена':due?'Проверка уже открыта':'Новая проверка · '+dateLabel(l.dueDate);
  const report=resultsList(l,[['Встреча с автором','transferA'],['В дорогу','transferB']]);
  const earlier=resultsList(l,[['Слово на слух','place'],['Разница реплик','detail'],
    ['Просьба о булочной','practice'],['Диалог','talk']]);
  const conclusion = ['transferA','transferB'].every(k=>independent(l,k)&&l.answers[k]?.last?.article)
    ? 'Обе новые ситуации получились без открытой подсказки. Теперь проверь, сохранится ли различие после перерыва.'
    : 'Сравни два ответа: понял ли собеседник, о каком месте речь? Вариант, которого проверка не знает, ошибкой не считается.';
  const initial = !first?.text ? verdict({state:'skip',title:'Первая попытка без ответа',
      model:audioCatalog[target('diagnostic')].fr,modelMarks:['une'],note:'Сравнить этот результат с исходным пока нельзя.'})
    : replyFeedback(l,'diagnostic',true)+
      `<p>${first.goal?'Смысл получился ещё до занятия. Это не доказывает, что ему научил урок.':'Сверь первую формулировку с просьбой у стойки.'}</p>`;
  return pageHead(l,false,'Что получилось?')+report+continueDay(ctx)+`<p>${conclusion}</p>`
    +reviewOne(ctx,l,'transferA')+reviewOne(ctx,l,'transferB')
    +`<h2>Раньше в уроке</h2>`+earlier
    +`<p class="meta">Это проверка понимания и письменных реплик. Произношение и уровень языка мы не измеряли.</p>`
    +strip(l,'diagnosticReport','Сравнить с первой попыткой',initial+model(ctx,'diagnostic'))
    +section(`<h2>${label}</h2><p>${l.delayed.completedAt?'Можно посмотреть разбор или перейти к практике.':'Сначала открой задание без повторения. В нём одна новая просьба и одно аудио.'}</p>`+
      nav(l.delayed.completedAt?dest('delayed','Посмотреть разбор'):dest('home','На главную'),
        dest('route','Маршрут')))
    +section(`<h2>Вне урока</h2><p>По дороге представь, что впервые попал в этот район. Попроси прохожего подсказать аптеку. Потом представь, что вы оба смотрите на одну отмеченную точку. Как изменится просьба? Произнеси обе вслух.</p>`+
      nav(dest('review','К повторению'),dest('grammar','К объяснению','quiet')));
}
function delayedView(ctx,l) {
  if(l.delayed.completedAt) {
    return pageHead(l,true,'После перерыва',l.delayed.aid?'Ты заходил в учебные материалы до конца проверки. Учти это при сравнении с первым днём.':'Можно сравнить результат с первым днём.')
      +resultsList(l,[['Своя просьба','tomorrow'],['Ответ собеседнику','delayedEar']])
      +continueDay(ctx)+reviewOne(ctx,l,'tomorrow')
      +section(`<h2>За стойкой</h2>${earFeedback(ctx,l,'delayedEar')}${ctx.audio('dayAfter')}${nav(ai('delayedEar','review'))}`)
      +nav(dest('review','К повторению'),dest('lesson','Итог урока'));
  }
  if(!l.completedAt || !l.dueDate || (ctx.today?.()??localDay())<l.dueDate) {
    const info=l.completedAt ? 'Проверка откроется '+dateLabel(l.dueDate)+' по местному календарю. Начни с неё до повторения.' : 'Сначала заверши основной урок. На следующий день здесь появится новая задача.';
    return pageHead(l,true,'Проверка после перерыва',info)+nav(dest('lesson',l.completedAt?'Итог урока':'К уроку','primary'),dest('home','На главную'));
  }
  return l.answers.tomorrow ? earTask(ctx,l,'delayedEar') : transfer(ctx,l,'tomorrow');
}
function htmlFor(ctx,l,delayed) {
  if(delayed) return delayedView(ctx,l);
  switch(l.step) {
    case 0: return diagnostic(ctx,l);
    case 1: return earTask(ctx,l,l.seen.nextEar?'detail':'place');
    case 2: return rule(ctx,l);
    case 3: return l.seen.words?exercise(ctx,l,'practice'):preview(ctx,l);
    case 4: return exercise(ctx,l,'talk');
    case 5: return transfer(ctx,l,l.answers.transferA?'transferB':'transferA');
    case 6: return summary(ctx,l);
    default: return diagnostic(ctx,l);
  }
}

function showAI(ctx,id,mode,attempt='') {
  const s = Object.hasOwn(scenes,id)?scenes[id]:null;
  const listen=id==='delayedEar';
  const item=s?nouns[s.noun].word:'pharmacie';
  ctx.prompt({
    mode,level:'Начало A1, взрослый русскоязычный ученик',
    topic:mode==='pronunciation'?'Ритм просьбы и звуки [y], [a]':'Как собеседник узнаёт нужное место',
    construction:listen?audioCatalog.dayAfter.fr:`Je cherche une ${item}. / Je cherche la ${item}.`,
    context:s?.task??(listen?listening.delayedEar.intro:'Сначала нужна одна из аптек, затем та, которую сотрудник обвёл на общей карте.'),
    task:mode==='pronunciation'?'Объясни, как произнести артикль в связной просьбе. Предложи одно упражнение на слух и одну фразу вслух.':
      listen?listening.delayedEar.title+' · '+listening.delayedEar.intro:'Помоги выразить моё намерение. Сначала уточни, что я хочу сказать. Отдельно разбери выбор артикля и формулировку просьбы.',
    attempt
  });
}
function writeReply(l,id,value,skip) {
  const entry=skip?blank('skip'):evaluateReply(value,id);
  const assisted=!!l.answers[id] || !!l.seen['hint-'+id] || !!l.seen['prompt-'+id]
    || (scenes[id].role==='transfer' && l.aid) || (id==='tomorrow' && l.delayed.aid);
  record(l,id,skip?'':value,entry,skip?'skipped':'limited-phrases',assisted);
  if(!skip)l.drafts[id]=value;
  delete l.pick.intent;
  if(id==='diagnostic')l.step=1;
  if(id==='transferB' && l.answers.transferA && !l.completedAt) {
    const now=new Date();
    l.step=6; l.completedAt=now.toISOString(); l.dueDate=nextDay(now);
  }
}
function writeListening(l,id,value) {
  if(l.answers[id])return;
  const exercise=listening[id];
  const transcript=exercise.clips.some(clip=>l.seen['text:'+clip]);
  const finished=exercise.clips.every(clip=>l.seen['heard:'+id+':'+clip]);
  const support=id==='place'?l.seen.earWords:id==='detail'?l.seen.earSound:l.delayed.aid;
  const skip=value==='skip', correct=exercise.correct===value;
  record(l,id,value,skip?blank('skip'):graded(correct?'heard':'listen-again',correct,null,null,null),
    transcript?'transcript':finished?'audio':'unverified',transcript||support||!finished);
  if(id==='delayedEar') l.delayed.completedAt=new Date().toISOString();
}
function draftsInSync(l,before,id) {
  return l.step===before.step && (l.answers[id]?.count??0)===(before.answers[id]?.count??0);
}

export function renderLesson(root,ctx,{delayed=false}={}) {
  const l=initLesson(ctx.state());
  root.innerHTML=`<article class="lesson panel"><div role="status" data-lesson-warning hidden></div>${htmlFor(ctx,l,delayed)}</article>`;
  const page=root.querySelector('.lesson');
  const area=page.querySelector('textarea.lesson-answer');
  const fieldId=page.querySelector('[data-field]')?.dataset.field;
  function warn(text) {
    if(!page.isConnected)return;
    const box=page.querySelector('[data-warning]')??page.querySelector('[data-lesson-warning]');
    box.hidden=false; box.textContent=text; box.className='feedback review';
  }
  function failure() {warn('Не удалось сохранить изменение. Скопируй ответ и проверь хранилище в настройках.');}
  const update=(fn,meta)=>ctx.update(d=>fn(initLesson(d)),meta);
  function redraw(focus='h1') {
    if(!page.isConnected)return;
    ctx.refresh();
    const next=root.querySelector(focus)??root.querySelector('h1');
    if(next) {
      if(focusVerdict(next))return;
      if(!next.matches('button,textarea'))next.tabIndex=-1;
      next.focus({preventScroll:true});
      if(focus==='h1'){
        window.scrollTo(0,0);
        const notice=root.querySelector('.receipt,.lesson-evidence');
        const region=document.getElementById('announce');
        if(notice&&region)region.textContent=notice.innerText;
      }
      else next.scrollIntoView({block:'nearest'});
    }
  }

  if(area && fieldId && !area.readOnly) {
    let previous=area.value;
    area.addEventListener('input',()=>{
      const value=area.value.slice(0,400), baseline=previous;
      const warning=page.querySelector('[data-warning]');
      if(warning?.hasAttribute('data-empty')){
        warning.textContent='';warning.removeAttribute('data-empty');
      }
      previous=value;
      let clash=false;
      update(current=>{
        const live=current.drafts[fieldId]??'';
        if(!draftsInSync(current,l,fieldId)||Object.hasOwn(current.conflicts,fieldId)||(live!==baseline && live!==value)) {
          current.conflicts[fieldId]=value;clash=true;return;
        }
        current.drafts[fieldId]=value;
      },{draft:{id:fieldId, value, baseline, step:l.step, count:l.answers[fieldId]?.count??0}}).then(()=>{
        if(clash && page.isConnected)redraw('[data-choice="main"]');
      }).catch(failure);
    });
  }
  for(const panel of page.querySelectorAll('details[data-panel]')) {
    const id=panel.dataset.panel;
    panel.addEventListener('toggle',()=>{
      if(!page.isConnected)return;
      const shown=panel.open;
      update(current=>{current.open[id]=shown;if(shown)current.seen[id]=true;}).catch(failure);
    });
  }
  for(const block of page.querySelectorAll('[data-ear] [data-audio-wrapper]')) {
    const text=block.querySelector('details'), id=block.dataset.audioWrapper;
    if(!text)continue;
    const key='transcript:'+block.closest('[data-ear]').dataset.ear+':'+id;
    text.open=!!l.open[key];
    text.addEventListener('toggle',()=>{
      if(!page.isConnected)return;
      const shown=text.open;
      update(current=>{current.open[key]=shown;if(shown)current.seen['text:'+id]=true;}).catch(failure);
    });
  }
  page.addEventListener('audio-evidence',event=>{
    const key=event.target.closest('[data-ear]')?.dataset.ear;
    if(!key || !Object.hasOwn(listening,key))return;
    const {id,kind}=event.detail??{};
    if(!listening[key].clips.includes(id) || !['transcript','ended'].includes(kind))return;
    update(current=>{
      if(kind==='transcript')current.seen['text:'+id]=true;
      else current.seen['heard:'+key+':'+id]=true;
    }).catch(failure);
  });
  let busy=false;
  page.addEventListener('click',async event=>{
    const control=event.target.closest('[data-lesson-action]');
    if(!control || busy)return;
    const {lessonAction:act,id,value,mode,route,choice}=control.dataset;
    const currentValue=(area?.value??'').slice(0,400);
    busy=true;
    let focus='h1';
    try {
      if(act==='go') {
        if(route==='grammar' && (fieldId==='practice'||fieldId==='talk'))
          await update(current=>{current.seen['hint-'+fieldId]=true;});
        if(page.isConnected)ctx.go(route);
        return;
      }
      if(act==='ai') {
        if(fieldId===id)await update(current=>{current.seen['prompt-'+id]=true;});
        const answer=l.answers[id]?.last?.text??'';
        const attempt=id==='delayedEar'?listening.delayedEar.options.find(([key])=>key===answer)?.[1]??'':fieldId===id?currentValue:answer;
        if(page.isConnected)showAI(ctx,id,mode,attempt);
        return;
      }
      if(act==='reply' && !currentValue.trim()) {
        warn('Без оценки. Напиши реплику или выбери пропуск под полем.');
        const warning=page.querySelector('[data-warning]');
        if(warning){warning.className='receipt';warning.dataset.empty='';}
        area?.focus();return;
      }
      await update(current=>{
        if(current.step!==l.step || !!current.delayed.completedAt!==!!l.delayed.completedAt)return;
        switch(act) {
          case 'resolve':
            if(!draftsInSync(current,l,fieldId))break;
            if(choice==='copy' && Object.hasOwn(current.conflicts,fieldId))
              current.drafts[fieldId]=current.conflicts[fieldId];
            delete current.conflicts[fieldId];
            focus='textarea';
            break;
          case 'reply':
          case 'skip':
            if(!Object.hasOwn(scenes,fieldId) || !draftsInSync(current,l,fieldId))break;
            if(Object.hasOwn(current.conflicts,fieldId))break;
            if(act==='reply' && (current.drafts[fieldId]??'')!==currentValue &&
              (current.drafts[fieldId]??'')!==(l.drafts[fieldId]??'')) {
              current.conflicts[fieldId]=currentValue;break;
            }
            if(act==='skip' && current.answers[fieldId]) current.seen['model-'+fieldId]=true;
            else writeReply(current,fieldId,currentValue,act==='skip');
            if(fieldId==='practice'||fieldId==='talk')focus='.verdict';
            break;
          case 'heard':
            writeListening(current,id,value);
            if(id!=='delayedEar')focus='.verdict';
            break;
          case 'next-ear':
            if(l.seen.nextEar && current.answers.detail) current.step=2;
            else if(current.answers.place) current.seen.nextEar=true;
            break;
          case 'switch':
            current.pick.scene=value;
            if(value==='known') current.seen.compared=true;
            focus='[data-lesson-action="switch"][aria-pressed="true"]';
            break;
          case 'predict':
            if(!current.answers.prediction)record(current,'prediction',value,graded('reason',value==='yes',null,null,null),'guided',true);
            focus='.verdict';break;
          case 'ready':
            current.seen.words=true;break;
          case 'intent':
            current.pick.intent=value;focus='.lesson-note';break;
          case 'next':
            if((current.step===2&&current.answers.prediction) || (current.step===3&&(canFinish(current.answers.practice)||current.seen['model-practice']))
              || (current.step===4&&(canFinish(current.answers.talk)||current.seen['model-talk'])))current.step++;
            break;
        }
      });
      redraw(focus);
    } catch {failure();}
    finally {busy=false;}
  });
}
