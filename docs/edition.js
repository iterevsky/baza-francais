'use strict';
const bookKinds=['письмо','слух','выбор','чтение','построение','подсказка','порядок слов','знаки','артикль','орфография']
function loadEdition(v,out){
 out.listen210=v.listen210
 out.mixCycle=Number.isSafeInteger(v.mixCycle)&&v.mixCycle>=0?v.mixCycle%1000000:0
 out.lab22=cleanLabs22(v.lab22)
 out.warm22=Array.isArray(v.warm22)?Array.from(v.warm22.slice(0,15),x=>typeof x==='string'?x.slice(0,520):''):[]
 out.acDraft210={}
 for(let i=1;i<=121;i++)if(typeof v.acDraft210?.[i]==='string')out.acDraft210[i]=v.acDraft210[i].slice(0,2400)
 if([0,1,2].includes(v.palette))out.palette=v.palette
 out.log210=[]
 if(Array.isArray(v.log210))for(const e of v.log210.slice(-400)){
  if(!e||typeof e.g!=='string'||!Object.hasOwn(skills23,e.g)||!Number.isSafeInteger(e.at)||e.at<0||e.at>=1e13||!bookKinds.includes(e.kind))continue
  out.log210.push({at:e.at,g:e.g,kind:e.kind,ok:!!e.ok,aid:!!e.aid,review:!!e.review,later:!!e.later,probe:[1,2,3].includes(e.probe)?e.probe:0})
 }
 out.recent210=Array.isArray(v.recent210)?v.recent210.filter(x=>typeof x==='string'&&/^[\w-]{1,30}:\d{1,3}$/.test(x)).slice(-140):[]
 out.work210={}
 for(let i=1;i<=30;i++){
  let r=v.work210?.[i]
  if(typeof r?.text==='string')out.work210[i]={text:r.text.slice(0,1050),seen:!!r.seen,
  next:typeof r.next==='string'?r.next.slice(0,1050):'',day:typeof r.day==='string'&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(r.day)?r.day:'',
  later:!!r.later,oral:!!r.oral,help:!!r.help,criteria:Array.isArray(r.criteria)?Array.from(r.criteria.slice(0,6),Boolean):[]}
 }
 if(typeof loadTransfer2102==="function")loadTransfer2102(v,out)
}
function touchedBook(g){
 if(!g.ix.length)return !!state.schedule23[g.id]
 if(g.page===23)return !!(state.pair23||state.origin||state.text.free||state.schedule23[g.id])
 if(g.page===52)return !!state.schedule23[g.id]
 if(g.page<23)return state.done[g.page]!==undefined||state.first[g.page]!==undefined
 return g.ix.some(i=>typeof state.rounds[g.page]?.rows[i]?.first==='boolean')
}
function solvedBook(g){
 if(!g.ix.length)return !!state.schedule23[g.id]?.level
 if(g.page===23)return !!state.pair23
 if(g.page===52)return Object.keys(episodes23).every(k=>state.script23[k]?.done)
 if(g.page<23)return state.done[g.page]===keys[g.page]
 return g.ix.length>0&&g.ix.every(i=>state.rounds[g.page]?.rows[i]?.ok)
}
function classifyBook(ok,z,aid){
 const t=z?.item,x=z?.e?.text
 if(!ok&&aid&&!x)return 'подсказка'
 if(!ok&&t&&!t.opts&&x){
  const a=normII(t.ans).toLowerCase(),s=normII(x).toLowerCase()
  if(a.replace(/[ .!?,]/g,'')===s.replace(/[ .!?,]/g,''))return 'знаки'
  if(a.normalize('NFD').replace(/\p{M}/gu,'')===s.normalize('NFD').replace(/\p{M}/gu,''))return 'орфография'
  const f=y=>y.split(' ').sort().join(' ')
  if(f(a)===f(s))return 'порядок слов'
  const b=y=>y.replace(/\b(le|la|un|une|les|des|du)\b/g,'').replace(/\s+/g,' ').trim()
  if(b(a)===b(s))return 'артикль'
 }
 return !t?'построение':t.audio?'слух':t.read?'чтение':t.opts?'выбор':'письмо'
}
function journalBook(g,ok,aid,review,z){
 const arr=state.log210??=[],prev=state.schedule23[g.id]
 const later=!!(review&&prev&&prev.level>0&&prev.due<=dueDay())
 const kind=z?classifyBook(ok,z,aid):!ok&&aid?'подсказка':[12,21].includes(g.page)?'слух':[4,7,8,10,11,13,16,17].includes(g.page)?'выбор':'письмо'
 arr.push({at:Date.now(),g:g.id,ok:!!ok,aid:!!(aid||z?.e?.aid),review,later,kind,probe:z?.e?.probe||0})
 if(arr.length>400)arr.shift()
}
function bookTools(){
 return '<div class="book-tools">'+[['guide','Справочник'],['blitz','БЛИЦ'],['work','Мастерская речи'],['stats','Прогресс']].filter(([k])=>k!==screen).map(([k,x])=>'<button onclick="go(\''+k+'\')">'+x+'</button>').join('')+'</div>'
}
function progressBook(){
 const n=unfinished23(),d=dueList().length
 return '<div class="book-summary"><div>Страниц с незавершёнными заданиями · <b>'+n.length+'</b></div><div>Умений к повторению сегодня · <b>'+d+'</b></div>'+(n.length?'<button class="link" onclick="go('+n[0]+')">К первому · стр. '+n[0]+' →</button>':'')+'</div>'
}
function statsBook(){
 const log=state.log210||[],todo=unfinished23(),all=Object.values(skills23)
 const passed=all.filter(solvedBook),worked=all.filter(touchedBook)
 const inside=new Set(log.filter(x=>x.ok&&!x.aid&&x.later).map(x=>x.g))
 const list=log.slice().reverse().map(e=>{
  const g=skills23[e.g]
  return '<button class="journal" data-hist="'+unit(g.page)+'" onclick="go('+g.page+')"><small>'+new Date(e.at).toLocaleString('ru-RU',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})+' · '+(e.later?'в срок':e.review?'повторение':'урок')+' · с. '+g.page+'</small>'+esc(skillLabel23(g))+'<small>'+(e.probe?probeLabel(e.probe)+' · выбор '+(e.ok?(e.aid?'верен после сверки':'верен'):'пока неверен'):e.kind+' · '+(e.ok?(e.aid?'с помощью или исправлением':'самостоятельно'):(e.kind==='подсказка'?'помощь':'проверьте ещё раз')))+'</small></button>'
 }).join('')
 return progressTools()+'<p>Место в книге · '+(state.step?'стр. '+state.step+' из '+last24:'обложка')+'. Шкала над заголовком показывает шаг в уроке. Просмотр страницы не засчитывается как ответ.</p>'+progressBook()+
 '<section class="paper skill-summary"><h2>Умения в тренировках</h2>'+
 '<dl><div><dt>Умений опробовано</dt><dd>'+worked.length+'</dd></div>'+
 '<div><dt>Все основные примеры выполнены</dt><dd>'+passed.length+'</dd></div>'+
 '<div><dt>Повторено в назначенный день</dt><dd>'+inside.size+'</dd></div></dl>'+
 '<small>В каждой строке считаем разные умения. Во второй учитываем исправления. В третьей — верные ответы без помощи в назначенный день или позднее.</small>'+
 '<small>Сюда входят задания уроков и повторения. Разговор, свободное письмо и упражнения для самопроверки оценивайте отдельно.</small></section>'+
 (todo.length?'<details><summary>К чему вернуться</summary>'+todo.map(entry).join('')+'</details>':'')+
 labProgress22()+workProgressBook()+(typeof transferProgress2102==='function'?transferProgress2102():'')+'<h2>История ответов</h2><p>До 400 последних действий по основным заданиям и повторениям с этой версии. Старые результаты остаются в уроках. Тип ошибки подсказывает, что перепроверить.</p>'+
 (list?'<label class="book-field">Показать урок<select onchange="root.querySelectorAll(\'[data-hist]\').forEach(b=>b.hidden=!!this.value&&b.dataset.hist!==this.value)"><option value="">Все уроки</option>'+[...new Set(log.map(e=>unit(skills23[e.g].page)))].sort((a,b)=>a-b).map(i=>'<option value="'+i+'">'+i+' · '+units[i]+'</option>').join('')+'</select></label>'+list:'<p>Здесь появится первая попытка.</p>')
}
// Сохраняем саму страницу со всеми раскрытыми элементами и черновиками.
let bookPage=null,bookBack=null
const bookStamp='book'+Date.now()
function saveHistoryBook(){
 try{history.replaceState({tag:bookStamp,route:screen,index:bookRoute.snapshot(),y:scrollY,open:[...root.querySelectorAll('details')].map((d,i)=>d.open?i:-1).filter(i=>i>=0)},'')}catch{}
}
function navigateBook(k,back,preview){
 if(typeof k==='number'&&(!Number.isInteger(k)||k<1||k>last24))return true
 if(sprint)endBlitz(false)
 const from=screen, wasPreview=bookRoute.preview
 if(!back)saveHistoryBook()
 bookRoute.change(k,back,preview)
 if(!back){
  if(k!==screen)try{
   const hash=/^pre[1-8]$/.test(k)?'#intro-'+k.slice(3):''
   history.pushState({tag:bookStamp,route:k,index:bookRoute.snapshot(),y:0},'',location.pathname+location.search+hash)
  }catch{}
 }
 if(typeof from==='number'&&typeof k==='string'&&k!=='home'&&!(wasPreview&&k==='toc')&&!(wasPreview==='practice'&&k==='practice')){
  halt()
  bookPage={n:from,preview:wasPreview,y:scrollY,nodes:[...root.childNodes],focus:document.activeElement,letter,segment}
 }
 if(k==='home'||(typeof k==='number'&&!bookRoute.preview&&bookPage?.n!==k))bookPage=null
 if(k==='work'&&typeof from==='number')workIndex=chapters.findIndex(c=>c.end>=from)
 return false
}
function restoreBook(k,back){
 // Та же страница в поиске, на закладке и в свободной практике имеет разные пути возврата.
 if(bookPage?.n===k&&(bookPage.preview||false)!==(bookRoute.preview||false))bookPage=null
 if(bookPage?.n===k){
  const a=bookPage;bookPage=null;letter=a.letter;segment=a.segment
  root.replaceChildren(...a.nodes)
  if(a.focus&&a.focus!==document.body)a.focus.focus({preventScroll:true})
  scrollTo(0,a.y);return
 }
 if(back&&bookBack){
  const snap=bookBack
  root.querySelectorAll('details').forEach((d,i)=>{if(snap.open?.includes(i))d.open=true})
  scrollTo(0,snap.y||0)
 }
}
function backBook(){go(ret||'home')}
function dictionaryBook(){
 const html=dictII()
 if(!html.includes('tileII'))return html
 return '<div class="book-search"><label class="book-field">Слово или перевод<input type="search" id="findWord" oninput="filterBook()" placeholder="Например, ami" autocomplete="off"></label><label class="book-field">Урок<select id="findUnit" onchange="filterBook()"><option value="">Все</option>'+[...new Set([...html.matchAll(/data-unit="(\d+)"/g)].map(x=>+x[1]))].sort((a,b)=>a-b).map(i=>'<option>'+i+'</option>').join('')+'</select></label></div><small id="findResult" role="status"></small>'+html
}
function filterBook(){
 const cleanWord=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,'').trim()
 const q=cleanWord($('findWord').value),u=$('findUnit').value
 let total=0
 root.querySelectorAll('.tileII').forEach(e=>{
  e.hidden=!cleanWord(e.querySelector('.fr').textContent+' '+e.querySelector('p').textContent).includes(q)||!!u&&e.dataset.unit!==u
  if(!e.hidden)total++
 })
 $('findResult').textContent=total?'Найдено · '+total:'Ничего не найдено. Измените слово или номер урока.'
}
function aidPageBook(n){
 if(typeof n!=='number')return
 if(itemsII[n]){
  const r=state.rounds[n];if(!r)return
  const i=r.order[r.at],e=r.rows[i]
  if(e.ok||e.aid)return
  e.aid=true;record23({r,n,i,e,item:itemsII[n][i]},false,true)
 }else if(tasks.includes(n)&&state.done[n]!==keys[n]&&!state.aid[n]){
  state.aid[n]=true;rememberII(n,false,true)
 }
 save()
}
function readingHelpBook(){if(screen===29)aidPageBook(29)}
function choiceTextBook(n){return root.querySelectorAll('.choice')[n]?.textContent.replace(/^\d+/,'').trim()||'вариант '+(n+1)}
function taskBook(n,id){
 if(itemsII[n]&&((screen===n)||(replay?.n===n&&screen==='review'))){
  const t=queryII().item
  return (t.audio?'Работа на слух. Аудио недоступно в чате. ':'')+String(t.q).replace(/<[^>]*>/g,'')
 }
 if(n===52)return episodes23[id]?.[1]||'Составьте короткое сообщение по ситуации.'
 if(n===23)return state.origin?'Поменяйте имя и сохраните действие. Исходная фраза — '+state.origin[0]:'Напишите одну фразу о Миле или Лиле и её действии.'
 if(n===21||n===12)return 'Слуховое задание. У вас нет записи. Помогите проверить форму ответа, не угадывая запись.'
 if(writes[n])return 'Переведите на французский. '+writes[n][0]
 return root.querySelector('.choice')?.closest('.paper')?.querySelector('h2')?.textContent||title[n]
}
function mistake23(n,value,id){
 if(!Number.isInteger(n))return
 state.errors23[unit(n)]={n,value:String(value).slice(0,190),task:taskBook(n,id).slice(0,550),aid:!!(itemsII[n]?queryII()?.e?.aid:state.aid[n])}
}
function promptBox(n){
 return '<details class="book-ai" ontoggle="if(this.open)makePromptBook('+n+')"><summary>Разобрать с ИИ · урок '+unit(n)+'</summary><p>Урок можно пройти без ИИ. Для разбора измените вопрос, скопируйте и вставьте в выбранный чат. Ничего не отправляется автоматически. Копирование при незавершённой проверке отметит помощь.</p>'+bookCoach.controls(n)+'<textarea id="prompt" rows="7" aria-label="Вопрос для разбора"></textarea><div class="actions"><button class="soft" onclick="aidPageBook('+n+');copyText()">Скопировать вопрос</button><span id="addBook"></span></div></details>'
}
function makePromptBook(n){
 const el=$('prompt')
 if(!el||screen!==n||el.value)return
 const u=unit(n),err=state.errors23[u],q=itemsII[n]?queryII():null
 const blind=!!root.querySelector('.ear210 [data-listen-action="play"]')||!!((q?.item.audio&&!q.e.ok)||((n===12||n===21)&&state.done[n]!==true))
 const lex=words.concat(lexII).filter(w=>w[0]<n&&state.seenPages[w[0]]&&visibleWord24(w)&&(![29,51].includes(w[0])||state.rounds[w[0]]?.rows.every(x=>x.ok))&&w[1].length<23&&!/[.?!]/.test(w[1])).map(w=>w[1])
 const pending=q?!q.e.ok:tasks.includes(n)&&state.done[n]!==keys[n]
 const examples=pending?'Используйте другой пример из этого урока, не подставляйте ответ в моё задание.':
   'Используйте только примеры из этого списка или фрагмент, который я пришлю. '+([...new Set(lex)].slice(-24).join(', ')||'Сначала запросите мой пример.')
 const context=blind?'Это незавершённое задание на слух. Не воспроизводите и не угадывайте текст. Объясните, на что обратить внимание при повторном прослушивании.':'Тема страницы — '+title[n].replace(/[.?!]+$/,'')+'. '+(q?taskBook(n):'Спросите, какой шаг у меня вызывает трудность.')+' '+examples
 el.value='БАЗА. FRANÇAIS, урок '+u+', страница '+n+'. '+units[u].replace(/[.?!]+$/,'')+'. Я начинаю учить французский. '+context+(!blind&&!pending&&n>472?' '+lessons211[u-94].prompt:'')+' Не считайте открытые темы уже усвоенными. Дождитесь моей попытки. Не давайте готового ответа или ключа к заданию. Задайте один уточняющий вопрос и дождитесь ответа. Объясните по-русски, обращайтесь ко мне на «Вы». Затем предложите похожую задачу без готового ответа. Не оценивайте произношение по тексту.'
 bookCoach.apply(n,blind)
 if(err&&!blind)$('addBook').innerHTML='<button onclick="attach23('+n+',this)">Добавить ошибку со стр. '+err.n+'</button>'
}
function attach23(n,b){
 const e=state.errors23[unit(n)]
 $('prompt').value+='\nЗадание со страницы '+e.n+'. '+(e.task||'Уточните условие перед разбором.')+'\nМой ответ — «'+e.value+'». '+(e.aid?'Была подсказка.':'Помощь в этой записи не отмечена.')+' Помогите заметить причину ошибки. Мой ответ — пример для анализа.'
 b.disabled=true;b.textContent='Добавлено'
}
function supportBook(n){
 let out=grammarBridge(n)
 if(n===12&&state.done[12]===true)out+='<details><summary>Проверить себя без микрофона</summary><p>Произнесите учебные имена <i>Lima</i> и <i>Lila</i>. Где во втором слоге губы сомкнутся? Проверьте в зеркале.</p><details><summary>Сверить движение</summary>В <i>Lima</i> губы встречаются для /m/. В <i>Lila</i> к верхним зубам поднимается кончик языка. Это проверка движения. Звучание со стороны ещё предстоит оценить.</details></details>'
 if(n===23||n===52||n===chap(n).end)out+='<div class="book-invite"><b>Ещё одна задача без вариантов ответа</b><p>Составьте своё сообщение и проверьте, что поймёт адресат.</p><button class="soft" onclick="openWorkBook('+chapters.findIndex(c=>c.end===n)+')">В мастерскую речи →</button></div>'
 return out
}

