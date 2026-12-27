
const $=id=>document.getElementById(id),root=$('main'),key=location.protocol==='file:'?'baza.fr.local.2101':'baza.fr.book.v2';
let state={step:0,done:{},first:{},text:{},shown:{},seenPages:{},heard:{},listens:{},aid:{},draft:'',pair:'',choice:0},screen='home',memory=true,timer,help=false;
try{const v=JSON.parse(localStorage.getItem(key)??localStorage.getItem('baza.fr.n01-04.v1'));if(v)Object.assign(state,clean(v))}catch(e){memory=false}
function save(){if(!memory)return;try{localStorage.setItem(key,JSON.stringify(state))}catch(e){memory=false;msg('Браузер не сохранил изменения. Скачайте резервную копию внизу страницы.')}}
function theme(){state.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=state.theme;save()}
document.documentElement.dataset.theme=state.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
function msg(t){$('msg').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('msg').textContent='',4100)}
const title=['','Французский алфавит','Первая буква и первый звук','От звука к букве','Имя буквы и звук в слове','Первое слово','Соберите слово','Прочитайте новый слог','Первое чтение без подсказки','Новая буква L','Два порядка звуков','Прочитайте имя','Какое имя прозвучало?','Две роли буквы T','Кто читает?','Составьте сообщение','Когда слышно одно и то же','От /m/ к /p/','Как произнести parle','Кто что делает?','Смена действия','Диктант на слух','Две строки по памяти','Итоги первой главы',...titlesII];
const recordings={"A": 0, "B": 1, "C": 2, "D": 3, "E": 4, "F": 5, "G": 6, "H": 7, "I": 8, "J": 9, "K": 10, "L": 11, "M": 12, "N": 13, "O": 14, "P": 15, "Q": 16, "R": 17, "S": 18, "T": 19, "U": 20, "V": 21, "W": 22, "X": 23, "Y": 24, "Z": 25, "ami": 26, "ma": 27, "mi": 28, "la": 29, "lit": 30, "ta": 31, "il": 32, "pas": 33, "parle": 34, "Mila": 35, "Lila": 36, "Mimi": 37, "Mima": 38, "Lima": 39, "m": 40, "Il lit.": 41, "Il parle.": 42, "Mila lit.": 43, "Mila parle.": 44, "Lila lit.": 45, "Lila parle.": 46, "?Mila": 47, "?Lila": 48, "?Mila lit.": 49, "?Mila parle.": 50, "?Lila lit.": 51, "?Lila parle.": 52},clips=N01_AUDIO
for(const [tag,data] of Object.entries(AUDIO_II)){
 const id=Object.hasOwn(recordings,tag)?'II-'+tag:tag
 recordings[id]=clips.length;clips.push(data)
}
for(const [tag,data] of Object.entries(AUDIO_III)){
 if(Object.hasOwn(recordings,tag))continue
 recordings[tag]=clips.length;clips.push(data)
}
for(const [tag,data] of Object.entries(AUDIO_IV)){
 recordings[tag]=clips.length;clips.push(data)
}
for(const [k,tag] of Object.entries(SAME_IV))recordings[k]=recordings[tag]
const audioTag=new Audio()
let playing=null,offset=0,job=0,gap,repeatMode=false
function tracks(t){
if(Object.hasOwn(recordings,t))return [t]
if(t.startsWith('list24:'))return t.slice(7).split('|')
const messages=t.split(/\.\s+/).map((s,i,a)=>i<a.length-1?s+'.':s)
if(messages.length>1&&messages.every(w=>Object.hasOwn(recordings,w)))return messages
if(t==='Lila lit. Mila parle.')return ['Lila lit.','Mila parle.'];if(t==='abcAll')return [...alphabet]
if(t==='parts')return ['A','m','I','ami']
if(t==='blend')return ['A','mi','ami']
if(t==='contrast')return ['M','m','mi','ami']
if(t==='Il parle. Lila parle.')return ['Il parle.','Lila parle.']
if(t==='Lila parle. Mila lit.')return ['Lila parle.','Mila lit.']
return [({'là':'la','pa':'pas','parles':'parle'})[t]||t]
}
function halt(){
if(playing)paused24(playing)
job++;clearTimeout(gap)
audioTag.onended=audioTag.onerror=audioTag.ontimeupdate=null;audioTag.pause()
if(playing)playing.classList.remove('sounding');if($('move')&&document.querySelectorAll('.maprow [aria-pressed=true]').length===3)selectPart(segment)
playing=null;$('dock').hidden=true
if($('ear')&&typeof screen==='number'&&!state.heard[screen])$('ear').textContent='Сначала дослушайте запись.'
}
function speed(){
state.slow=!state.slow;save()
audioTag.playbackRate=state.slow ? 0.8 : 1
document.querySelectorAll('.rateBtn').forEach(b=>{b.textContent=state.slow?'0,8×':'1×';b.setAttribute('aria-pressed',!!state.slow)})
}
function twice(){
repeatMode=!repeatMode
document.querySelectorAll('.twice').forEach(b=>{b.textContent=repeatMode?'2 раза':'1 раз';b.setAttribute('aria-pressed',repeatMode)})
}
function settings(){return '<div class="options"><span>Темп и повтор</span><button class="rateBtn" aria-label="Переключить скорость" onclick="speed()" aria-pressed="'+!!state.slow+'">'+(state.slow?'0,8×':'1×')+'</button><button class="twice" aria-label="Повторить каждый пример дважды" onclick="twice()" aria-pressed="'+repeatMode+'">'+(repeatMode?'2 раза':'1 раз')+'</button></div>'}
function play(t,btn,finish){
halt()
let rate=$('dock').querySelector('.rateBtn');rate.textContent=state.slow?'0,8×':'1×';rate.setAttribute('aria-pressed',!!state.slow);let ticket=job,list=tracks(t),i=0,again=false
playing=btn;if(btn)btn.classList.add('sounding')
$('dock').hidden=false
const diagram=btn?.closest('.atlas-pane')?.getBoundingClientRect()
$('dock').classList.toggle('topII',!!diagram&&diagram.top>90&&diagram.bottom>innerHeight-90)
function error(){
if(job!==ticket)return
halt()
let message='Запись не воспроизвелась. Проверьте аудиовыход и повторите попытку. Если нет звука только у отдельных записей, проверьте офлайн-копию и поддержку FLAC в браузере.'
if($('ear'))$('ear').textContent=message;else msg(message)
}
function run(){
if(job!==ticket)return
let k=list[i],j=recordings[k]
if(j==null){error();return}
if(t==='abcAll')pickLetter(i)
if(t==='parts'&&i<3)selectPart(i);if(t==='parts'&&i===3)document.querySelectorAll('.maprow button').forEach(b=>b.setAttribute('aria-pressed','true'))
$('now').textContent=(k[0]==='?'||btn?.hasAttribute('data-study-blind')||(screen===6&&k==='ami')?'Аудирование':k==='pas'&&(screen===17||t==='pa')?'pa':k==='m'?'/m/':k==='lit'?' /li/ ':k.replace(/^II-/,'').replace(/#\d+$/,''))+(list.length>1?'   ·   '+(i+1)+' / '+list.length:'')
$('elapsed').style.width='0%'
audioTag.src='data:audio/'+(clips[j].startsWith('ZkxhQw')?'flac':'wav')+';base64,'+clips[j];audioTag.preservesPitch=true;audioTag.playbackRate=state.slow?0.8:1
audioTag.onerror=error
audioTag.ontimeupdate=()=>{if(job===ticket&&audioTag.duration)$('elapsed').style.width=(100*audioTag.currentTime/audioTag.duration)+'%'}
audioTag.onended=()=>{
if(job!==ticket)return
if(repeatMode&&!again){again=true;gap=setTimeout(run,680);return}
again=false
if(++i<list.length){gap=setTimeout(run,t==='abcAll'?300:200);return}
halt();if(finish)finish()
}
let promise=audioTag.play();if(promise)promise.catch(error)
}
run()
}
function hear(n,b){play('?'+listen[n][state.listens[n]],b,()=>{
if(screen!==n)return
state.heard[n]=true;save();$('ear').textContent='Можно ответить.';$('listentry').hidden=false
});if(playing)$('ear').textContent='Слушайте…'}
const aud=(s,t)=>`<button type="button" class="audio" onclick="play('${s}',this)"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3v18l15-9z"/></svg>${t}</button>`
const audioInfo='<p>Звук встроен в книгу. Кнопка 1× переключает темп на 0,8×. Режим «2 раза» даёт паузу перед повтором. Голос синтетический. В заданиях на слух подпись скрыта. В некоторых упражнениях один и тот же голос звучит в разных дублях. Если пример звучит неясно, пропустите задание. Проверка преподавателем фонетики ещё предстоит.</p><small>Французский голос · Piper fr_FR-siwis-medium, rhasspy/piper-voices. Основа — The SIWIS French Speech Synthesis Database, University of Edinburgh, J. Yamagishi, P.-E. Honnet, P. Garner, A. Lazaridis. Корпус CC BY 4.0 · doi.org/10.7488/ds/1705. Примеры синтезированы для книги, обработаны и выровнены по уровню. В вопросах интонация обработана дополнительно. Изолированный /m/ выделен из начала ma и удлинён.</small>'
function nextBtn(n,t){return `<button class="btn" onclick="go(${n})">${t}<span><svg viewBox="0 0 23 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 8h19m-7-7 7 7-7 7"/></svg></span></button>`}
function home(){let s=state.step;return `<section class="hero"><div><div class="k">БАЗА. FRANÇAIS · Начальный курс</div>
<h1>${s?'С возвращением!':'Французский<br><i class="fr">с нуля<span class="accent">.</span></i>'}</h1>
${s?`<div class="k">Глава ${chap(s).no} &nbsp; / &nbsp; Урок ${unit(s)}</div><h2>${title[s]}</h2><p>Вы остановились на странице ${s} из ${last24}. Можно продолжить с этого места или вернуться к началу урока.</p>${nextBtn(s,'Продолжить')}<div class="line"><button class="link" onclick="go(${starts[unit(s)]})">С начала урока</button><button onclick="go('toc')">Оглавление</button></div><div class="line"><button class="link" onclick="go('review')">Повторение и практика${dueList().length?' · '+dueList().length:''}</button><button onclick="go('dict')">Мой словарь</button></div>${resume23()}`:`<p>Добро пожаловать! Здесь французский язык изучают последовательно, как в академическом учебнике. Послушайте слово, разберите его по звукам и сразу попробуйте прочитать другое.</p><p>Начнём с алфавита. Даже если вы впервые видите французские буквы, уже в первой главе вы составите свои первые предложения.</p>${nextBtn(1,'Начать обучение')}<small>Начальный курс · 30 глав · 121 урок · 612 страниц</small>`}
</div><aside>${$('art').innerHTML}</aside></section>
${s?bookTools()+progressBook():''}<div class="strip"><div class="actions">${aud('A','Проверить звук · A')}<small>Французский голос уже в книге. Наушники по желанию.</small></div><details><summary>Как заниматься и где сохраняется прогресс</summary><p>Начните с примера. Выберите букву, послушайте её название и повторите вслух. После ответа появится объяснение. В блоке «Буквы и звуки» можно самостоятельно отметить, какие буквы слышны. Повторять можно сколько угодно. Тренировки идут сразу за теорией.</p><p>Вся программа ведёт к B1 — умению понимать основную мысль знакомой темы и поддерживать разговор. Эти 30 глав дают начальную подготовку. Для уровня B1 понадобятся следующие части курса и практика общения. От первых слов вы дойдёте до рассказа о себе и своих планах. Вы научитесь уточнять, что имел в виду собеседник, приглашать его и договариваться о встрече. Вы сможете описать свой маршрут по городу, уточнить время отправления и спросить цену в магазине. В диалогах можно скрыть текст и ответить за одного из героев.</p><p>Оглавление открывает страницы урока. Словарь и алфавит можно просматривать без потери места. На страницах уроков есть вопросы для разбора с ИИ. Ничего не отправляется автоматически.</p><p>Резервную копию можно скачать через «Мой прогресс и резервная копия» внизу страницы. Место и ответы остаются в этом браузере, если доступно локальное хранение. В другом браузере и после очистки данных они могут исчезнуть. Время чтения не считается оценкой.</p>${audioInfo}</details></div>`}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ',ipa='a be se de ø ɛf ʒe aʃ i ʒi ka ɛl ɛm ɛn o pe ky ɛʁ ɛs te y ve dubləve iks iɡʁɛk zɛd'.split(' ');
let letter=0,ret=0;
function vowels(button){
let show=button.getAttribute('aria-expanded')!=='true';
button.setAttribute('aria-expanded',show);button.textContent=show?'Скрыть выделение':'Показать гласные буквы';
document.querySelectorAll('.alphabet button').forEach((b,i)=>{let isV=show&&'AEIOUY'.includes(alphabet[i]);b.classList.toggle('vowel',isV);b.setAttribute('aria-label',alphabet[i]+(show?(isV?' — гласная буква':' — согласная буква'):''))});
$('vow').hidden=!show}
function pickLetter(i){letter=i;let node=$('abcFocus');node.innerHTML=focusLetter();document.querySelectorAll('.alphabet button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}
function focusLetter(){let a=alphabet[letter];return `<span class="big fr">${a} ${a.toLowerCase()}</span><div><small>Имя буквы</small><b class="ipa">/${ipa[letter]}/</b></div>${aud(a,'Послушать')}`}
function alphabetPage(){return `<p>Во французском языке <b>26 букв</b>, в русском — <b>33</b>. Французский алфавит основан на латинице, русский — на кириллице. В обоих языках пишут слева направо.</p>
<small>Нажмите на букву, чтобы услышать её название. В каждой паре слева заглавная, справа строчная.</small><div style="height:10px"></div>
<div class="alphabet">${[...alphabet].map((c,i)=>`<button class="soft" lang="fr" aria-pressed="${i===letter}" onclick="pickLetter(${i});play(alphabet[${i}],this)">${c} ${c.toLowerCase()}</button>`).join('')}</div>
<div class="actions">${aud('abcAll','Весь алфавит · A–Z')}</div><div class="aFocus" id="abcFocus" aria-live="polite">${focusLetter()}</div>
<small>Между косыми чертами показано, как звучит название буквы. Пока достаточно посмотреть на буквы по порядку, от A до Z. Все названия сразу запоминать не нужно.</small>
<button class="compareOn" aria-expanded="false" aria-controls="vow" onclick="vowels(this)">Показать гласные буквы</button><div id="vow" class="motion" hidden><b>Шесть гласных букв</b><p>Подчёркнуты A, E, I, O, U, Y. Остальные 20 — согласные. Речь идёт о буквах. Звуков, которые они передают, больше. Разберёмся на примерах.</p></div>
<h2 style="margin-top:26px">А это точно знакомая буква?</h2>
<p>Посмотрите на вторую букву. Латинская B и русская В внешне почти неразличимы. Сравните, с какого звука начинается название каждой.</p>
<div class="contrastEx"><div><small>Французская</small><b class="fr">B b</b><p>Начало как в слове «банк».</p>${aud('B','Имя B')}</div><div><small>Русская</small><b>В в</b><p>Начало как в слове «вода».</p></div></div>
<div class="note">Сходство начертаний помогает узнать знак, но может обмануть при чтении. А вот с первой буквой обоих алфавитов нам повезло. С неё и начнём.</div>
<details><summary>А где é, è и ç?</summary><p>Это буквы с дополнительными знаками. Например, é и è — варианты буквы e. Знаки подсказывают, как читать слово. Отдельных мест в алфавите у этих вариантов нет. Мы будем знакомиться с ними постепенно.</p></details>
<details><summary>Как работает озвучка</summary>${audioInfo}</details>`}
const examples=[
['A a','a','a','Откройте рот, расслабьте губы и произнесите ровный гласный. Воздух проходит свободно.'],
['M m','ɛm','m','Сомкните губы и включите голос. Воздух проходит через нос. Удержите звук, не добавляя гласный до или после него.'],
['I i','i','i','Приподнимите переднюю часть языка к нёбу. Губы не округляйте. Воздух проходит свободно.']];
function trio(){let i=state.choice,r=examples[i];return `<p>Для первого слова возьмём A, M и I. Букву M называют /ɛm/. Сравните с русским «эм» и началом слова «мама». В начале слова губы сразу сомкнуты. Так получается /m/. Знак /ɛ/ обозначает первый гласный в названии M. Для /i/ поднимите переднюю часть языка, губы не округляйте. Выберите по очереди все три буквы и сравните их названия со звуками в слове.</p><div class="letters">${examples.map((v,j)=>`<button class="letter" aria-pressed="${j===i}" onclick="state.choice=${j};save();render(false)">${v[0][0]}</button>`).join('')}</div><div class="paper"><div class="jumbo fr">${r[0]}</div><div class="two center"><div><strong>Имя буквы</strong><span class="big ipa">${i===1?'/<span class="clue">ɛ</span>m/':'/'+r[1]+'/'}</span>${aud(['A','M','I'][i],'Имя')}</div><div><strong>Звук в слове</strong><span class="big ipa">/${r[2]}/</span>${aud(['A','m','I'][i],'Звук')}</div></div>${i===1?'<p class="note">Выделенный /ɛ/ слышен в названии буквы. В слове ami оставляем только /m/.</p>':''}<p>${r[3]}</p>${i===2?'<details><summary>Посмотреть положение языка</summary><img class="figure" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjE1IDY1IDQ2NyAzNDAiIHJvbGU9ImltZyI+PHJlY3QgeD0iMTUiIHk9IjY1IiB3aWR0aD0iNDY3IiBoZWlnaHQ9IjM0MCIgZmlsbD0iI2ZmZmNmNSIgLz48dGV4dCB4PSIyOCIgeT0iODQiIGZvbnQtZmFtaWx5PSJEZWphVnUgU2FucyIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjQwMCIgdGV4dC1hbmNob3I9InN0YXJ0IiBmaWxsPSIjMTcyZTQzIj7ihpAg0J/QtdGA0LXQtDwvdGV4dD48dGV4dCB4PSIyMDIiIHk9Ijg0IiBmb250LWZhbWlseT0iRGVqYVZ1IFNhbnMiIGZvbnQtc2l6ZT0iMTYiIGZvbnQtd2VpZ2h0PSI0MDAiIHRleHQtYW5jaG9yPSJzdGFydCIgZmlsbD0iIzE3MmU0MyI+4oaRINCS0LXRgNGFPC90ZXh0Pjx0ZXh0IHg9IjM3MCIgeT0iODQiIGZvbnQtZmFtaWx5PSJEZWphVnUgU2FucyIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjQwMCIgdGV4dC1hbmNob3I9InN0YXJ0IiBmaWxsPSIjMTcyZTQzIj7Ql9Cw0LQg4oaSPC90ZXh0PjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDAgOCkiPjxwYXRoIGQ9Ik0xMzYgOTEgUTEyNiAxMTggOTQgMTQ1IEw1OSAxNjkgUTQ4IDE4NCA2OCAxODkgTDg0IDE4OCBNMTA0IDE4NCBMMTEwIDIwMyBNOTYgMjY1IFE4OCAyOTIgMTI5IDMwOSBMMjM0IDM0MyBRMjgzIDM2MCAyOTMgMzg3IE00MzAgMzg3IEw0MzAgMTQyIFE0MjYgOTIgMzQ4IDkyIEwxOTcgOTIiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzYxNzM4MSIgc3Ryb2tlLXdpZHRoPSIzIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIC8+PHBhdGggZD0iTTg1IDE4NyBRMTU0IDEwMCAyNDkgMTA3IEwzNTMgMTEwIFEzOTAgMTExIDQwOSAxNDMgTDM1MSAxNTMgTDMwOCAxNTUgUTIwOSAxMjggMTQ5IDE4MCBMMTExIDE4MSIgZmlsbD0iI2RiZWVlYSIgc3Ryb2tlPSIjNTM3ODdhIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgLz48cGF0aCBkPSJNMTE4IDE5OCBRMTY0IDEyMSAzMTAgMTUxIEwzMTAgMTY2IFExODIgMTQ2IDE0NCAyMDcgWiIgZmlsbD0iI2U2Y2RhOSIgc3Ryb2tlPSIjMTcyZTQzIiBzdHJva2Utd2lkdGg9IjMiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgLz48cGF0aCBkPSJNMzEwIDE1MSBRMzY3IDEzNSA0MzAgMTQ0IEw0MzAgMTYyIFEzNjIgMTU0IDMxMCAxNjZaIiBmaWxsPSIjZWRhYTg2IiBzdHJva2U9IiMxNzJlNDMiIHN0cm9rZS13aWR0aD0iMyIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBpZD0idmVsdW0iIC8+PHBhdGggZD0iTTExNyAxOTYgTDE0MyAyMDAgTDEzNiAyMjQgTDEyMCAyMjRaIE0xMjAgMjQ3IEwxMzcgMjQ3IEwxNDIgMjcyIEwxMTggMjczWiIgZmlsbD0id2hpdGUiIHN0cm9rZT0iIzE3MmU0MyIgc3Ryb2tlLXdpZHRoPSIzIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIC8+PHBhdGggZD0iTTExMiAyMDIgUTg2IDIwMSA4NiAyMTcgUTg2IDIyOCAxMTMgMjI1WiBNMTE0IDI0NSBRODYgMjQzIDg2IDI1NiBRODYgMjcwIDExMSAyNjVaIiBmaWxsPSIjZTdhNGE2IiBzdHJva2U9IiM5NjNiNDIiIHN0cm9rZS13aWR0aD0iMyIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiAvPjxwYXRoIGQ9Ik0xNDYgMjU5IEMxNjYgMjA1IDE5NCAxODIgMjQyIDE4NiBDMzI2IDE4MyAzNTggMjI0IDM1OCAyODkgUTM1NCAzMzUgMzMwIDM3OSBMMjk4IDM3OSBRMjc1IDMzMyAxOTYgMzE1IFExNDIgMjk5IDE0NiAyNTlaIiBmaWxsPSIjZjBiOGFmIiBzdHJva2U9IiM5NjNiNDIiIHN0cm9rZS13aWR0aD0iMyIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBpZD0idG9uZ3VlIiAvPjxwYXRoIGQ9Ik0zOTAgMzYzIFE0MDkgMjMyIDM0MSAxOTIgQzI5NCAxNjUgMTk3IDE1OCAxNjMgMjA4IFExNTEgMjM1IDExOSAyMzUgSDM1IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDY5NjQiIHN0cm9rZS13aWR0aD0iNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBpZD0ib3JhbC1mbG93IiAvPjxwYXRoIGQ9Ik00NyAyMjYgTDMyIDIzNSBMNDcgMjQ0IiBmaWxsPSJub25lIiBzdHJva2U9IiMwMDY5NjQiIHN0cm9rZS13aWR0aD0iNSIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiAvPjxwYXRoIGQ9Ik01MyAyODYgTDkzIDI1OSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMTcyZTQzIiBzdHJva2Utd2lkdGg9IjEuOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiAvPjxjaXJjbGUgY3g9IjUzIiBjeT0iMjg2IiByPSIxMyIgZmlsbD0iIzE3MmU0MyIgLz48dGV4dCB4PSI1MyIgeT0iMjkyIiBmb250LWZhbWlseT0iRGVqYVZ1IFNhbnMiIGZvbnQtc2l6ZT0iMTYiIGZvbnQtd2VpZ2h0PSI3MDAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IndoaXRlIj4xPC90ZXh0PjxwYXRoIGQ9Ik0xNTEgMzAzIEwxMzIgMjY3IiBmaWxsPSJub25lIiBzdHJva2U9IiMxNzJlNDMiIHN0cm9rZS13aWR0aD0iMS44IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIC8+PGNpcmNsZSBjeD0iMTUxIiBjeT0iMzAzIiByPSIxMyIgZmlsbD0iIzE3MmU0MyIgLz48dGV4dCB4PSIxNTEiIHk9IjMwOSIgZm9udC1mYW1pbHk9IkRlamFWdSBTYW5zIiBmb250LXNpemU9IjE2IiBmb250LXdlaWdodD0iNzAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSJ3aGl0ZSI+MjwvdGV4dD48Y2lyY2xlIGN4PSIyNDgiIGN5PSIyODQiIHI9IjEzIiBmaWxsPSIjMTcyZTQzIiAvPjx0ZXh0IHg9IjI0OCIgeT0iMjkwIiBmb250LWZhbWlseT0iRGVqYVZ1IFNhbnMiIGZvbnQtc2l6ZT0iMTYiIGZvbnQtd2VpZ2h0PSI3MDAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IndoaXRlIj4zPC90ZXh0PjxwYXRoIGQ9Ik0yMTQgMTE0IEwyMjAgMTU0IiBmaWxsPSJub25lIiBzdHJva2U9IiMxNzJlNDMiIHN0cm9rZS13aWR0aD0iMS44IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIC8+PGNpcmNsZSBjeD0iMjE0IiBjeT0iMTE0IiByPSIxMyIgZmlsbD0iIzE3MmU0MyIgLz48dGV4dCB4PSIyMTQiIHk9IjEyMCIgZm9udC1mYW1pbHk9IkRlamFWdSBTYW5zIiBmb250LXNpemU9IjE2IiBmb250LXdlaWdodD0iNzAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSJ3aGl0ZSI+NDwvdGV4dD48cGF0aCBkPSJNMzUyIDEwOSBMMzU5IDE1MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMTcyZTQzIiBzdHJva2Utd2lkdGg9IjEuOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiAvPjxjaXJjbGUgY3g9IjM1MiIgY3k9IjEwOSIgcj0iMTMiIGZpbGw9IiMxNzJlNDMiIC8+PHRleHQgeD0iMzUyIiB5PSIxMTUiIGZvbnQtZmFtaWx5PSJEZWphVnUgU2FucyIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjcwMCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0id2hpdGUiPjU8L3RleHQ+PGNpcmNsZSBjeD0iMjY3IiBjeT0iMTMyIiByPSIxMyIgZmlsbD0iIzE3MmU0MyIgLz48dGV4dCB4PSIyNjciIHk9IjEzOCIgZm9udC1mYW1pbHk9IkRlamFWdSBTYW5zIiBmb250LXNpemU9IjE2IiBmb250LXdlaWdodD0iNzAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSJ3aGl0ZSI+NjwvdGV4dD48cGF0aCBkPSJNNDYxIDMwOSBMNDA2IDMwOSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMTcyZTQzIiBzdHJva2Utd2lkdGg9IjEuOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiAvPjxjaXJjbGUgY3g9IjQ2MSIgY3k9IjMwOSIgcj0iMTMiIGZpbGw9IiMxNzJlNDMiIC8+PHRleHQgeD0iNDYxIiB5PSIzMTUiIGZvbnQtZmFtaWx5PSJEZWphVnUgU2FucyIgZm9udC1zaXplPSIxNiIgZm9udC13ZWlnaHQ9IjcwMCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0id2hpdGUiPjc8L3RleHQ+PC9nPjwvc3ZnPg==" alt="Профиль. Передняя часть языка поднята, губы не округлены, воздух выходит через рот."><small>На схеме рот слева. Розовая область — язык. Передняя часть языка поднята. Зелёная стрелка показывает путь воздуха.</small><ol class="figureKey"><li>Губы</li><li>Зубы</li><li>Язык</li><li>Твёрдое нёбо</li><li>Мягкое нёбо</li><li>Полость носа</li><li>Глотка</li></ol><div class="illustr"><img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjUwMCAxMDAgMTY4IDEwMiIgcm9sZT0iaW1nIj48cmVjdCB4PSI1MDAiIHk9IjEwMCIgd2lkdGg9IjE2OCIgaGVpZ2h0PSIxMDIiIGZpbGw9IiNmZmZjZjUiIC8+PGVsbGlwc2UgY3g9IjU4NCIgY3k9IjE1MSIgcng9Ijc5IiByeT0iMjQiIGZpbGw9IiNlN2E0YTYiIHN0cm9rZT0iIzk2M2I0MiIgc3Ryb2tlLXdpZHRoPSIyIiAvPjxlbGxpcHNlIGN4PSI1ODQiIGN5PSIxNTEiIHJ4PSI2MiIgcnk9IjkiIGZpbGw9IiMxNzJlNDMiIHN0cm9rZT0iIzk2M2I0MiIgc3Ryb2tlLXdpZHRoPSIyIiAvPjwvc3ZnPg==" alt="Вид губ спереди"><small><b>Губы спереди</b><br>Для /i/ оставьте губы неокруглёнными.</small></div></details>':''}</div><p>У A и I в нашем примере название совпадает со звуком. У M название состоит из двух звуков, /ɛ/ и /m/. Первый — гласный, похожий на начало русского «это». В слове нам понадобится только второй. Сравните с русским «мир». Букву называют «эм», но в начале слова мы не добавляем «э».</p>`}
function choice(q,opts,correct,feedback){return `<div class="paper"><h2>${q}</h2>${opts.map((x,i)=>`<button class="choice ${state.done[screen]===i?(i===correct?'correct':'miss'):''}" onclick="answer(${i})" aria-pressed="${state.done[screen]===i}"><span>${i+1}</span>${x}</button>`).join('')}<div aria-live="polite">${state.done[screen]!=null?`<div class="note ${state.done[screen]===correct?'ok':'wrong'}"><b>${state.done[screen]===correct?'Верно':'Попробуйте ещё раз'}</b>${feedback[state.done[screen]]}</div>`:''}</div></div>`}
function answer(n){if(n!==keys[screen])mistake23(screen,choiceTextBook(n));rememberII(screen,n===keys[screen],state.aid[screen]||state.first[screen]!==undefined&&state.first[screen]!==keys[screen]);if(!(screen in state.first))state.first[screen]=n;state.done[screen]=n;save();render(false)}
function buildWord(){let v=state.draft,checked=state.done[6]===v;return `<p>Вспомните, как пишется «друг». Нажимайте буквы по порядку. В слове каждая из трёх встречается один раз.</p><div class="paper center">${aud('ami','Послушать слово')}<div class="out fr" aria-live="polite">${painted(v,checked)}</div><div class="letters">${[...'iam'].map(l=>`<button class="letter" ${v.includes(l)?'disabled':''} onclick="edit('${l}')">${l}</button>`).join('')}</div><p><button onclick="edit('')" ${!v?'disabled':''}>Стереть букву</button><button class="btn" ${v.length!==3?'disabled':''} onclick="checkBuildWord()">Проверить</button></p></div><div aria-live="polite">${checked?`<div class="note ${v==='ami'?'ok':'wrong'}"><b>${v==='ami'?'Верно. ami — друг.':'Проверим порядок'}</b>${v==='ami'?'В начале слышим /a/, в середине смыкаем губы для /m/, в конце звучит /i/.':v[0]!=='a'?'Проверьте первую букву. В начале рот открыт для /a/. Какая буква здесь нужна первой?':'Первая буква верна. Проверьте вторую. В середине губы смыкаются. Вспомните, какой звук вы так произносили.'}</div>`:''}</div>`}
function edit(l){
 const removed=state.draft.slice(-1)
 state.draft=l?state.draft+l:state.draft.slice(0,-1)
 delete state.done[6];save();render(false)
 const letters=[...root.querySelectorAll('.letters .letter:not([disabled])')]
 const next=(!l&&letters.find(b=>b.textContent===removed))||letters[0]||root.querySelector('.paper .btn')
 next?.focus()
}
function checkBuildWord(){
 answer(state.draft)
 const result=root.querySelector('.note')
 if(result){result.tabIndex=-1;result.focus({preventScroll:true});result.scrollIntoView({block:'nearest'})}
}
async function copyText(){let p=$('prompt');p.focus();p.select();try{await navigator.clipboard.writeText(p.value);msg('Вопрос скопирован')}catch(e){msg(document.execCommand('copy')?'Вопрос скопирован':'Текст выделен. Выберите «Копировать».')}}
function explainAccent(i){return `<div class="appear"><div class="facts"><div><span class="badge">Написание</span><b lang="fr">${i?'là':'la'}</b></div><div><span class="badge">Звучание</span><b>/la/</b></div><div><span class="badge">Значение</span><b>${i?'место':'артикль'}</b></div></div><p>${i?'Над a появился знак. <i lang="fr">Là</i> значит «здесь» или «там». Звучание сохранилось.':'Знака над a нет. <i lang="fr">La</i> здесь — артикль, короткое слово перед названием определённого предмета.'}</p>${aud(i?'là':'la',i?'Послушать là':'Послушать la')}</div>`}
function accent(i){document.querySelectorAll('.flip button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));$('accentNote').innerHTML=explainAccent(i)}
let segment=0;
function describe(j){return `<div class="appear"><div class="badge">Движение ${j+1} из 3</div><p>${['Откройте рот. Воздух проходит свободно.','Сомкните губы. Голос продолжает звучать, воздух проходит через нос.','Разомкните губы и поднимите переднюю часть языка. Не округляйте губы.'][j]}</p></div>`}
function selectPart(j){segment=j;document.querySelectorAll('.maprow button').forEach((el,k)=>el.setAttribute('aria-pressed',j===k));$('move').innerHTML=describe(j)}
function painted(v,checked){if(!checked)return v+'·'.repeat(3-v.length);let j=[0,1,2].find(i=>v[i]!=='ami'[i]);return [...v].map((c,i)=>`<span class="${j==null||i<j?'hit':i===j?'miss':''}">${c}</span>`).join('')}

function lesson(n){switch(n){
case 1:return alphabetPage();
case 2:return `<div class="paper center"><div class="k">Первая буква алфавита</div><div class="jumbo fr">A a</div>${aud('A','Послушать A')}</div>
<p><b class="legend">Букву</b> мы видим и пишем. <b class="phon">Звук</b> произносим и слышим. Напишите в воздухе букву A. Теперь произнесите её название. Вы только что проделали две разные вещи.</p>
<h2>Как произнести <span class="phon">/a/</span></h2><p>Знаки между косыми чертами помогают записать звучание. Такую запись называют транскрипцией. Для первого слова понадобятся /a/, /m/ и /i/. Остальные знаки пока можно просто рассмотреть.</p>
<p>Сравните с первым гласным в русском слове «мама». Откройте рот, опустите нижнюю челюсть. Кончик языка у нижних зубов. Губы не округляйте. Произнесите короткое, ровное /a/.</p>
<div class="note">Воздух свободно проходит через рот. Такой звук называют <strong>гласным</strong>.</div>
<h2>Один звук, два написания</h2><p>У французской буквы a есть вариант с надстрочным знаком — à. В примерах ниже оба написания передают /a/. Посмотрите только на выделенную букву. Читать слова целиком пока не требуется.</p><div class="lens"><div class="badge">Сравните написание</div><p>Переключитесь с одного слова на другое. Что изменится, если над a поставить знак?</p><div class="flip"><button aria-pressed="true" onclick="accent(0)" lang="fr">l<em>a</em></button><button aria-pressed="false" onclick="accent(1)" lang="fr">l<em>à</em></button></div><div id="accentNote" aria-live="polite">${explainAccent(0)}</div></div>
<p>Здесь la — артикль, короткое слово перед названием предмета. Là означает «здесь» или «там». Букву L разберём во втором уроке. Оба слова звучат одинаково. На письме их различает <span class="clue">знак над a</span>, а в разговоре смысл подсказывает контекст.</p>
<details><summary>Проверьте себя. Какое слово указывает на место?</summary><p><b lang="fr" class="fr">Là</b> — «здесь» или «там». Если вы узнали слово по знаку над a, вы уже воспользовались французской орфографией.</p></details><h2>От гласного к согласному</h2><p>Скажите /a/ ещё раз и, не выключая голос, сомкните губы. Теперь вы слышите гудение. Воздух выходит через нос, а губы преграждают ему путь через рот. Получился <b>согласный</b> /m/.</p>
<p>Теперь узнаем, как произносить /m/ и /i/. Этого хватит для первого слова.</p>`;
case 3:return trio()+`<div class="earbox"><div class="badge">Сравните на слух</div><p>Сначала имя M, затем один согласный. Послушайте, как /m/ соединяется с /i/ в слоге mi, затем в конце слова ami.</p><div class="actions">${aud('M','M · /ɛm/')}${aud('m','/m/')}${aud('mi','mi')}${aud('ami','ami')}</div>${aud('contrast','Вся цепочка')}</div>`;
case 4:return '<p>Название M звучит как /ɛm/. Сомкните губы и протяните только /m/. Губы сомкнуты с самого начала, голос звучит. Открывать рот для начального гласного не нужно.</p>'+choice('Какой звук возьмём от M для нашего слова?',['/ɛm/','/m/'],1,['Так называется буква. Попробуйте начать сразу с сомкнутых губ. Нужен один звук без гласного в начале.','Губы сомкнуты с самого начала. Получился один согласный.'])+'<p>У гласных /a/ и /i/ воздух свободно проходит через рот. У /m/ губы создают преграду. Поэтому /m/ называют согласным.</p>';
case 5:return `<p>Выберите букву. Под ней показан звук, а ниже — что нужно сделать, чтобы его произнести.</p>
<div class="paper"><div class="dict"><span class="badge frtext">Разбор слова</span>${aud('ami','Слово целиком')}</div>
<div class="maprow">${[...'ami'].map((c,i)=>`<button aria-pressed="${segment===i}" onclick="selectPart(${i});play(['A','m','I'][${i}],this)"><b lang="fr">${c}</b><span class="phon" lang="fr-fonipa">/${c}/</span><small>${i===1?'согласный':'гласный'}</small></button>`).join('')}</div>
<div class="actions">${aud('parts','Три звука → слово')}${aud('blend','По слогам → слитно')}</div><div class="motion" id="move" aria-live="polite">${describe(segment)}</div>
<div class="facts"><div><span class="badge">Слово</span><b lang="fr">ami</b></div><div><span class="badge">Звучание</span><b>/ami/</b></div><div><span class="badge">Перевод</span><b>друг</b></div></div></div>
<h2>Где проходит граница слогов?</h2><p>Слог — часть слова с одним гласным звуком. В <i class="fr" lang="fr">ami</i> два гласных звука, <span class="phon">/a/</span> и <span class="phon">/i/</span>. Значит, слогов два. Ami — существительное мужского рода. Сравните с русским «мой друг». Во французском род каждого существительного будем запоминать вместе со значением. Существительные называют, например, людей и предметы. </p><div class="note"><b>Два слога · одно слово</b><span class="big fr">a · mi</span><p>Произнесите отдельно последний слог /mi/. Затем соедините оба слога без паузы. Точка показывает границу на письме для этого упражнения.</p></div>`;
case 6:return buildWord();
case 7:return `<p>Оставим согласный из <i>mi</i> и заменим гласный. Попробуйте прочитать новый слог вслух до открытия разбора. Это упражнение на чтение, перевод не нужен.</p><div class="jumbo fr">ma</div>`+(!state.shown[7]?revealBtn(7,'Сравнить после попытки'):choice('Как вы соединили звуки?',['/am/','/ɛma/','/ma/'],2,['Вы начали с гласного. Здесь первой стоит m. Начните с сомкнутых губ, затем откройте рот.','В начало попало полное имя буквы M. Удержите только /m/, потом откройте рот для /a/.','Сначала /m/, затем /a/. Порядок верный. Произношение вы можете сравнить самостоятельно.'])+(state.done[7]!=null?aud('ma','Сравнить с озвучкой'):''));
default:return more(n)
}}
function go(k,back=false){if(navigateBook(k,back))return;halt();replay=null;if(k===1||k==='abc')letter=0;if(typeof k==='number'){state.step=k;state.seenPages[k]=true;state.lastPosition=pos('N'+String(unit(k)).padStart(2,'0'),'N'+String(unit(k)).padStart(2,'0')+'.B'+String(k-starts[unit(k)]+1).padStart(2,'0'));if(k===5)state.seen=true;save()}else if(k!=='home'&&(screen==='home'||typeof screen==='number'))ret=screen;screen=k;render(true);restoreBook(k,back)}
function render(top){halt();root.className=screen==='home'?'cover':'';let n=screen;
if(n==='home')root.innerHTML=home();
else if(typeof n==='number')root.innerHTML=page(n);
else if(n==='review'&&replay&&sprint)root.innerHTML=blitzRound()
else root.innerHTML=`<button class="link" onclick="backBook()">← ${ret&&ret!=='home'?'К уроку':'На обложку'}</button><h1>${({toc:'Оглавление',dict:'Мой словарь',abc:'Французский алфавит',review:'Повторение',guide:'Справочник',stats:'Мой прогресс',blitz:'БЛИЦ',work:'Мастерская речи'})[n]}</h1>${extra(n)}`;
if(!memory)root.insertAdjacentHTML('afterbegin','<small>Сохранение в браузере недоступно. Скачайте резервную копию перед выходом.</small>');if(top){window.scrollTo(0,0);root.focus({preventScroll:true})}}
const {pos,branch,route}=BAZA_CORE
const starts=[0,1,9,13,17,24,30,35,40,47,...starts24,last24+1],units=['','От алфавита к слову','Имена и слоги','Первое предложение','Своя мысль по-французски',...sections.map(a=>a[1])]
const unit=n=>starts.findIndex(v=>v>n)-1
const prompts=['','Я знаю A, M, I и ami. Почему название M длиннее звука в ami?','Я знаю ami, Mila, Lila, il, la и là. Как соединить /l/ с гласным, не добавляя лишних звуков?','Я разбираю Mila lit. и Il lit. Почему в lit остаётся буква t? Сравните со слогом ta.','Я знаю Mila, Lila, il, lit, parle. Покажите, как при замене одного слова меняется смысл фразы.',...promptsII]
const words=[[5,'ami','a.mi','друг · мужской род. Точка в транскрипции разделяет слоги.'],[9,'la','la','артикль перед существительным женского рода'],[9,'là','la','здесь, там · указание на место'],[10,'il','il','он · местоимение'],[10,'Mila','mi.la','Мила · имя'],[11,'Lila','li.la','Лила · имя'],[13,'lit','li','читает · форма глагола lire, читать'],[18,'parle','paʁl','говорит · здесь форма глагола parler, говорить']]
const keys={4:1,6:'ami',7:2,8:1,10:0,11:1,12:true,13:1,15:true,16:2,17:0,20:true,21:true,22:true,...Object.fromEntries(Object.keys(itemsII).map(n=>[n,true]))}
const tasks=Object.keys(keys).map(Number)
const listen={12:['Mila','Lila'],21:['Mila lit.','Mila parle.','Lila lit.','Lila parle.']}
const writes={review:['Лила читает. Мила говорит.','Lila lit. Mila parle.',19],15:['Лила читает.','Lila lit.',14],20:['Мила говорит.','Mila parle.',19],22:['Лила говорит. Мила читает.','Lila parle. Mila lit.',19]}
function board(t){return '<div class="board">'+t+'</div>'}
function pair(a,b){return '<div class="grid2">'+[a,b].map(([word,ipa,desc,read])=>'<div class="cell"><b>'+desc+'</b><span class="fr" lang="fr">'+word+'</span><span class="phon">/'+ipa+'/</span>'+(read?aud(read,'Слушать'):'')+'</div>').join('')+'</div>'}
function revealBtn(n,t){return '<button class="soft" onclick="state.shown['+n+']=true;save();render(false)">'+t+'</button>'}
function exerciseStatus2111(n){
 if(n===23)return state.pair23?'Смена имени выполнена':state.origin?'Осталось изменить имя':'Составьте две фразы'
 if(n===52)return 'Письменные задания · '+Object.keys(episodes23).filter(id=>state.script23[id]?.done).length+' из 3'
 if(itemsII[n])return progressII(n)||"Без ответа";return state.done[n]===undefined?(listen[n]?'Слух не проверен':'Без ответа'):state.done[n]===(n==='review'?true:keys[n])?(state.aid[n]?'Верно после подсказки':state.first[n]===(n==='review'?true:keys[n])?'Верно с первой попытки':'Верно после исправления'):'Стоит повторить'}
function entry(n){return '<button class="journal" onclick="go('+n+')">'+String(n).padStart(2,'0')+'　'+title[n]+'<small>'+(n===state.step?'Здесь остановились · ':'')+((tasks.includes(n)||([23,52].includes(n)&&state.seenPages[n]))?exerciseStatus2111(n):state.seenPages[n]?'Открывали':'')+'</small></button>'}
function summary(u){return tasks.filter(n=>!u||unit(n)===u).map(entry).join('')}
function page(n){
 const u=unit(n),ch=chap(n),end=n===starts[u+1]-1
 const intro=starts[u]===n?'<div class="badge" style="margin-bottom:14px;color:var(--fr)">'+units[u]+'</div>':''
 const ex=itemsII[n]?exerciseII():''
 const pending=itemsII[n]?!state.rounds[n].rows.every(x=>x.ok):tasks.includes(n)&&state.done[n]!==keys[n]
 const nav=n===last24?'<button class="btn" onclick="go(\'review\')">К повторению</button>':pending?'<button class="link" onclick="go('+(n+1)+')">Пропустить →</button>':nextBtn(n+1,n===ch.end?'К главе '+chap(n+1).no:end?'К уроку '+(u+1):'Дальше')
 return '<div class="unitline"><span class="k">Глава '+ch.no+'　·　Урок '+u+'　·　Место в книге · стр. '+n+' / '+last24+'</span><span class="track"><i style="width:'+100*n/last24+'%"></i></span></div><h1>'+title[n]+'</h1>'+intro+settings()+
  (n<24?studyPage(n,lesson(n)):headII(n)+(n>52?book24(n):studyPage(n,lessonII(n)))+ex+after24(n)+(n===45?oldRound23():''))+
  lab241(n)+supportBook(n)+(typeof listeningLab==='function'?listeningLab(n):'')+(typeof transferPanel2102==='function'?transferPanel2102(n):'')+(end?academyLesson(u):'')+(end&&n!==23&&n!==52&&n!==ch.end?'<details><summary>Мои ответы за урок</summary>'+summary(u)+'</details>':'')+
  promptBox(n)+'<nav><button onclick="go('+(n===1?"'home'":n-1)+')">← '+(n===1?'Обложка':'Назад')+'</button>'+nav+'</nav>'+
  '<div class="subnav"><button onclick="go(\'abc\')">Алфавит</button><button onclick="go(\'dict\')">Словарь</button><button onclick="go(\'review\')">Повторение</button></div>'+bookTools()
}
function extra(id){
 if(id==='stats')return statsBook()
 if(id==='blitz')return blitzPage()
 if(id==='guide')return academyGuide()
 if(id==='work')return workPage()
 if(id==='abc')return alphabetPage()
 if(id==='dict')return dictionaryBook()
 if(id==='review')return (replay?'':bookTools())+reviewII()
 return bookTools()+progressBook()+list241()+chapters.map(c=>'<section class="contentsII"><div class="k">Глава '+c.no+' · Страницы '+c.first+'–'+c.end+'</div><h2>'+c.label+'</h2><p>'+c.sub+'</p>'+nextBtn(c.first,'Открыть главу '+c.no)+units.slice(1).map((t,j)=>{
 let a=starts[j+1],b=starts[j+2]-1
 if(a<c.first||a>c.end)return ''
 const opened=state.step>=a&&state.step<=b
 return '<details '+(opened?'open':'')+'><summary>'+(j+1)+' · '+t+'<small>Стр. '+a+'–'+b+(opened?' · Здесь остановились':'')+'</small></summary>'+title.slice(a,b+1).map((_,k)=>entry(a+k)).join('')+'</details>'
 }).join('')+'</section>').join('')+'<div class="actions"><button onclick="go(\'abc\')">Алфавит</button><button onclick="go(\'dict\')">Словарь</button><button onclick="go(\'review\')">Повторение</button></div>'
}
function practice(){
if(!state.seenPages[7])return '<p>После чтения на странице 7 здесь появится первая устная проба.</p>'
let deck=[['Прочитайте учебное имя Mima. Какой слог идёт вторым?','/mi.ma/. Второй слог — /ma/. Начните его с сомкнутых губ.','Mima']]
if(state.seenPages[11])deck.push(['Прочитайте имя Lima и поменяйте слоги местами.','/li.ma/ → /ma.li/. Гласные и согласные переехали парами.','Lima'])
if(state.seenPages[14])deck.push(['Как написать «Он читает»?','Il lit. В начале местоимения — заглавная I. Конечная t в глаголе сохраняется.','Il lit.'])
if(state.seenPages[19])deck.push(['Как сказать «Он говорит»? Затем замените «он» именем Лила.','Il parle. → Lila parle. Заменили только того, кто говорит.','Il parle. Lila parle.'])
return !state.seenPages[5]?'<p>Для первой пробы откройте разбор ami на странице 5.</p>':deck.map(([q,a,r])=>'<details><summary>'+q+'</summary><p>'+a+'</p>'+aud(r,'Слушать')+'</details>').join('')
}
function mark(n,v){rememberII(n,v===keys[n],state.aid[n]||state.first[n]!==undefined&&state.first[n]!==keys[n]);if(!(n in state.first))state.first[n]=v;state.done[n]=v;save()}
function listenPage(n){
if(state.listens[n]==null){state.listens[n]=Math.floor(Math.random()*listen[n].length);save()}
let g=state.listens[n],done=state.done[n]
return '<p>'+(n===12?'Послушайте имя. Выберите его первую букву. Вторая часть у обоих имён одинаковая.':'Запишите услышанное предложение. Если нужно, прослушайте ещё раз.')+'</p>'+board('<div class="badge">Аудирование · без текста</div><div class="actions"><button class="audio" onclick="hear('+n+',this)">▷　Прослушать</button><button onclick="another('+n+')">Другой пример</button></div><div id="ear" role="status">'+(state.heard[n]?'Можно ответить.':'Сначала дослушайте запись.')+'</div><div id="listentry" '+(!state.heard[n]?'hidden':'')+'>'+(n===12?'<div class="actions"><button class="soft" onclick="guess(0)">M</button><button class="soft" onclick="guess(1)">L</button></div>'+(done===undefined?'':'<div class="note '+(done?'ok':'wrong')+'">'+(done?'Верно. Вы услышали '+listen[n][g]+'.':'Сравните начало. Для /m/ губы смыкаются, для /l/ работает язык. Снова послушайте имя.')+'</div>'):writing(n))+'</div>')+'<small>Звучит отдельный синтезированный дубль. Если запись звучит неясно, оставьте задание без ответа. Микрофон не нужен.</small>'
}

function guess(i){mark(12,i===state.listens[12]);render(false)}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
function expected(n){return n===21?listen[n][state.listens[n]]:writes[n][1]}
function assess(s,e){
if(/\.(?=[A-Za-z])|\s+\./.test(s))return 'Точку поставьте сразу после глагола, пробел — после точки.'
let norm=x=>x.trim().replace(/\s+/g,' ').replace(/\s+\./g,'.').replace(/\.(?=[A-Za-z])/g,'. ')
let a=norm(s),b=norm(e)
if(a===b)return 'Верно. '+b+' Сначала назван человек, затем действие.'
if(!a)return 'Сначала напишите ответ.'
if(/[а-яё]/i.test(a))return 'Здесь нужны латинские буквы. Вы можете открыть клавиатуру под полем.'
if(a.toLowerCase()===b.toLowerCase())return 'Слова верны. Начните каждое имя с заглавной буквы, действие пишите со строчной.'
let raw=x=>x.toLowerCase().replace(/[.?!,]/g,'').split(' '),x=raw(a),y=raw(b)
if(x.join(' ')===y.join(' '))return 'Слова в нужном порядке. Проверьте точки в конце предложений и заглавные буквы.'
let j=y.findIndex((v,k)=>v!==x[k]);if(j<0)return 'После нужных слов осталось что-то лишнее.'
let lead=j>1?'Первая пара слов верна. Проверьте вторую. ':''
if(j%2===0)return lead+(['parle','lit'].includes(x[j])?'Сначала укажите, кто действует. Глагол идёт следом.':'Уточните имя. Оно начинается со звука '+(y[j][0]==='m'?'/m/ — губы смыкаются.':'/l/ — кончик языка вверху.') )
if(x[j]==='li'&&y[j]==='lit')return lead+'Вы записали то, что слышно. В форме «читает» на конце нужна ещё одна буква — t.'
if(x[j]==='parl'&&y[j]==='parle')return lead+'В форме «говорит» после l пишется e. Отдельного слога она здесь не даёт.'
return lead+'Имя подходит. '+(y[j]==='lit'?'Нужна форма «читает». Вспомните слово со звуком /i/.':'Нужна форма «говорит». Вспомните начало /pa/.')
}
function writing(n){
let q=writes[n],ok=state.done[n],a=state.text[n]||''
return '<form onsubmit="checkText(screen);return false"><label for="written">'+(q?'<b>'+q[0]+'</b>':'Ваш ответ')+'</label><input id="written" class="scribble" autocapitalize="sentences" autocomplete="off" spellcheck="false" maxlength="90" lang="fr" value="'+esc(a)+'" oninput="draftText(this.value)"><details><summary>Латинские буквы для ввода</summary><div class="kb">'+[...(n===15?'ailmt':'aeilmprt'),' ','.','←'].map(x=>'<button type="button" onclick="typeKey(\''+x+'\')">'+(x===' '?'Пробел':x)+'</button>').join('')+'</div></details><div class="actions"><button class="btn">Проверить</button><button type="button" onclick="showKey()">Показать образец</button></div><div id="result" aria-live="polite">'+(ok==null?'':reply(n,a))+'</div></form>'
}
function draftText(s){
 if(state.done[screen]!==undefined){
  const fwd=document.querySelector('main nav button:last-child')
  if(fwd){fwd.className='link';fwd.textContent='Пропустить →'}
 }
 state.text[screen]=s;delete state.done[screen];$('result').innerHTML='';save()}
function typeKey(k){insertII('written',k)}
function reply(n,a){return '<div class="note '+(state.done[n]?'ok':'wrong')+'">'+assess(a,expected(n))+'</div>'+(state.done[n]?aud(expected(n),'Сверить звучание'):'')}
function checkText(n){let a=$('written').value,position=inputPosition($('written'))
 if(!a.trim()){$('result').textContent='Сначала введите ответ.';answerFocus('result',position);return}
 state.text[n]=a;if(!assess(a,expected(n)).startsWith('Верно.'))mistake23(n,a);mark(n,assess(a,expected(n)).startsWith('Верно.'));render(false);answerFocus('result',state.done[n]?null:position)}
function showKey(){if(state.done[screen]!==true){state.aid[screen]=true;rememberII(screen,false)}save();$('result').innerHTML='<div class="aside">Сравните с образцом <b class="fr">'+expected(screen)+'</b>. Затем закройте его и напишите самостоятельно.</div><button type="button" onclick="document.getElementById(\'result\').textContent=\'\'">Скрыть</button>'}
const pathGraph={payload:{start:0,edges:[],transitions:[]}}
for(let i=0;i<4;i++)for(let j of [1,2]){pathGraph.payload.edges.push({start:i,end:i^j,edgeId:j});pathGraph.payload.transitions.push({start:i,end:i^j})}
let path=state.path||[]
function flipWord(j){path.push(j);if(path.length>=24){let i=branch(pathGraph,path);path=[1,2].filter(k=>k&i)}state.path=path;save();$('studio').innerHTML=studio(j)}
function studio(j){
let i=branch(pathGraph,path),a=i&1?'Lila':'Mila',b=i&2?'parle':'lit'
return '<div class="grid2"><div class="cell"><b>Кто?</b><span class="fr '+(j===1?'changed':'')+'">'+a+'</span><button onclick="flipWord(1)">Сменить имя</button></div><div class="cell"><b>Что делает?</b><span class="fr '+(j===2?'changed':'')+'">'+b+'.</span><button onclick="flipWord(2)">Сменить действие</button></div></div>'+(j?'<p class="center">Было · '+((i^j)&1?'Lila':'Mila')+' '+((i^j)&2?'parle':'lit')+'.</p>':'')+'<div class="display fr"><span class="'+(j===1?'changed':'')+'">'+a+'</span> <span class="'+(j===2?'changed':'')+'">'+b+'</span>.</div><p class="center">'+(i&1?'Лила':'Мила')+(i&2?' говорит.':' читает.')+'</p><div class="center">'+aud(a+' '+b+'.','Послушать фразу')+'<button onclick="path=[];state.path=[];save();render(false)">Вернуть Mila lit.</button>'+'</div><div class="aside">'+(j===1?'Изменилось имя. Мы по-прежнему говорим об одном человеке, поэтому форма глагола осталась прежней.':j===2?'Имя осталось на месте. Другой глагол сообщает, что теперь делает тот же человек.':'Выберите, какую часть сообщения изменить. Подчёркивание покажет замену.')+'</div>'
}
function more(n){
switch(n){
case 8:return '<p>Прочитайте это имя без подсказки. Заглавная M звучит здесь так же, как строчная m. Сначала прочитайте имя целиком. Затем откройте вопрос.</p><div class="display fr">Mimi</div>'+(!state.shown[8]?revealBtn(8,'Открыть вопрос'):choice('Сколько слогов в этом имени?',['Один','Два','Три'],1,['Вторая половина имени повторяет первую. Соедините m и i ещё раз.','/mi.mi/. Два гласных, два слога. Произнесите их слитно.','Проверьте, не добавили ли вы гласный из имени буквы M. В слове только два i.'])+(state.done[8]!==undefined?aud('Mimi','Сравнить с образцом'):'')+'<p>В следующем уроке изменим всего один согласный. Получится другое имя.</p>')
case 9:return '<p>Вы уже видели букву L в паре la и là. Теперь разберём, как произнести оба слова.</p>'+pair(['L l','ɛl','Имя буквы','L'],['la','la','Слог с /l/','la'])+'<h2>Что делает язык?</h2><p>Слегка приоткройте рот. Кончиком языка коснитесь бугорков сразу за верхними зубами. Включите голос. Воздух идёт по бокам языка. Теперь опустите кончик языка и откройте рот для /a/.</p>'+board('<div class="display fr">l + a → la</div><p class="center phon">/l/ + /a/ → /la/</p>'+aud('la','Слушать la')+' '+aud('là','Слушать là'))+'<p>Во французском старайтесь сохранять похожее положение языка и перед a, и перед i. Не делайте /l/ таким твёрдым, как в русском «лак», или таким мягким, как в «липа».</p><div class="note">La — короткое служебное слово перед названием предмета, артикль. Là указывает на место. На слух в отдельности эти слова не различить.</div>'
case 10:return '<p>У двух букв может быть один и тот же состав, но разный порядок. Начните слева и соедините звуки без паузы.</p>'+pair(['li','li','Учебный слог','lit'],['il','il','Он','il'])+'<p>В li сначала работает кончик языка. В il сначала звучит гласный. Слово il может заменить имя человека мужского пола. Такое слово называют местоимением.</p>'+choice('В каком случае язык касается бугорков за верхними зубами в конце?',['il','li'],0,['Верно, /l/ завершает il.','Здесь /l/ звучит первым. Поменяйте звуки местами.'])+'<h2>Узнаёте первый слог?</h2>'+board('<div class="display fr">Mi + la → Mila</div><p>Мила. Сначала сомкнуты губы для /m/, позже язык поднимается для /l/. Обе гласные сохраняют ясное звучание.</p>'+aud('Mila','Произнести имя'))
case 11:return '<p>Прочитайте второе имя самостоятельно. Какое движение в начале нужно изменить?</p><div class="display fr">Mila　Lila</div>'+choice('Как начать второе имя?',['Сомкнуть губы','Поднять кончик языка'],1,['Так начинается Mila. Во втором имени первой стоит L.','Lila /li.la/ — Лила. Начните с /l/. Гласные в обоих именах остались прежними.'])+(state.done[11]!=null?pair(['Mila','mi.la','Мила','Mila'],['Lila','li.la','Лила','Lila']):'')
case 12:case 21:return listenPage(n)
case 13:return '<p>В названии буквы T /te/ слышны два звука. Знак /e/ обозначает гласный. Для нашего слога возьмём только первый звук /t/.</p><div class="actions">'+aud('T','Имя T')+'</div><p>Коснитесь передней частью языка внутренней стороны верхних зубов. На мгновение перекройте воздух и отпустите его без голоса. Сразу перейдите к /a/. Получится ta.</p>'+pair(['ta','ta','Тренировочный слог','ta'],['li<span class="silent">t</span>','li','Читает','lit'])+'<p>В форме lit конечная t не произносится. В письменной форме глагола она остаётся. В этом примере <b>глагол</b> называет действие. С его помощью можно также описать состояние человека или сказать, где он находится. Поэтому вопрос «что делает?» поможет сегодня, а позже мы разберём и другие случаи. Сравните «читать» и «читает». В lit («читает») буква t — окончание. Здесь оно видно на письме, хотя на слух его не различить. Не переносите это наблюдение на все слова с t в конце.</p>'+choice('Сколько звуков вы слышите в lit?',['Три','Два'],1,['Букв три, но t здесь молчит. Посчитайте /l/ и /i/.','Слышны /l/ и /i/. Слово заканчивается на гласный звук.'])
case 14:return '<p>У нас есть имя и действие. Составим из них первое сообщение.</p>'+pair(['Mila','mi.la','Кто?','Mila'],['lit','li','Что делает?','lit'])+board('<div class="display fr">Mila lit.</div><div class="center">Мила читает.　'+aud('Mila lit.','Слушать')+'</div>')+'<p>Начните имя с заглавной буквы. Между словами оставьте пробел, в конце поставьте точку. Голосом произнесите всё вместе. Несколько слов, произнесённых вместе под одним ударением, образуют ритмическую группу. В нашем примере ударение падает на последний слог всей группы — lit. Слегка удлините его, сохраняя ясные гласные в Mila.</p><p>Вспомните имена Mila — Мила и Lila — Лила. Оба можно поставить перед lit. Меняется имя, действие остаётся тем же.</p><h2>Если речь идёт о мужчине</h2><p>По-русски «Он читает». Поставьте знакомое il перед lit. В начале предложения i становится заглавной I. В некоторых шрифтах её легко спутать со строчной l.</p>'+board('<div class="display fr">Il lit.</div><div class="center phon">/il li/</div>'+aud('Il lit.','Слушать фразу')+'<p>Две l по разные стороны пробела могут звучать как один непрерывный /l/. Не вставляйте между ними гласный или паузу.</p>')
case 15:case 20:case 22:return '<p>'+(n===22?'Напишите два предложения подряд. Разделите их точкой и пробелом. Попробуйте обойтись без словаря.':'Напишите по-французски. Если у вас русская клавиатура, под полем есть нужные буквы.')+'</p>'+board(writing(n))+'<small>Черновик сохраняется в этом браузере при доступном локальном хранилище.</small>'
case 16:return '<p>Вслушайтесь в два примера. В первом тренировочный слог, во втором — глагол. В обоих случаях слышно /li/.</p>'+pair(['li','li','Слог','lit'],['lit','li','Читает','lit'])+choice('Вы слышите только /li/. Как узнать, нужно ли писать t?',['Проверить длину гласного','Послушать громче','Уточнить, что имеется в виду'],2,['Здесь длина не указывает на букву t.','Конечная t не произносится даже при повышении громкости.','Если требуется форма «читает», напишите lit. Для слога достаточно li. Разницу даёт смысл задания.'])
case 17:return '<p>Начните с /m/. Губы сомкнуты, голос звучит, воздух выходит через нос. Сохраните положение губ, остановите голос и на мгновение задержите воздух. Затем разомкните губы, выпуская воздух через рот. Получится /p/.</p>'+pair(['ma','ma','Голос с начала','ma'],['pa','pa','Смычка без голоса','pas'])+'<div class="actions">'+aud('P','Имя P')+'</div><p>Название P — /pe/. В слоге pa после согласного сразу звучит /a/. Легко коснитесь пальцами горла. На /m/ чувствуется вибрация, при подготовке /p/ её нет.</p>'+choice('Что у /m/ и /p/ общего?',['Губы смыкаются','Голос звучит с самого начала'],0,['Разница возникает в работе голоса и в том, как выходит воздух.','Попробуйте удерживать /m/. Перед /p/ голос выключается.'])
case 18:return '<p>Новое действие — «говорит». Послушайте слово целиком, затем разберите его по частям.</p>'+board('<div class="display fr">pa<span class="clue">r</span>l<span class="silent">e</span></div><div class="center phon">/paʁl/　'+aud('parle','Слушать')+'</div>')+'<h2>Где образуется /ʁ/?</h2><p>В нашем образце r обозначает /ʁ/. Расслабьте кончик языка у нижних зубов. Слегка приблизьте заднюю часть языка к мягкому нёбу, словно оставляете воздуху узкий проход. Не напрягайте горло и не пытайтесь добиваться сильной вибрации.</p><div class="aside">После /pa/ переместите внимание к задней части языка для /ʁ/. Затем поднимите кончик языка для /l/. Между согласными гласного нет.</div><p>В этом произношении конечная e молчит. Слышен только один гласный /a/, поэтому слог один. В других вариантах речи конечная e может звучать.</p><details><summary>Если трудно соединить /ʁ/ и /l/</summary><p>Сначала послушайте всё слово и найдите /a/. Затем медленно соедините /aʁ/ с /l/. Верните начальный /p/. Разбирать смысл фразы можно, пока вы ещё отрабатываете произношение.</p></details>'
case 19:return '<p>Исходная фраза — «Мила читает». Поменяйте действие, затем имя. Обратите внимание на часть предложения, которая осталась прежней.</p>'+board('<div id="studio" aria-live="polite">'+studio(0)+'</div>')+'<h2>Почему глагол остаётся тем же?</h2><p>Мы говорим об одном человеке со стороны. В грамматике это третье лицо единственного числа. И Мила, и Лила подходят под это описание. Имя можно заменить, сохранив форму глагола.</p><p>В Mila parle последним произнесённым слогом будет всё слово parle. Конечная e не создаёт добавочного слога в нашем образце.</p>'
case 23:return freeTask()+'<div id="pair23">'+pair23()+'</div><p>Первая глава ведёт от знака A до предложений о двух людях. Ниже видны именно ваши ответы. Произношение вы сравниваете с образцом самостоятельно.</p>'+board('<b>Проверено заданий · '+tasks.filter(i=>i<=23&&i in state.done).length+' из '+tasks.filter(i=>i<=23).length+'</b><p>В слуховых заданиях использована синтетическая речь. Нажатие на кнопку прослушивания не считается ответом.</p><button class="soft" onclick="newProbe()">Новая проба без образца</button>')+units.slice(1,5).map((t,j)=>'<h2>'+t+'</h2>'+summary(j+1)).join('')+'<p>На следующем занятии сначала попробуйте написать две фразы по памяти. Затем вернитесь к нужному разбору. Во второй главе вы назовёте предметы, разберёте род и артикли и уточните, что читает Мила.</p>'
}}
function freeTask(){
let t=state.text.free||''
return board('<div class="badge">Конструктор фраз</div><h2>Что вы хотите сообщить?</h2><p>Выберите сами, о ком вы расскажете — о Миле или о Лиле. Напишите по-французски, что она делает. Используйте любое из двух изученных действий. После проверки измените только имя.</p><form onsubmit="freeCheck();return false"><label for="own">Ваше предложение</label><input class="scribble" lang="fr" id="own" value="'+esc(t)+'" autocomplete="off" maxlength="70" oninput="freeDraft()"><details><summary>Латинские буквы для ввода</summary><div class="kb">'+[...'aeilmprt',' ','.','←'].map(x=>'<button type="button" onclick="freeKey(\''+x+'\')">'+(x===' '?'Пробел':x)+'</button>').join('')+'</div></details><div class="actions"><button class="btn">Проверить фразу</button><button type="button" onclick="restartFree()">Сначала</button></div></form><div id="freeOut" aria-live="polite">'+(state.freeMessage?freeFeedback():'')+'</div>')
}
function freeDraft(){
 state.text.free=$('own').value
 if(state.pair23){delete state.pair23;$('pair23').innerHTML=pair23()}
 state.freeMessage='';$('freeOut').textContent='';save()}
function freeKey(k){insertII('own',k)}
function restartFree(){state.origin=null;delete state.pair23;state.freeOK=false;state.pairRetry=false;$('own').value='';freeDraft();$('pair23').innerHTML=pair23();$('own').focus()}
function freeFeedback(){return '<div class="note '+(state.freeOK?'ok':'wrong')+'">'+esc(state.freeMessage)+'</div>'+(state.freeOK?aud(state.lastFree,'Послушать предложение'):'')}
function freeCheck(){
let s=$('own').value.trim().replace(/\s+/g,' ').replace(/ \./g,'.'),m=s.match(/^(Mila|Lila) (lit|parle)\.$/)
if(state.pair23&&s===state.pair23[1]){$('freeOut').textContent='Обе фразы уже проверены. Для новой пары нажмите «Сначала».';return}
state.freeOK=false
if(!m){
state.freeMessage=/^(mila|lila) (lit|parle)\.?$/i.test(s)?'Слова подходят. Начните имя с заглавной буквы, глагол — со строчной, поставьте точку.':/^(Mila|Lila) (li|parl)\.?$/i.test(s)?'Проверьте последнюю букву глагола. В обоих изученных словах она не слышна.':'Здесь проверяется только модель из двух слов. Напишите сначала одно из двух имён, затем действие «читает» или «говорит».'
}else if(state.origin&&state.origin[2]!==m[2])state.freeMessage='Фраза возможна, но поменялось действие. Верните действие из первой фразы и измените только имя.'
else if(state.origin&&state.origin[1]===m[1])state.freeMessage='Вы повторили исходное сообщение. Сохраните действие и выберите другое имя.'
else{
state.freeOK=true;state.lastFree=s
state.freeMessage=s+' — '+(m[1]==='Lila'?'Лила':'Мила')+(m[2]==='lit'?' читает.':' говорит.')+(state.origin?' Вы сменили имя и сохранили действие. Сравните с первой строкой — '+state.origin[0]:' Теперь замените только имя и проверьте ещё раз.')
if(state.origin){state.pair23=[state.origin[0],s];rememberII(23,true,!!state.pairRetry)}
state.origin=state.origin?null:Array.from(m)
}
if(!state.freeOK&&s){state.pairRetry=true;rememberII(23,false);mistake23(23,s)}
save();$('freeOut').innerHTML=freeFeedback();if($('pair23'))$('pair23').innerHTML=pair23()
}

function storeVariant(n){
 if(![12,21].includes(n))return
 state.variants=state.variants||{}
 let record={}
 for(let k of ['first','text','done','aid','heard'])if(state[k][n]!=null)record[k]=state[k][n]
 state.variants[n+':'+state.listens[n]]=record
}
function another(n){
 halt();storeVariant(n)
 state.listens[n]=(state.listens[n]+1)%listen[n].length
 let entry=state.variants[n+':'+state.listens[n]]||{}
 for(let k of ['first','done','aid','heard','text']){delete state[k][n];if(k in entry)state[k][n]=entry[k]}
 delete state.heard[n];save();render(false)
}
function copyFile(){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({format:'baza.fr.N.v2',data:state})],{type:'application/json'}))
 link.download='BAZA-FR-'+new Date().toISOString().slice(0,10)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),6000)
}
function clean(v){
 if(!v||!Number.isInteger(v.step)||v.step<0||v.step>last24||!v.done)throw Error()
 const out={step:v.step,choice:[0,1,2].includes(v.choice)?v.choice:0,draft:typeof v.draft==='string'&&/^(?!.*(.).*\1)[aim]{0,3}$/.test(v.draft)?v.draft:'',theme:v.theme==='dark'?'dark':'light',slow:v.slow===true,path:Array.isArray(v.path)?v.path.filter(i=>i===1||i===2).slice(-24):[]}
 for(let k of ['first','done','text','aid','heard','shown','seenPages','listens']){
  out[k]={}
  for(let i of [...Array.from({length:last24},(_,j)=>j+1),'free','review']){
   let x=v[k]?.[i]
   if(k==='text'?typeof x==='string'&&x.length<=160:k==='listens'?Number.isInteger(x)&&x>=0&&x<(i===12?2:4):['first','done'].includes(k)?typeof x==='boolean'||[0,1,2].includes(x)||typeof x==='string'&&/^[aim]{3}$/.test(x):typeof x==='boolean')out[k][i]=x
  }
 }
 out.variants={}
 for(let i of [12,21])for(let j=0;j<(i===12?2:4);j++){
 let ref=i+':'+j,z=v.variants?.[ref];if(!z)continue
 let rec=out.variants[ref]={}
 for(let k of ['first','done','aid','heard'])if(typeof z[k]==='boolean')rec[k]=z[k]
 if(typeof z.text==='string')rec.text=z.text.slice(0,90)
 }
 cleanII(v,out);load23(v,out);loadEdition(v,out);return out
}
async function importFile(el){
 let f=el.files[0];if(!f)return
 try{
 if(f.size>4000000)throw Error()
 let x=JSON.parse(await f.text());if(!['baza.fr.N.v1','baza.fr.N.v2'].includes(x.format))throw Error()
 let incoming=clean(x.data)
 if(!confirm('Восстановить книгу со страницы '+incoming.step+'? Это заменит текущий прогресс всех глав. Сначала сохраните нужную копию.'))return
 localStorage.setItem(key,JSON.stringify(incoming));location.reload()
 }catch(e){msg('Не удалось восстановить копию. Проверьте файл и доступ к памяти браузера.')}finally{el.value=''}
}
if(location.protocol==='file:')$('offlineN').textContent='Локальный просмотр · прогресс сайта хранится отдельно.'
else if('serviceWorker' in navigator){
 ;(()=>{
 'use strict'
 const sw=navigator.serviceWorker, line=$('offlineN'), edition='v2.11.1'
 let initial=sw.controller
 let registration, watching, timer, port, serial=0, fresh=false, checking=false, manual=false
 let count=0, total=0, failureText=""
 const stop=()=>{
  clearTimeout(timer)
  if(port){port.close();port=null}
  serial++
  checking=false
 }
 const freshCopy=()=>{
  if(fresh)return
  stop();fresh=true
  line.innerHTML='Обновление готово. <button class="link" onclick="location.reload()">Открыть заново</button>'
 }
 function show(text,retry=false){
  if(fresh)return
  stop()
  line.textContent=text+' '
  const b=document.createElement('button')
  b.className='link'
  b.textContent=retry?'Повторить попытку':'Проверить обновление'
  b.onclick=()=>startCheck(!retry)
  line.append(b)
 }
 function pending(text){
  if(fresh)return
  line.textContent=text
  clearTimeout(timer)
  timer=setTimeout(()=>{
   show('За 40 секунд не получено новых данных. Проверьте подключение и свободное место.',true)
  },40000)
 }
 const failed=()=>show('Офлайн-копия не подтверждена. Проверьте подключение и свободное место.',true)
 function checkOffline2111(active){
  if(!active){failed();return}
  if(!initial&&active.state==='activated')initial=active
  stop();checking=true
  const ticket=serial, ch=new MessageChannel()
  pending('Проверяем офлайн-копию…')
  port=ch.port1
  port.onmessage=({data})=>{
   if(ticket!==serial||fresh)return
   if(data?.type==='PAGES_REPAIR'){
    pending('Восстанавливаем офлайн-копию. Проверено файлов — '+data.checked+' из '+data.total+'.')
    return
   }
   if(data?.build!==edition){
    freshCopy();return
   }
   if(data.complete){
    show((manual?'Новых версий не найдено. ':'')+'Все 30 глав и звук доступны офлайн.')
   }else{
    show('Офлайн-копия неполная. Доступно файлов — '+data.ready+' из '+data.total+'. '+(data.detail||'Проверьте подключение и свободное место.'),true)
   }
  }
  try{active.postMessage({type:'PAGES_STATUS',repair:true,progress:true},[ch.port2])}catch{failed()}
 }
 function follow(worker){
  if(!worker||fresh)return
  if(watching===worker&&checking)return
  stop();checking=true;watching=worker
  const ticket=serial
  const changed=()=>{
   if(ticket!==serial||fresh)return
   if(worker.state==='redundant'){
    watching=null
    show(failureText||(initial?'Обновление не установлено. Предыдущая версия остаётся открытой.':'Не удалось загрузить и проверить все файлы. Проверьте подключение и свободное место.'),true)
   }else if(worker.state==='activated'){
    watching=null
    if(initial&&worker!==initial)freshCopy()
    else checkOffline2111(worker)
   }else if(worker.state==='installing'){
    pending(total?'Проверено и сохранено файлов — '+count+' из '+total+'.':'Загружаем и проверяем файлы учебника…')
   }else pending('Завершаем установку офлайн-копии…')
  }
  worker.addEventListener('statechange',changed)
  changed()
 }
 sw.addEventListener('controllerchange',()=>{
  if(initial&&sw.controller&&sw.controller!==initial)freshCopy()
 })
 sw.addEventListener('message',({data,source})=>{
  if(fresh||!source||source.scriptURL!==new URL('./sw.js',location.href).href)return
  if(data?.type==='PAGES_RETRY'&&data.build===edition&&checking&&(!watching||watching===source)){
   pending('Повторная загрузка файла '+String(data.path).slice(0,100)+' · попытка '+data.attempt+' из 2.')
   return
  }
  if(data?.type==='PAGES_INSTALL_ERROR'&&data.build===edition){
   if(watching&&source!==watching)return
   if(registration?.installing&&source!==registration.installing)return
   if(registration?.active===source)return
   failureText='Офлайн-копия пока не готова. '+String(data.detail||'').slice(0,180)
   if(initial)failureText+=' Сохранённая версия не изменена.'
   watching=null
   show(failureText,true)
   return
  }
  if(data?.type!=='PAGES_PROGRESS'||source?.state!=='installing')return
  if(registration?.installing&&source!==registration.installing)return
  if(watching&&watching!==source)return
  if(watching===source&&data.ready<=count)return
  count=data.ready;total=data.total
  if(watching!==source||!checking)follow(source)
  else pending('Проверено и сохранено файлов — '+count+' из '+total+'.')
 })
 function observe(reg){
  if(reg===registration)return
  registration=reg
  reg.addEventListener('updatefound',()=>{
   if(reg!==registration||!reg.installing||fresh)return
   if(reg.installing!==watching){count=0;total=0;failureText=''}
   follow(reg.installing)
  })
 }
 async function startCheck(update){
  if(fresh)return
  stop();checking=true;manual=update;watching=null;count=0;total=0;failureText=''
  const ticket=serial
  pending(update?'Проверяем обновления…':'Проверяем офлайн-копию…')
  try{
   let reg=registration
   if(!reg||(!reg.active&&!reg.installing&&!reg.waiting)){
    reg=await sw.register('./sw.js',{updateViaCache:'none'})
    observe(reg)
   }else if(!reg.installing&&!reg.waiting){
    await reg.update()
   }
   if(ticket!==serial||fresh)return
   const worker=reg.installing||reg.waiting||(reg.active?.state==='activating'?reg.active:null)
   if(worker){follow(worker);return}
   if(initial&&reg.active&&reg.active!==initial){freshCopy();return}
   checkOffline2111(reg.active)
  }catch{
   if(ticket!==serial||fresh)return
   show(update?'Не удалось проверить обновление. Проверьте подключение к сети.':'Не удалось подтвердить офлайн-копию. Проверьте подключение к сети.',true)
  }
 }
 startCheck(false)
 })()
}else $('offlineN').textContent='Для автономной работы откройте сайт в обычном браузере.'

prepareII();save()

const panel=document.getElementById('pal'),colors=document.getElementById('colors')
function togglePal(){panel.hidden=!panel.hidden;colors.setAttribute('aria-expanded',String(!panel.hidden));if(panel.hidden)colors.focus({preventScroll:true});else panel.querySelector('[aria-pressed=true]').focus({preventScroll:true})}
function palette(i){state.palette=i;save();document.documentElement.dataset.pal=i;panel.querySelectorAll('.sw').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));try{localStorage.setItem('bazaN01color',i)}catch(e){}}
document.addEventListener('click',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!colors.contains(e.target))togglePal()})
document.addEventListener('focusin',e=>{if(e.target.matches('.scribble'))editedInputs.add(e.target)})
document.addEventListener('pointerdown',e=>{
 const group=e.target.closest('.kb button')?.closest('form,.writing23')
 if(group&&group.querySelector('.scribble')===document.activeElement)e.preventDefault()
})
document.addEventListener('submit',e=>{
 const el=e.target.querySelector('#own')
 if(el&&$('freeOut')?.querySelector('.wrong'))answerFocus('freeOut',inputPosition(el))
})
document.addEventListener('keydown',e=>{if(!panel.hidden&&e.key==='Escape')togglePal()})
let initial=Number.isInteger(state.palette)?state.palette:0;if(!Number.isInteger(state.palette))try{initial=Number(localStorage.getItem('bazaN01color'))}catch(e){}
palette([1,2].includes(initial)?initial:0)
