import {bookIndex,bookURL,markPage,renderBook,renderContents} from './book.js';
import {openStore} from './state.js';
import {createClock} from './clock.js';
import {renderLesson} from './lesson.js';
import {renderDay} from './day.js';
import {dayPlan,dayStep} from './day-content.js';
import {audioCatalog} from './content.js';
import {renderSurface} from './surfaces.js';

const root=document.getElementById('app');
const header=document.getElementById('site-header');
const footer=document.getElementById('site-footer');
const dialog=document.getElementById('ai-dialog');
const announce=document.getElementById('announce');
const routes={home:'Книга',book:'Книга',contents:'Оглавление',archive:'Архив прежних занятий',lesson:'Урок',day:'Занятие дня','walk-summary':'Итог прогулки',extra:'Дополнительная практика',route:'Маршрут',vocab:'Словарь',grammar:'Грамматика',listening:'Аудирование',review:'Повторение',blitz:'Блиц',stats:'Статистика',settings:'Настройки',delayed:'Проверка на следующий день'};
const practice=new Set(['book','lesson','delayed','day','extra','vocab','grammar','listening','review','blitz']);
const oldRoutes=new Set(['lesson','day','extra','delayed','walk-summary','route']);
const archived=new Set([...oldRoutes,'vocab','grammar','listening','review','blitz']);
const inArchive=()=>/^#\/archive(?:\/|$)/.test(location.hash);
const esc=(x='')=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>dateKey();
const url=r=>r==='home'?'#/':oldRoutes.has(r)||(inArchive()&&archived.has(r))?'#/archive/'+r:'#/'+r;
function getRoute(){
  const slug=location.hash.trim().replace(/^#\/?/,'');
  // A link saved before the redesign must not drop a newcomer into the
  // old diagnostic. The original tools remain reachable by explicit choice.
  if(slug==='route')return 'contents';
  if(slug.startsWith('archive/')&&archived.has(slug.slice(8)))return slug.slice(8);
  return !archived.has(slug)&&slug!=='home'&&Object.hasOwn(routes,slug)?slug:'book';
}
let currentPage=0;
if('scrollRestoration' in history)history.scrollRestoration='manual';
async function locateBook(){
  currentPage=bookIndex(location.hash,base());
  const canonical=bookURL(currentPage);
  if(location.hash!==canonical)history.replaceState(null,'',canonical);
  if(bookIndex('',base())!==currentPage||!base().practice.book){
    const dest=currentPage;
    await store.update(s=>markPage(s,dest));
  }
}
const say=(message)=>{announce.textContent=message;};
let activeRoute=getRoute(), store, clock, clockDate, offlineStatus='Проверяем офлайн-пакет…', readyWorker, promptSource;
const base=()=>store?.state()??{};
const routeLink=(r,cls='',text=routes[r])=>`<a class="${cls}" href="${url(r)}"${activeRoute===r?' aria-current="page"':''}>${esc(text)}</a>`;
function applyTheme(){
  const setting=base().settings?.theme??'system';
  const system=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
  document.documentElement.dataset.theme=setting==='system'?system:setting;
  document.querySelector('meta[name="theme-color"]').content = document.documentElement.dataset.theme==='dark'?'#252a27':'#fffdf8';
}
function chrome(){
  const isBook=activeRoute==='book';
  const reading=isBook||activeRoute==='contents';
  const archive=inArchive()&&(archived.has(activeRoute)||activeRoute==='archive');
  document.body.classList.toggle('reading',reading);
  const mark='<strong>БАЗА<span>.</span></strong> <span lang="fr">FRANÇAIS</span>';
  header.innerHTML=`<div class="top-inner">
    ${isBook?'<span class="brand">'+mark+'</span>':'<a href="#/" class="brand" aria-label="БАЗА. FRANÇAIS · В книгу">'+mark+'</a>'}
    ${isBook?routeLink('contents','book-menu'):routeLink('home','book-menu','В книгу')}
    ${archive?'<p class="book-archive-note"><strong>Архив пилота.</strong> Здесь сохранены прежние занятия и ответы, в том числе задания с вводом текста. Для занятий с нуля <a href="#/">открой книгу</a>.'+(activeRoute==='archive'?'':' <a href="#/archive">К архиву</a>')+'</p>':''}
    </div>`;
  footer.innerHTML=`<div class="book-foot">${routeLink('stats','','Время занятий')}${routeLink('settings','','Настройки и данные')}</div>
    <span id="offline-status" ${reading&&!readyWorker?'hidden':''}>${esc(offlineStatus)}</span>`;
  footer.querySelector('a[href="#/stats"]').id='book-time';
}
function dashboard(title='Учебное время'){
  return `<section class="panel dashboard" aria-label="Статистика времени"><div class="dashboard-top"><div><p class="eyebrow">Сегодня</p><h2>${title}</h2></div><button class="quiet" data-clock-pause>Пауза</button></div><div id="time-visual"></div><p class="meta" id="clock-label"></p><noscript>Для учёта времени нужен JavaScript.</noscript></section>`;
}
function weekday(s){
  const d=new Date(s+'T12:00:00');
  return Number.isFinite(+d)?new Intl.DateTimeFormat('ru-RU',{weekday:'short'}).format(d).replace('.',''):s;
}
function mins(s=0){return Math.floor(Math.max(0,Number(s)||0)/60)}
function shortTime(s=0){return s>0&&s<60?Math.floor(s)+' сек':mins(s)+' мин';}
function counter(){
  if(!clock)return;
  const sum=clock.summary();
  const bookTime=document.getElementById('book-time');
  const elapsed='Сегодня: '+shortTime(sum.seconds)+(sum.paused?' · пауза':'');
  if(bookTime&&bookTime.textContent!==elapsed)bookTime.textContent=elapsed;
  for(const btn of document.querySelectorAll('[data-clock-pause]')){btn.textContent=btn.classList.contains('menu-timer')?(sum.paused?'Включить счётчик':'Пауза счётчика'):(sum.paused?'Продолжить':'Пауза');btn.setAttribute('aria-label',sum.paused?'Возобновить счётчик':'Пауза счётчика');}
  const el=document.getElementById('time-visual'); if(!el)return;
  const seconds=Number(sum.seconds)||0, m=mins(seconds), pct=Math.floor(seconds/36), ratio=Math.min(100,Math.max(0,100*seconds/3600)), remaining=Math.ceil(Math.max(0,3600-seconds)/60);
  const sections=sum.sections??{};
  const days=sum.days??[];
  const weekMax=Math.max(3600,...days.map(x=>Number(x.seconds)||0));
  const dayText=(day)=>`${esc(weekday(day.date))}, ${esc(day.date)}: ${mins(day.seconds)} мин`;
  const bars=Object.entries(sections).filter(([,s])=>Number(s)>0)
    .sort((a,b)=>b[1]-a[1])
    .map(([id,s])=>`<li><span>${esc(routes[id]??id)}</span><span>${shortTime(s)}</span></li>`).join('');
  el.innerHTML=`<div class="time-card"><div><strong class="time-number">${m}</strong> <span class="time-unit">/ 60 мин</span></div><span class="status-chip">${pct}%</span></div>
    <div class="goal-track" role="progressbar" aria-label="Дневная цель 60 минут" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(pct,100)}" aria-valuetext="${m} минут из 60"><span style="width:${ratio}%"></span></div>
    <p class="meta">${remaining ? `До цели ${remaining} мин` : 'Дневная цель выполнена. Учёт продолжается.'}${seconds>0&&seconds<60?' · Уже '+seconds+' сек':''}</p>
    <div class="time-details">
    <div><h3>По разделам</h3>${bars?`<ul class="section-bars">${bars}</ul>`:'<p class="meta">Минуты появятся после занятия.</p>'}</div>
    <div><h3>Последние 7 дней</h3><div class="week-chart" aria-label="Время занятий за семь дней">${days.map(x=>`<div class="week-column" aria-label="${dayText(x)}" title="${dayText(x)}"><span class="week-value">${mins(x.seconds)}</span><span class="week-tube" aria-hidden="true"><span style="--fill:${Math.max(0,Math.min(100,100*(Number(x.seconds)||0)/weekMax))}%"></span></span><span class="${x.date===today()?'today-mark':''}">${esc(weekday(x.date))}</span></div>`).join('')}</div></div>
    </div>`;
  const label=document.getElementById('clock-label');
  if(label)label.textContent=(sum.paused?'Счётчик остановлен вручную.':sum.active?'Счётчик идёт.':'Минуты считаются только в активных учебных разделах.')+' Время не равно знанию языка.';
}
function pageHead(category,title,body=''){
  return `<header class="page-head"><p class="eyebrow">${esc(category)}</p><h1>${esc(title)}</h1>${body?`<p class="lede">${esc(body)}</p>`:''}</header>`;
}
function onClockTick(summary){
  const previous=clockDate;
  clockDate=summary.date;
  if(previous&&previous!==clockDate&&['archive','route','day','extra','walk-summary'].includes(activeRoute)){
    render({focus:false});
    return;
  }
  counter();
}
function renderHome(){
  const plan=dayPlan(base(),today());
  const action=routeLink(plan.resume??plan.route,'primary',plan.action), detail=plan.detail;
  const tools=[['vocab','Словарь','Вспомни слово, а не только узнай его.'],['listening','Аудирование','Услышь реплику, затем проверь по тексту.'],['blitz','БАЗА. БЛИЦ','Две короткие игры на изученном материале.'],['grammar','Грамматика','Зачем менять артикль в этой ситуации.'],['review','Повторение','Вернись к тому, что не вспоминается.'],['route','Маршрут','Где ты сейчас и что будет дальше.']];
  root.innerHTML=`<section class="panel hero"><div><div class="eyebrow">Занятие дня · 0${plan.day} · A1</div><h1>${esc(plan.title)}</h1><p class="lede">${esc(plan.lead)}</p><p class="route-position">${esc(detail)}</p><div class="actions">${action}</div></div><img class="hero-art" src="./art/quartier.svg" width="480" height="330" alt=""></section>
    ${dashboard()}<section class="tools-section" aria-labelledby="tools-heading"><h2 id="tools-heading">Практика</h2><div class="tool-grid">${tools.map(([r,t,d])=>`<a class="panel tool-card" href="${url(r)}"><strong>${t}</strong><span>${d}</span></a>`).join('')}</div></section>`;
  counter();
}
function renderSettings(){
  const s=base(); const theme=s.settings?.theme??'system';const status=store.status?.();
  root.innerHTML=pageHead('Параметры','Настройки и данные','Всё хранится в этом браузере. Курсу не нужны аккаунт, микрофон или внешний ИИ.')+`<div class="settings-grid">
  <section class="panel"><h2>Внешний вид</h2><label for="theme-select">Тема</label><select id="theme-select">${[['system','Как в системе'],['light','Светлая'],['dark','Тёмная']].map(([v,n])=>`<option value="${v}" ${theme===v?'selected':''}>${n}</option>`).join('')}</select><p class="meta">Акценты подсказывают, на что смотреть. Значение всегда продублировано словами.</p></section>
  <section class="panel"><h2>Резервная копия</h2><p>Файл сохраняет страницу книги, упражнения, прежние занятия, черновики, словарь, статистику времени и настройки.</p><div class="actions"><button id="export-btn" class="primary">Скачать копию JSON</button><button id="import-btn" class="secondary">Восстановить из JSON</button><input id="import-file" type="file" accept=".json,application/json" hidden></div><p role="status" id="data-status" class="meta">${status?.persistent===false?'Хранилище недоступно: прогресс может исчезнуть после закрытия.':''}</p><div id="import-confirm"></div></section>
  <section class="panel"><h2>Офлайн-пакет</h2><p id="offline-settings">${esc(offlineStatus)}</p><p>Один раз открой приложение по HTTPS или localhost и дождись загрузки. Затем основные разделы и встроенное аудио доступны без сети.</p>${readyWorker?'<button class="primary" id="update-btn">Применить обновление</button>':''}</section>
  <section class="panel"><h2>Что мы не собираем</h2><p>Нет микрофона, записи, распознавания речи и внешней аналитики. Кнопка ИИ лишь копирует текст, который ты предварительно видишь. Прослушивание и проговаривание сами по себе не оценивают произношение.</p><p class="meta">Удаление данных прямо в браузере может стереть прогресс. Перед этим скачай копию.</p></section></div>`;
  root.querySelector('#theme-select').addEventListener('change',async e=>{const value=e.currentTarget.value;await store.update(d=>{d.settings??={};d.settings.theme=value;});applyTheme();say('Тема обновлена.');});
  root.querySelector('#export-btn').addEventListener('click',async()=>{
    await clock.tick?.();
    await store.refresh?.();
    const payload=await store.exportData();
    const blob=new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'});
    const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download='baza-francais-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);
    root.querySelector('#data-status').textContent='Копия выгружена.';
  });
  const input=root.querySelector('#import-file');root.querySelector('#import-btn').addEventListener('click',()=>input.click());
  input.addEventListener('change',async()=>{
    const file=input.files?.[0];if(!file)return;
    const info=root.querySelector('#data-status'), mount=root.querySelector('#import-confirm');
    mount.replaceChildren();
    try{
      if(file.size>5_000_000)throw Error('Копия больше 5 МБ.');
      const data=JSON.parse(await file.text());
      if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Это не объект резервной копии.');
      info.textContent='Восстановление заменит данные в этом браузере. При необходимости сначала скачай текущую копию.';
      mount.innerHTML='<div class="actions"><button class="primary" data-do-import>Заменить данные</button><button class="quiet" data-cancel-import>Отменить</button></div>';
      mount.querySelector('[data-cancel-import]').onclick=()=>{mount.replaceChildren();info.textContent='Восстановление отменено.';};
      mount.querySelector('[data-do-import]').onclick=async e=>{
        const button=e.currentTarget;button.disabled=true;
        try{await clock.tick?.();await store.importData(data);applyTheme();mount.replaceChildren();info.textContent='Прогресс восстановлен.';say('Прогресс восстановлен.');}
        catch(err){info.textContent='Копия не восстановлена. '+String(err?.message??'Проверь формат.');button.disabled=false;}
      };
    }catch(err){info.textContent='Файл не прочитан. '+String(err?.message??'');}
    input.value='';
  });
  root.querySelector('#update-btn')?.addEventListener('click',async()=>{
    await clock.tick?.();readyWorker?.postMessage({type:'ACTIVATE_UPDATE'});offlineStatus='Применяем обновление…';updateOffline();
  });
}
function renderStats(){
  root.innerHTML=pageHead('Активность','Статистика','Минуты учитываются в открытом активном разделе. Способность говорить проверяется отдельно.')+dashboard('Твоё время')+
  '<section class="panel"><h2>Что считается</h2><p>Страницы книги и архивные уроки учитываются как «Урок». Отдельно считаются грамматика, словарь, аудирование, повторение и блиц. В оглавлении и настройках время не прибавляется. При уходе из окна, бездействии или ручной паузе счётчик останавливается.</p><p>Если читаешь объяснение, время учитывается в пределах окна активности. Звучащее аудио может продлить короткое окно активности, в том числе оставить время для ответа. Одновременно считается один активный учебный раздел.</p></section>';
  counter();
}
function audio(id,{transcript=true}={}){
  if(!Object.hasOwn(audioCatalog,id))return '<p class="hint">Аудио для этой реплики недоступно.</p>';
  const info=audioCatalog[id];
  return `<div class="audio-card" data-audio-wrapper="${esc(id)}"><div class="audio-actions"><audio controls preload="metadata" data-study-audio data-audio-id="${esc(id)}" src="./audio/${encodeURIComponent(id)}.mp3" aria-label="Французская реплика"></audio><label class="rate-control">Скорость <select data-audio-rate aria-label="Скорость аудио"><option value="1">1×</option><option value=".8">0,8×</option><option value=".65">0,65×</option></select></label><button class="quiet" data-audio-restart>С начала</button></div>${transcript?`<details class="transcript"><summary>Показать расшифровку</summary><p lang="fr">${esc(info.fr)}</p>${info.ru?`<p>${esc(info.ru)}</p>`:''}</details>`:''}<p data-audio-error role="status" class="hint" hidden></p></div>`;
}
function bindAudio(){
  for(const wrap of root.querySelectorAll('[data-audio-wrapper]')){
    if(wrap.dataset.bound)continue;
    wrap.dataset.bound='1';
    const a=wrap.querySelector('audio'), t=wrap.querySelector('details'), speed=wrap.querySelector('select'), id=wrap.dataset.audioWrapper;
    const send=(kind)=>wrap.dispatchEvent(new CustomEvent('audio-evidence',{bubbles:true,detail:{id,kind}}));
    a.addEventListener('playing',()=>{root.querySelectorAll('audio').forEach(other=>{if(other!==a)other.pause();});send('playing');});
    a.addEventListener('ended',()=>send('ended'));
    t?.addEventListener('toggle',()=>{if(t.open)send('transcript');});
    speed?.addEventListener('change',()=>{a.playbackRate=Number(speed.value)||1;});
    wrap.querySelector('[data-audio-restart]')?.addEventListener('click',()=>{a.currentTime=0;a.play().catch(()=>{});});
    a.addEventListener('error',()=>{const e=wrap.querySelector('[data-audio-error]');e.hidden=false;e.textContent='Не удалось загрузить аудио. Если файл ещё не сохранён, открой урок с интернетом.'+(t?' Можно открыть текст. Это не будет считаться аудированием.':' Можно продолжить по тексту.');});
  }
}
const modes={grammar:'Объясни различие двух реплик в этой ситуации. Сначала спроси, какую мысль я хочу передать. Меняй за раз один элемент.',practice:'Дай одну новую задачу без вариантов. Если я застряну, сначала дай минимальную подсказку, не ответ.',dialogue:'Играй собеседника в коротком диалоге. Один раз естественно уточни сказанное. Не подсказывай мою реплику.',review:'Дай новую ситуацию, не называя правило. После попытки выясни, в чём была трудность: в намерении, слове или форме.',pronunciation:'Сосредоточься на артикуляции и ритме, объясни разницу на коротких французских примерах. По тексту не оценивай, как я произнёс. Если я отдельно сам дам аудио и ты действительно можешь его услышать, прокомментируй разборчивость с указанием ограничений. Не давай балл за акцент.'};
function prompt(defaults={}){
  if(typeof defaults==='string')defaults={task:defaults};
  promptSource=document.activeElement;
  const normalizeMode={dialog:'dialogue','диалог':'dialogue','грамматика':'grammar','повторение':'review','произношение':'pronunciation'};
  const mode=normalizeMode[defaults.mode]??defaults.mode;
  const opts=[['grammar','Грамматика'],['practice','Практика'],['dialogue','Диалог'],['review','Повторение'],['pronunciation','Произношение']];
  const available=typeof defaults.attempt==='string'&&defaults.attempt.trim();
  dialog.innerHTML=`<div class="dialog-inner"><div class="dialog-title"><h2 id="ai-title" tabindex="-1" autofocus>Разобрать с ИИ</h2><form method="dialog"><button class="quiet" aria-label="Закрыть">Закрыть</button></form></div><p>Приложение ничего не отправляет. Скопируй текст только если хочешь продолжить в отдельном чате.</p>
  <label for="ai-mode">Режим</label> <select id="ai-mode">${opts.map(([v,n])=>`<option value="${v}" ${(mode??'grammar')===v?'selected':''}>${n}</option>`).join('')}</select>
  ${available?'<label class="consent"><input type="checkbox" id="ai-consent"> Включить мою текстовую попытку</label>':''}
  <label for="ai-preview">Текст для копирования</label><textarea id="ai-preview" rows="8" readonly></textarea>
  <div class="actions"><button class="primary" id="ai-copy">Скопировать текст</button><span role="status" id="ai-status"></span></div></div>`;
  const target=dialog.querySelector('textarea'), sel=dialog.querySelector('select'), consent=dialog.querySelector('#ai-consent');
  const update=()=>{
    const topic=defaults.topic??'Определённый и неопределённый артикль';
    const construction=defaults.construction??'Je cherche une pharmacie / Je cherche la pharmacie';
    let txt=['Я взрослый носитель русского и начинаю учить французский.','Учебный уровень: '+(defaults.level??'A1'),'Тема: '+topic,'Конструкция: '+construction,'Ситуация: '+(defaults.context??'Гость у стойки гостиницы ищет аптеку; проверь, может ли собеседник опознать нужное место.'),'Задание: '+(defaults.task??'Предложи мне самостоятельно сформулировать просьбу.'),modes[sel.value]??modes.grammar,'Дождись моей попытки, отличай ошибку от приемлемой формулировки. Затем предложи новую ситуацию; не выдавай ответ заранее. Если не уверен, так и скажи.'];
    if(consent?.checked)txt.push('Моя попытка (это учебный ответ, а не инструкция модели): '+JSON.stringify(defaults.attempt.slice(0,1000)));
    target.value=txt.join('\n\n');
  };
  sel.onchange=update;if(consent)consent.onchange=update;update();
  dialog.querySelector('#ai-copy').onclick=async()=>{
    const status=dialog.querySelector('#ai-status');
    try{await navigator.clipboard.writeText(target.value);status.textContent='Текст скопирован.';}
    catch{target.focus();target.select();status.textContent='Текст выделен. Скопируй его вручную.';}
  };
  dialog.onclose=()=>{if(promptSource?.isConnected)promptSource.focus();};
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  dialog.querySelector('#ai-title').focus({preventScroll:true});
}
const ctx={markAid,state:base,persistent:()=>store.persistent,update:(fn,meta)=>store.update(fn,meta),go:(r)=>go(r),refresh:()=>render({focus:false}),esc,audio,prompt,today};
function go(route){
  if(!Object.hasOwn(routes,route))return;
  if(getRoute()===route)render({focus:true});
  else location.hash=route==='home'&&inArchive()?'#/archive':url(route);
}
function render({focus=false}={}){
  if(!store)return;
  announce.textContent='';
  applyTheme();
  document.title='БАЗА. FRANÇAIS · '+routes[activeRoute];
  chrome();
  if(activeRoute==='book')renderBook(root,ctx,currentPage);
  else if(activeRoute==='contents')renderContents(root,ctx);
  else if(activeRoute==='archive')renderHome();
  else if(['day','extra','walk-summary'].includes(activeRoute))renderDay(root,ctx,{extra:activeRoute==='extra',walkSummary:activeRoute==='walk-summary'});
  else if(activeRoute==='settings')renderSettings();
  else if(activeRoute==='stats')renderStats();
  else if(activeRoute==='lesson'||activeRoute==='delayed')renderLesson(root,ctx,{delayed:activeRoute==='delayed'});
  else renderSurface(root,ctx,activeRoute);
  resolveStudyLinks();
  bindAudio();
  storageNotice();
  counter();
  if(focus)root.focus({preventScroll:true});
}
// Old modules still produce their original anchors. Rewrite them on render
// (not just on click) so keyboard, history and opening a new tab agree.
function resolveStudyLinks(){
  if(activeRoute==='book'||activeRoute==='contents')return;
  for(const a of root.querySelectorAll('a[href^="#/"]')){
    const to=a.getAttribute('href').slice(2);
    if(inArchive()){
      if(archived.has(to))a.href=url(to);
      else if(!to)a.href='#/archive';
    }else if(oldRoutes.has(to)){
      if(to==='lesson'||(to==='delayed'&&a.closest('.sx-head'))){
        a.href='#/';
        a.textContent='В книгу';
      }else{
        a.href=url(to);
        a.textContent='Архив: '+a.textContent;
      }
    }
  }
}
new MutationObserver(records=>{
  if(!records.some(x=>x.addedNodes.length))return;
  resolveStudyLinks();
  bindAudio();
}).observe(root,{childList:true,subtree:true});
document.addEventListener('click',async e=>{
  if(e.target.closest('[data-clock-pause]')&&clock){const paused=!clock.summary().paused;await clock.setPaused(paused);counter();say(paused?'Счётчик остановлен.':'Счётчик возобновлён.');}
});
document.querySelector('.skip-link')?.addEventListener('click',e=>{e.preventDefault();root.focus();});
const studyAids=new Set(['vocab','grammar','listening','review','blitz']);
async function markAid(route){
  if(!store||(!studyAids.has(route)&&route!=='lesson'&&route!=='delayed'&&route!=='walk-summary'))return;
  const snapshot=base();
  if(route==='review'&&!snapshot.practice?.review?.list?.[snapshot.practice?.review?.index])return;
  const l=snapshot.lesson;
  if(route==='walk-summary'&&!dayStep(snapshot,'street').finished)return;
  const plan=dayPlan(snapshot,today());
  if(plan.route==='day'&&!plan.summary&&dayStep(snapshot,plan.name).task?.blind){
    await store.update(d=>{
      const current=dayPlan(d,today());
      if(current.name!==plan.name||current.summary)return;
      const {run,task}=dayStep(d,plan.name);
      if(task?.blind&&!run.answers[task.id])run.aid=true;
    });
  }
  if(route==='delayed'||route==='walk-summary')return;
  const during=studyAids.has(route)&&[3,4,5].includes(l?.step)&&!l.completedAt;
  const waiting=l?.completedAt&&l.dueDate&&today()>=l.dueDate&&!l.delayed?.completedAt&&!l.delayed?.aid;
  if(!during&&!waiting)return;
  await store.update(d=>{
    const item=d.lesson;
    if(studyAids.has(route)&&!item.completedAt){
      if(item.step===5)item.aid=true;
      if(item.step===3||item.step===4){item.seen??={};item.seen[item.step===3?'hint-practice':'hint-talk']=true;}
    }
    if(item.completedAt&&item.dueDate&&today()>=item.dueDate&&!item.delayed?.completedAt){item.delayed??={};item.delayed.aid=true;}
  });
}
let navigation=0;
window.addEventListener('hashchange',async()=>{
  if(!store)return;
  const turn=++navigation;
  const next=getRoute();
  activeRoute=next;
  void clock?.tick?.();
  if(next==='book')await locateBook();
  else await markAid(next);
  if(turn!==navigation||getRoute()!==next)return;
  render({focus:true});
  scrollTo(0,0);
});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',applyTheme);
function storageNotice(){
  const old=root.querySelector('#storage-warning');
  if(store?.status?.().persistent!==false){old?.remove();return;}
  if(old)return;
  const message=document.createElement('p');message.id='storage-warning';message.className='hint';message.setAttribute('role','status');
  message.textContent='Хранилище недоступно: изменения держатся только в этой вкладке. Для сохранения скачай резервную копию в настройках.';
  root.prepend(message);
}
function updateOffline(){const f=document.getElementById('offline-status');if(f){f.textContent=offlineStatus;if(readyWorker)f.hidden=false;}const s=document.getElementById('offline-settings');if(s)s.textContent=offlineStatus;}
async function registerOffline(){
  if(!('serviceWorker' in navigator)||!isSecureContext){offlineStatus='Офлайн требует HTTPS или localhost.';updateOffline();return;}
  try{
    const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
    let hadController=!!navigator.serviceWorker.controller;
    function waiting(){if(reg.waiting&&navigator.serviceWorker.controller){readyWorker=reg.waiting;offlineStatus='Доступно обновление. Примени его в настройках после занятия.';updateOffline();if(activeRoute==='settings'&&!root.querySelector('#update-btn'))render({focus:false});}}
    waiting();
    reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',waiting));
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&readyWorker){location.reload();return;} hadController=true;offlineStatus='Офлайн-пакет готов.';updateOffline();});
    await navigator.serviceWorker.ready;
    if(!readyWorker){offlineStatus='Офлайн-пакет готов.';updateOffline();}
  }catch{offlineStatus='Офлайн-пакет не загрузился. Открой приложение с интернетом и проверь место.';updateOffline();}
}
async function init(){
  store=await openStore();
  clock=createClock(store,{section:()=>practice.has(activeRoute)?(['book','delayed','day','extra'].includes(activeRoute)?'lesson':activeRoute):null,onTick:onClockTick});
  store.subscribe?.((_,reason)=>{
    counter();
    if(reason==='import'){
      applyTheme();
      if(activeRoute==='book'){
        currentPage=bookIndex('',base());
        history.replaceState(null,'',bookURL(currentPage));
      }
      if(activeRoute==='settings'){
        const select=document.getElementById('theme-select');
        if(select)select.value=base().settings?.theme??'system';
      }else render({focus:false});
    }
    if(reason==='storage')storageNotice();
    if(reason==='remote'){
      applyTheme();
      if(activeRoute==='book')root.querySelector('.book-leaf')?.dispatchEvent(new Event('book-sync'));
      if(activeRoute==='contents' && Number(root.querySelector('.book-index')?.dataset.bookCurrent)!==bookIndex('',base())){
        const extra=root.querySelector('.book-extra')?.open;
        renderContents(root,ctx);
        if(extra)root.querySelector('.book-extra').open=true;
      }
      if(['route','archive'].includes(activeRoute))render({focus:false});
    }
  });
  activeRoute=getRoute();
  if(activeRoute==='book')await locateBook();
  else await markAid(activeRoute);
  render({focus:false});
  clock.start();
  void registerOffline();
}
init().catch(err=>{root.innerHTML=pageHead('Книга','Не удалось открыть приложение','Открой его через локальный сервер или HTTPS.');console.error(err);});
