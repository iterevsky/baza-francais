// БАЗА. FRANÇAIS | 01. Механика пилота. Содержимое и стабильные ID: content.js.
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
const status = (kind,title,body) => `<div class="feedback ${kind}" role="status"><strong>${title}</strong><p>${body}</p></div>`;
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

const messages = {
  model:['good','Фраза подходит','Смысл передан. Использованы и нужный здесь артикль, и «я ищу».'],
  alternative:['good','Другой способ спросить','По смыслу подходит. Выбор артикля виден, а оборот «я ищу» здесь не проверялся.'],
  short:['good','Короткая просьба','В этой ситуации можно обойтись короткой просьбой. Полное предложение пока не проверено.'],
  pointing:['good','Указание понятно','Когда оба видят изображение, можно указать на него словом «эта». Такой ответ решает задачу, но выбор артикля не проверяет.'],
  nearest:['good','Можно спросить о ближайшем месте','Ближайшее место выделяется по расстоянию. Поэтому здесь уместно la, даже если у тебя не было адреса. Это удачная просьба, но другая конструкция.'],
  place:['review','В ответе другое место','Проверь название в конце реплики. Оно знакомое, но соответствует другой ситуации.'],
  unknown:['unclear','Нужна самопроверка','Не могу надёжно проверить эту реплику. Она может подойти. Сравни её смысл с ситуацией, а не только слова с образцом.'],
  skip:['unclear','Без ответа','Это место можно разобрать по образцу, а позже попробовать без него.'],
  missing:['review','Не хватает слова','Здесь перед названием места нужен артикль или другое слово, которое его заменяет. Спроси себя: собеседник узнает нужное место?'],
  gender:['review','Проверь род','Французское название этого места женского рода. Вспомни, какие две формы женского рода мы сравнивали.'],
  agreement:['review','Проверь глагол','Форма глагола должна подходить к «я». Вспомни, как заканчивается слово после je.'],
  spelling:['review','Проверь написание','Похоже на опечатку или пропуск знака над буквой. Сравни написание по частям. По неточному совпадению я не буду оценивать всю фразу.'],
  register:['review','Просьба звучит иначе','«Я хочу» может быть уместно в другом разговоре. Здесь нужно объяснить, что ты ищешь место.'],
  person:['review','Магазин или человек?','Во французском libraire обозначает человека, который продаёт книги. Нам нужно название самого магазина.'],
  meaning:['review','Грамматика в порядке, смысл другой',''],
  empty:['unclear','Попробуй написать фразу','Если пока не получается, можно честно пропустить попытку.']
};
function feedback(result) {
  const key = Object.hasOwn(messages,result?.kind) ? result.kind : 'unknown';
  const [css,title,body]=messages[key];
  const nuance = result?.intent==='known'
    ? 'Фраза звучит так, словно собеседник уже может узнать нужное место. А есть ли у вас общий ориентир?'
    : 'Теперь собеседник может предложить одно из подходящих мест. Решит ли это твою задачу?';
  return status(css,title,key==='meaning'?nuance:body);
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
  return pageHead(l,id==='delayedEar',ex.title,ex.intro)+audioItems+explanation+
    (answered?earFeedback(ctx,l,id)+nav(button('next-ear',id==='place'?'Услышать разницу':'Разобрать фразы'))
      : question+`<p class="hint">Если нужна расшифровка, её можно открыть. Тогда отметим опору на текст.</p>`);
}
function earFeedback(ctx,l,id) {
  const a=l.answers[id]?.first;
  if (!a) return '';
  const ex=listening[id], chosen=ex.options.find(([key])=>key===a.text)?.[1]??'Нет ответа';
  const title=a.kind==='skip'?'Без оценки':a.source==='unverified'?'Аудио не дослушано':a.goal===true?'Смысл совпал':id==='detail'?'Сравни ещё раз':'Проверим по тексту';
  const via=a.source==='transcript'?'С расшифровкой':a.source==='audio'?(a.help?'На слух с опорой':'На слух'):'Без подтверждённого прослушивания';
  return section(`<p class="meta">${via} · ${ctx.esc(chosen)}</p>`+
    status(a.kind==='skip'||a.source==='unverified'?'unclear':a.goal===true?'good':'review',title,ex.why)+
    (id==='place'?[]:ex.clips).map(key=>`<p class="lesson-phrase" lang="fr">${audioCatalog[key].fr}</p>`).join(''));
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
      ? status(predict.goal?'good':'review',predict.goal?'Да, отметки достаточно':'Важна общая подсказка','Необязательно сначала назвать аптеку вслух. Вы оба видели, какую он отметил.')+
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
  const slot=target(id), audio=audioCatalog[slot];
  return `<div class="lesson-control"><p class="eyebrow">Один из вариантов</p><p class="lesson-phrase" lang="fr">${audio.fr}</p><p>${audio.ru}</p>${ctx.audio(slot,{transcript:false})}</div>`;
}
function ownReply(ctx,result,label='Твой ответ') {
  return result?.text ? `<p class="lesson-note"><span class="meta">${label}: </span><span lang="fr">${ctx.esc(result.text)}</span></p>`:'';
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
      <p class="lesson-phrase" lang="fr">${turn.fr}</p><p>${turn.ru}</p>${ctx.audio(key,{transcript:false})}
      <p>${key==='which'?'Ты оставил сотруднику вопрос: о какой аптеке речь? Если адрес неважен, уточни свою просьбу.':'Он готов подсказать дорогу и предлагает показать её на карте. Если согласен, скажи вслух «Да, спасибо».'}</p>
      ${key==='near'?strip(l,'thanks','Сравнить с ответом гостя',`<p lang="fr">Oui, merci.</p>${ctx.audio('yes',{transcript:false})}`):''}
      ${reliable?'':'<p class="meta">Ветка выбрана по твоему объяснению, не по оценке французского.</p>'}`);
}
function exercise(ctx,l,id) {
  const s=scenes[id], item=l.answers[id], talk=id==='talk';
  const last=item?.last, finished=canFinish(item)||l.seen['model-'+id];
  const answer=last?ownReply(ctx,last)+(talk?branch(ctx,l):'')+feedback(last):'';
  const help=strip(l,'hint-'+id,'Нужна подсказка?',`<p>${appLabels.question}</p>
      <p>Начни с ${fr('Je cherche…')} («Я ищу…»). Выбери артикль и назови место: ${fr(nouns[s.noun].word)}.</p>`);
  const label=finished?'':talk?(last?'Уточнить просьбу':'Обратиться к сотруднику'):(last?'Проверить ещё раз':'Проверить фразу');
  const after=finished
    ? model(ctx,id)+nav(button('next',talk?'Перейти к двум ситуациям':'Начать диалог'),ai(id,talk?'dialogue':'grammar'))
    : field(ctx,l,id,label,last?'Показать образец':'Пока не знаю')+help
      +nav(dest('grammar','Вернуться к объяснению','quiet'),ai(id,talk?'dialogue':'grammar'));
  return pageHead(l,false,s.title,s.task)+answer+after;
}

function transfer(ctx,l,id) {
  const s=scenes[id], later=id==='tomorrow', second=id==='transferB';
  const title=(later?'':second?'2 из 2. ':'1 из 2. ')+s.title;
  const used = later?l.delayed.aid:l.aid;
  return pageHead(l,later,title,s.task)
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
  return section(`<h2>${s.title}</h2><p>${s.task}</p>`+ownReply(ctx,a)+feedback(a)
    +`<p>${explain[id]}</p>`+model(ctx,id)
    +`<p class="meta">${a.help?'С опорой на материалы':a.kind==='skip'?'Нет попытки':'Без открытой подсказки в задании'}</p>`
    +nav(ai(id,'review')));
}
function listeningSummary(l,key) {
  const a=l.answers[key]?.first;
  if(!a || a.kind==='skip') return 'Задание пропущено.';
  const how = a.source==='transcript'?'с расшифровкой':a.source==='audio'?
    (a.help?'на слух после подсказки':'на слух без расшифровки'):'без полного воспроизведения';
  return (a.goal?'Ответ совпал':'Ответ не совпал')+' · '+how+'.';
}
function proof(l,id) {
  const a=l.answers[id]?.last;
  if(!a || a.kind==='skip')return 'Нет ответа.';
  if(a.goal==null)return 'Нужна самопроверка. Автоматического зачёта нет.';
  if(!a.goal)return a.kind==='place'?'Названо другое место.':a.kind==='person'?'Речь о человеке, а не о месте.':'Изменился смысл просьбы.';
  if(!a.article)return 'Смысл передан, выбор между двумя артиклями не проверен.';
  const how = independent(l,id) ? 'без подсказки в задании' : 'с опорой или после исправления';
  return (a.frame?'Фраза с артиклем':'Артикль в другой конструкции')+' · '+how+'.';
}
function summary(ctx,l) {
  const first=l.answers.diagnostic?.first;
  const date=ctx.today?.()??localDay();
  const due=l.dueDate && date>=l.dueDate;
  const label=l.delayed.completedAt?'Проверка пройдена':due?'Проверка уже открыта':'Новая проверка · '+dateLabel(l.dueDate);
  const report =
    [['Слово на слух',listeningSummary(l,'place')],['Разница реплик',listeningSummary(l,'detail')],
      ['Просьба о булочной',proof(l,'practice')],['Диалог',proof(l,'talk')],
      ['Встреча с автором',proof(l,'transferA')],['В дорогу',proof(l,'transferB')]];
  const conclusion = ['transferA','transferB'].every(k=>independent(l,k)&&l.answers[k]?.last?.article)
    ? 'Обе новые ситуации получились без открытой подсказки. Теперь проверь, сохранится ли различие после перерыва.'
    : 'Сравни два ответа: понял ли собеседник, о каком месте речь? Вариант, которого проверка не знает, ошибкой не считается.';
  const initial = !first?.text ? '<p>Ты начал без ответа. Сравнить этот результат с исходным пока нельзя.</p>'
    : ownReply(ctx,first,'До объяснения')+feedback(first)+
      `<p>${first.goal?'Смысл получился ещё до занятия. Это не доказывает, что ему научил урок.':'Сверь первую формулировку с просьбой у стойки.'}</p>`;
  return pageHead(l,false,'Что получилось?',conclusion)
    +`<dl class="lesson-evidence">${report.map(([k,v])=>`<dt><strong>${k}</strong></dt><dd>${v}</dd>`).join('')}</dl>
      <p class="meta">Это проверка понимания и письменных реплик. Произношение и уровень языка мы не измеряли.</p>`
    +strip(l,'diagnosticReport','Сравнить с первой попыткой',initial+model(ctx,'diagnostic'))
    +section(`<h2>${label}</h2><p>${l.delayed.completedAt?'Можно посмотреть разбор или перейти к практике.':'Сначала открой задание без повторения. В нём одна новая просьба и одно аудио.'}</p>`+
      nav(due||l.delayed.completedAt?dest('delayed',l.delayed.completedAt?'Посмотреть разбор':'Начать проверку','primary'):dest('home','На главную','primary'),
        dest('route','Маршрут')))
    +reviewOne(ctx,l,'transferA')+reviewOne(ctx,l,'transferB')
    +section(`<h2>Вне урока</h2><p>По дороге представь, что впервые попал в этот район. Попроси прохожего подсказать аптеку. Потом представь, что вы оба смотрите на одну отмеченную точку. Как изменится просьба? Произнеси обе вслух.</p>`+
      nav(dest('review','К повторению'),dest('grammar','К объяснению','quiet')));
}
function delayedView(ctx,l) {
  if(l.delayed.completedAt) {
    return pageHead(l,true,'После перерыва',l.delayed.aid?'Ты заходил в учебные материалы до конца проверки. Учти это при сравнении с первым днём.':'Можно сравнить результат с первым днём.')
      +`<p class="lesson-evidence"><strong>Своя просьба.</strong> ${proof(l,'tomorrow')}</p>
        <p class="lesson-evidence"><strong>Ответ собеседнику.</strong> ${listeningSummary(l,'delayedEar')}</p>`
      +reviewOne(ctx,l,'tomorrow')
      +section(`<h2>За стойкой</h2>${earFeedback(ctx,l,'delayedEar')}${ctx.audio('dayAfter')}${nav(ai('delayedEar','review'))}`)
      +nav(dest('review','К повторению','primary'),dest('lesson','Итог урока'));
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
      if(!next.matches('button,textarea'))next.tabIndex=-1;
      next.focus({preventScroll:true});
      if(focus==='h1')window.scrollTo(0,0);
      else next.scrollIntoView({block:'nearest'});
    }
  }

  if(area && fieldId && !area.readOnly) {
    let previous=area.value;
    area.addEventListener('input',()=>{
      const value=area.value.slice(0,400), baseline=previous;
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
        warn('Напиши реплику или выбери пропуск под полем.');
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
            if(fieldId==='practice'||fieldId==='talk')focus='.lesson-note, .feedback';
            break;
          case 'heard':
            writeListening(current,id,value);
            if(id!=='delayedEar')focus='.feedback';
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
            focus='.feedback';break;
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