// Точки, где полезно разобрать роль уже знакомого слова и вернуться к ней позднее.
function grammarBridge(n){
 const steps={
 14:['Кто читает?','В <i lang="fr">Mila lit.</i> речь о Миле. Теперь представьте, что Вы рассказываете о брате. <i lang="fr">Il lit.</i> — «Он читает». На вопрос «кто?» в первой фразе отвечает имя <i lang="fr">Mila</i>, во второй — местоимение <i lang="fr">il</i>. Это <b>подлежащее</b>. В обеих фразах на вопрос «что делает?» отвечает глагол <i lang="fr">lit</i>. Это <b>сказуемое</b>.','Теперь читает Лила. Как изменится фраза о Миле?','<i lang="fr">Lila lit.</i> Мы заменили подлежащее. Действие осталось тем же, поэтому и здесь говорим <i lang="fr">lit</i>.'],
 61:['Кто ищет и что ищут','<i>Mila cherche le livre.</i> Мила ищет ту самую книгу. Кто ищет? Подлежащее — <i>Mila</i>. Что ищет Мила? Прямое дополнение — <i>le livre</i>. Название предмета вместе с артиклем стоит сразу после глагола, без предлога.','Замените имя Милы словом «она». Какие слова останутся вместе после глагола?','<i>Elle cherche le livre.</i> Изменилось только подлежащее. Артикль и название книги остались вместе — <i>le livre</i>.'],
 121:['Карта остаётся картой. Что изменилось?','<i>Mila cherche la carte.</i> Мила ищет карту. Здесь <i>la carte</i> — прямое дополнение. В <i>La carte est sur la table.</i> мы сообщаем, где карта. Та же группа стала подлежащим. Слово <i>carte</i> в обоих случаях существительное.','Замените подлежащее местоимением в каждой фразе. Кого или что обозначает elle?','<i>Elle cherche la carte.</i> Здесь она — Мила. <i>Elle est sur la table.</i> Здесь речь о карте. Не заменяйте дополнение в первой фразе словом elle.'],
 153:['Услышать отказ','В обычном разговоре можно услышать <i>Je parle pas.</i> вместо полного <i>Je ne parle pas.</i> Обе фразы передают отрицание. Слушайте до конца. Слово <i>pas</i> меняет смысл. При письме в этой книге сохраняйте обе части.','Друг прислал короткую реплику «Je parle pas.» Восстановите полную письменную фразу.','<i>Je ne parle pas.</i> Первая частица предшествует глаголу, вторая стоит после него.'],
 198:['У кого лежит вещь и кому она принадлежит','<i>Nous avons la carte.</i> Карта у нас. Её владелец пока неизвестен. <i>Notre carte</i> значит «наша карта». Перед одним предметом <i>notre</i> подходит для обоих родов. Перед несколькими ставим <i>nos</i>. Для «ваш» есть такая же пара <i>votre / vos</i>.','Вы держите две карты, обе принадлежат собеседникам. Скажите за группу «Ваши карты у нас».','<i>Nous avons vos cartes.</i> Форму avons выбрали по тому, у кого карты. Форму vos — по владельцу и числу карт. Сравните <i>Nous avons votre valise.</i> и <i>Nous avons notre valise.</i> В обоих случаях чемодан у нас. В первом он ваш, во втором наш.'],
 216:['Почему написано несколько букв, а слышится один звук','Сопоставьте <i>il parle</i> и <i>ils parlent</i>. Окончание <i>-ent</i> здесь само не слышно. По отдельной записи этих двух сочетаний число определить нельзя.','Какая часть фразы «Mila et Lila parlent.» выдаёт число при слушании?','Два имени соединены через et. На письме нужно сохранить -ent у глагола.'],
 313:['Два способа продолжить фразу','<i>Je vais au musée.</i> Я иду в музей. После vais вы называете место. <i>Je vais visiter le musée.</i> Я собираюсь посетить музей. Здесь после vais идёт ещё один глагол в начальной форме. Он называет запланированное действие.','Передайте оба сообщения от лица группы. Какое слово будет меняться вместе с лицом?','<i>Nous allons au musée. Nous allons visiter le musée.</i> Поменялась личная форма aller. У visiter нет второго согласования с nous.']
 }
 if(n===206)return verbLabBook()
 const row=steps[n];if(!row)return ''
 const [name,descr,task,model]=row
 return '<section class="book-invite"><h2>'+name+'</h2><p>'+descr+'</p><p><b>'+task+'</b></p><details><summary>Разобрать ответ</summary><p>'+model+'</p></details></section>'
}
const verbFormsBook=[['je','suis','ai'],['tu','es','as'],['il / elle','est','a'],['nous','sommes','avons'],['vous','êtes','avez'],['ils / elles','sont','ont']]
function verbLabBook(){
 return '<section class="paper"><h2>Восстановите две колонки по памяти</h2><p>Где человек находится или каков он? Возьмите <i>être</i>. Что у него есть? Возьмите <i>avoir</i>. Впишите только глаголы. В первой строке произнесите слитно <i>j’</i> и форму второго глагола.</p><form class="book-verbs" onsubmit="checkVerbsBook(this);return false"><b>Кто</b><b>être</b><b>avoir</b>'+verbFormsBook.map(([name],i)=>'<span>'+name+'</span>'+['être','avoir'].map((verb,j)=>'<label><input oninput="this.removeAttribute(\'aria-invalid\');this.nextSibling.textContent=\'\'" autocomplete="off" spellcheck="false" maxlength="10" aria-label="'+verb+' · '+name+'" lang="fr"><small></small></label>').join('')).join('')+'<button class="soft">Сверить формы</button><p role="status"></p></form><details><summary>Применить в одной ситуации</summary><p>Две подруги на вокзале. У них ваша карта. Вы сами в гостинице. Составьте три короткие фразы, затем замените двух подруг одной.</p><details><summary>Сверить смысл и число</summary><p lang="fr">Elles sont à la gare. Elles ont ma carte. Je suis à l’hôtel.</p><p>Теперь одна подруга. <i>Elle est à la gare. Elle a ma carte.</i> Вы остались в гостинице. Третью фразу менять не нужно.</p></details></details></section>'
}
function checkVerbsBook(f){
 let count=0
 f.querySelectorAll('input').forEach((el,i)=>{
  const target=verbFormsBook[Math.floor(i/2)][1+i%2],ok=el.value.trim().toLowerCase()===target
  if(ok)count++
  el.setAttribute('aria-invalid',!ok)
  el.nextSibling.textContent=ok?'✓':target
 })
 f.querySelector('p').textContent='Совпало форм · '+count+' из 12. '+(count===12?'Проверьте выбор по ситуации.':'Правильные формы даны под полями. Воспроизведите их ещё раз без таблицы.')
}
