'use strict';
// Учебная попытка хранится отдельно от повторения. Время берём с локального устройства.
function dueDay(offset=0){
 const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);return BAZA_CORE.day(d)
}
function rememberII(n,ok,assisted=false,ix=-1){
 if(!drillsII[n])return
 const day=dueDay(),prev=state.plan[n]
 const missed=new Set(prev?.missed||[])
 if(ix>=0){
  if(!ok||assisted)missed.add(ix)
  else missed.delete(ix)
 }
 if(missed.size)assisted=true
 if(ok&&!assisted&&prev?.due>day&&!prev.missed?.length)return
 const level=ok&&!assisted?Math.min((prev?.level||0)+1,4):0
 state.plan[n]={level,due:dueDay([0,1,3,7,14][level]),ix:prev?.ix??-1,missed:[...missed]}
}
function dueList(){
 return Object.keys(state.plan).map(Number).filter(n=>state.plan[n].due<=dueDay()).sort((x,y)=>state.plan[x].due.localeCompare(state.plan[y].due)||x-y)
}
function prepareII(){
 state.plan??={};state.rounds??={}
 for(const n of Object.keys(warmups))if(state.done[n]!=null&&!state.plan[n])rememberII(n,state.done[n]===keys[n],state.aid[n]||state.first[n]!==keys[n])
}
function cleanII(v,out){
 out.rounds={};out.plan={}
 for(const n of Object.keys(drillsII)){
  const plan=v.plan?.[n],list=drillsII[n]
  if(plan&&Number.isInteger(plan.level)&&plan.level>=0&&plan.level<=4&&/^\d{4}-\d\d-\d\d$/.test(plan.due))
   out.plan[n]={level:plan.level,due:plan.due,ix:Number.isInteger(plan.ix)&&plan.ix>=0&&plan.ix<list.length?plan.ix:-1,missed:Array.isArray(plan.missed)?[...new Set(plan.missed.filter(i=>Number.isInteger(i)&&i>=0&&i<list.length))]:[]}
  const z=v.rounds?.[n]
  if(!itemsII[n]||!z||!Array.isArray(z.order)||z.order.length!==list.length||new Set(z.order).size!==list.length||!z.order.every(x=>Number.isInteger(x)&&x>=0&&x<list.length)||!Number.isInteger(z.at)||z.at<0||z.at>=list.length)continue
  const row=out.rounds[n]={order:z.order,at:z.at,rows:[]}
  for(const i of z.order){
   const entry=z.rows?.[i]||{},obj=row.rows[i]={}
   for(const k of ['heard','aid','ok','first'])if(typeof entry[k]==='boolean')obj[k]=entry[k]
   if(typeof entry.text==='string')obj.text=entry.text.slice(0,130)
  }
 }
 if(Array.isArray(v.origin)&&typeof v.origin[0]==='string'&&/^(Mila|Lila) (lit|parle)\.$/.test(v.origin[0]))out.origin=Array.from(v.origin[0].match(/^(Mila|Lila) (lit|parle)\.$/))
 out.ownII=typeof v.ownII==='string'?v.ownII.slice(0,190):''
 if(Number.isInteger(v.turnII)&&v.turnII>=0&&v.turnII<=1)out.turnII=v.turnII
}
function shuffleII(a){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function makeRound(n){
 const idx=itemsII[n].map((v,j)=>j)
 return {order:[28,33,37,39,45,49,51].includes(n)?shuffleII(idx):idx,rows:idx.map(()=>({})),at:0}
}
let replay=null
function queryII(){
 if(screen==='review')return replay
 const n=screen,r=state.rounds[n]??=makeRound(n),i=r.order[r.at]
 return {n,i,e:r.rows[i],item:itemsII[n][i],r}
}
function normII(s){
 return s.normalize('NFC').trim().replace(/\s+/g,' ').replace(/\s*\?$/,' ?')
}
function adviceII(t,v){
 const x=normII(v),y=t.ans
 if(t.noun){
  const gender=['le','un'].includes(y)?['le','un']:['la','une']
  if(!gender.includes(x))return 'Сначала проверьте род слова '+t.noun+'. '+t.why
  return 'Род подобран верно. Теперь подумайте, может ли собеседник выделить нужный предмет. '+t.why
 }
 if(t.opts)return t.why
 if(/[а-яё]/i.test(x))return 'Сейчас в ответе есть кириллица. Откройте клавиатуру под полем и замените похожие буквы.'
 if(x.toLowerCase()===y.toLowerCase())return 'Слова верны. Проверьте заглавные буквы. Имя и первое слово предложения пишутся с заглавной буквы.'
 if(x.normalize('NFD').replace(/[\u0300-\u036f]/g,'')===y.normalize('NFD').replace(/[\u0300-\u036f]/g,''))return 'Почти. Сравните знак над гласной. '+t.why
 if(x.replace(/[.? !]/g,'')===y.replace(/[.? !]/g,''))return 'Слова подобраны верно. Проверьте пробелы и знак в конце. '+(y.endsWith('?')?'Это вопрос.':y.endsWith('.')?'Здесь нужно закончить точкой.':'В этом ответе знак в конце не нужен.')
 if(/\bparle\b/i.test(x)&&y.startsWith('Tu'))return 'В форме с tu нужна ещё одна буква. Она показывает лицо на письме, но не произносится.'
 if(/\bparles\b/i.test(x)&&y.startsWith('Elle'))return 'Форма с -es нужна при tu. Здесь речь о ней. Уберите лишнюю согласную в окончании.'
 if(/\bli\b/i.test(x)&&/\blit\b/.test(y))return 'В слове «читает» после i пишется ещё одна буква. Она не слышна.'
 if(/\bparl\b/i.test(x))return 'Вы записали основу глагола. Добавьте окончание с учётом того, кто говорит.'
 if(y.endsWith('livre.')&&/^(Mila|Lila) lit livre\.$/.test(x))return 'После lit сразу появилось название книги. Перед ним должно стоять маленькое служебное слово.'
 const words=x.split(' '),goal=y.split(' '),diff=goal.findIndex((w,i)=>w!==words[i])
 if(y.endsWith('livre.')&&diff===0)return 'Начните с имени. Для Милы в начале губы смыкаются, для Лилы работает кончик языка.'
 if(y.endsWith('livre.')&&diff===3)return /^livr[.]?$/.test(words[3])?'Первые три слова верны. Вспомните, какая буква остаётся на письме в конце слова «книга».':'Первые три слова верны. Проверьте целиком слово «книга» и точку после него.'
 if(diff>=0&&['le','la','un','une'].includes(goal[diff])){
  const g=['le','un'].includes(goal[diff])
  if(['le','la','un','une'].includes(words[diff]))return (g!==['le','un'].includes(words[diff])?'Проверьте род французского существительного. ':'Род верен. Проверьте, нужен ли определённый артикль. ')+t.why
 }
 if(y.includes(' ')&&words.length>goal.length)return 'Сверьте число слов с заданием. В образце их '+goal.length+'.'
 return t.why
}
function keypadII(n,id='responseII'){
 const chars=n<=23?'aeilmprtu':n<30?'abceiklmpst':n<35?'abceéèêfilprst':n<40?'ilmou':'abceéèêfilmnoprstuv'
 return '<details class="keyII"><summary>Клавиатура и знаки</summary><div class="kb">'+[...chars,' ','.','?','←'].map(c=>'<button type="button" onclick="insertII(\''+id+'\',\''+c+'\')">'+(c===' '?'Пробел':c)+'</button>').join('')+'</div></details>'
}
function insertII(id,c){
 const el=$(id),a=el.selectionStart,b=el.selectionEnd,v=el.value
 if(c!=='←'&&v.length>=el.maxLength&&a===b)return
 let text=c==='←'?'':c
 if(c!=='←'&&(!v.slice(0,a).trim()||/[.?]\s*$/.test(v.slice(0,a)))&&(id==='ownII'||/^[A-Z]/.test(queryII().item.ans)))text=text.toUpperCase()
 el.setRangeText(text,c==='←'&&a===b?Math.max(0,a-1):a,b,'end');el.dispatchEvent(new Event('input'))
}
function showAudioII(btn){
 const z=queryII()
 play('?'+z.item.audio,btn,()=>{
  if(queryII()?.e!==z.e)return
  z.e.heard=true;save();$('readyII').textContent='Можно ответить.';$('answerII').hidden=false
 })
}
function editII(value){
 const {e}=queryII();e.text=value;delete e.ok
 $('feedbackII').innerHTML='';save()
}
function keyII(){
 const z=queryII()
 if(z.e.ok)return
 z.e.aid=true;rememberII(z.n,false,true,z.i);save()
 $('feedbackII').innerHTML='<div class="aside">Образец · <b class="fr">'+z.item.ans+'</b><p>'+z.item.why+'</p><button type="button" onclick="hideII()">Скрыть и попробовать</button></div>'
}
function hideII(){$('feedbackII').innerHTML='';$('responseII')?.focus()}
function verifyII(s){
 const z=queryII(),{n,e,item:t,r}=z
 if(e.ok||(t.audio&&!e.heard)||!s.trim())return
 const ok=normII(s)===normII(t.ans);e.ok=ok;e.text=s
 if(e.first===undefined)e.first=ok&&!e.aid
 if(!r){
  rememberII(n,ok,e.aid||!e.first,z.i)
  state.plan[n].ix=z.i
 }else{
  if(!ok){rememberII(n,false,true,z.i);state.done[n]=false}
  if(ok&&e.first&&!e.aid&&state.plan[n]?.missed)state.plan[n].missed=state.plan[n].missed.filter(x=>x!==z.i)
  if(r.rows.every(x=>x.ok)){
   const independent=r.rows.every(x=>x.first&&!x.aid)
   if(state.first[n]===undefined)state.first[n]=independent
   state.done[n]=true;state.aid[n]=r.rows.some(x=>x.aid)
   rememberII(n,true,!independent)
  }
 }
 save();render(false);$('feedbackII')?.scrollIntoView({block:'nearest'})
}
function exerciseII(){
 const {n,item:t,r,e}=queryII()
 const done=r&&r.rows.every(x=>x.ok)
 const out='<div class="exerciseII">'+(r?'<div class="progressII"><span class="badge">Проба '+(r.at+1)+' из '+r.order.length+'</span><div>'+r.order.map((ix,k)=>'<i class="'+(r.rows[ix].ok?'pastII':k===r.at?'nowII':'')+'"></i>').join('')+'</div></div>':'')+
 '<div class="askII">'+(n===29||n===36?'<div class="fr display" lang="fr">'+t.q+'</div>':t.q)+'</div>'+
 (t.audio?'<div class="actions"><button type="button" class="audio" onclick="showAudioII(this)">▷　Прослушать</button><span id="readyII" role="status">'+(e.heard?'Можно ответить.':'Сначала дослушайте запись.')+'</span></div>':'')+
 '<div id="answerII" '+(t.audio&&!e.heard?'hidden':'')+'>'+
 (t.opts?t.opts.map((x,i)=>'<button type="button" class="choice '+(e.ok===true&&e.text===x?'correct':e.ok===false&&e.text===x?'miss':'')+'" '+(e.ok&&e.text!==x?'disabled':'')+' onclick="verifyII(queryII().item.opts['+i+'])"><span>'+(i+1)+'</span>'+x+'</button>').join(''):
 '<form onsubmit="verifyII(this.elements.submission.value);return false"><label for="responseII">Ваш ответ</label><input class="scribble" id="responseII" name="submission" maxlength="125" lang="fr" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" '+(e.ok?'readonly':'')+' value="'+esc(e.text||'')+'" oninput="editII(this.value)">'+(e.ok?'':(n===34?'<div class="kb">'+['é','è','ê'].map(c=>'<button type="button" onclick="insertII(\'responseII\',\''+c+'\')">'+c+'</button>').join('')+'</div>':'')+keypadII(n)+'<div class="actions"><button type="submit" class="btn">Проверить</button><button type="button" onclick="keyII()">Образец</button></div>')+'</form>')+
 '<div id="feedbackII" aria-live="polite" tabindex="-1">'+(e.ok===true?'<div class="note ok"><b>'+(e.aid?'Верно после подсказки':e.first?'Верно':'Верно после исправления')+' · '+t.ans+'</b>'+t.why+'</div>'+(t.track?aud(t.track,'Сверить звучание'):'')+(r?(done?'<p>Вы разобрали все примеры этой страницы.</p><button class="soft" onclick="retryII()">Ещё раз без ответов</button>':'<p><button class="btn" onclick="nextII()">Следующий пример →</button></p>'):'<div class="actions"><button class="btn" onclick="continueII()">Следующая проба</button><button onclick="go(\'review\')">К повторению</button></div>'):e.ok===false?'<div class="note wrong"><b>Попробуйте ещё раз</b>'+adviceII(t,e.text)+'</div>':'')+'</div></div></div>'
 return out
}
function moveII(){
 render(false);const t=document.querySelector('.exerciseII')
 if(t){t.scrollIntoView({block:'start'});t.querySelector('button:not([disabled]),input')?.focus({preventScroll:true})}
}
function nextII(){
 const {r,e}=queryII()
 if(!e.ok)return
 const j=r.order.findIndex((k,i)=>i>r.at&&!r.rows[k].ok)
 r.at=j===-1?r.order.findIndex(i=>!r.rows[i].ok):j
 if(r.at<0)r.at=r.order.length-1
 save();moveII()
}
function retryII(){
 const n=screen;state.rounds[n]=makeRound(n);delete state.done[n];delete state.aid[n]
 save();moveII()
}
function progressII(n){
 const r=state.rounds[n];if(!r)return ''
 const count=r.rows.filter(e=>e.ok).length
 if(count===r.rows.length)return r.rows.some(e=>e.aid)?'Верно после подсказки':r.rows.every(e=>e.first)?'Верно без исправлений':'Верно после исправления'
 return count+' из '+r.rows.length+(r.rows.some(e=>e.ok===false)?' · Стоит повторить':'')
}
function beginII(n,i){
 halt()
 const pool=drillsII[n],prev=state.plan[n]?.ix??-1
 const j=i??state.plan[n]?.missed?.[0]??(prev+1)%pool.length
 replay={n,i:j,e:{},item:pool[j]}
 render(true)
}
function continueII(){
 const current=replay.n,available=availableII()
 const n=dueList().find(x=>x!==current&&available.includes(x))||available[(available.indexOf(current)+1)%available.length]||current
 beginII(n)
}
function availableII(){return Object.keys(drillsII).map(Number).filter(n=>state.seenPages[n])}
function reviewII(){
 if(replay)return settings()+'<div class="k">Урок '+unit(replay.n)+' · Без образца</div>'+exerciseII()+'<button onclick="go(\'review\')">Все темы</button><button onclick="go('+replay.n+')">К разбору в уроке</button>'
 const all=availableII(),due=dueList().filter(n=>all.includes(n))
 const early=all.filter(i=>!due.includes(i)),u=unit(state.step||1)
 const button=(n,big=false)=>'<button class="'+(big?'btn':'journal')+'" onclick="beginII('+n+')">'+(big?'Начать повторение':'Урок '+unit(n)+' · '+title[n])+(big?'':'<small>'+(state.plan[n]?.level===0?'Вернуться к ошибке':state.plan[n]?'Повторить с '+state.plan[n].due.split('-').reverse().join('.'):'Новая попытка')+'</small>')+'</button>'
 const list=(ns)=>units.slice(1).map((x,j)=>{const rows=ns.filter(n=>unit(n)===j+1);return rows.length?'<details '+(j+1===u?'open':'')+'><summary>'+x+'</summary>'+rows.map(n=>button(n)).join('')+'</details>':''}).join('')
 return '<p>Попробуйте ответить по памяти. Результаты из уроков сохраняются отдельно.</p>'+
 (due.length?board('<div class="badge">На сегодня · '+due.length+'</div><h2>'+title[due[0]]+'</h2>'+button(due[0],true)+(due.length>1?'<details><summary>Все задания на сегодня</summary>'+due.map(n=>button(n)).join('')+'</details>':'')):
 board('<h2>'+(all.length?'По расписанию заданий нет':'С чего начать')+'</h2><p>'+(all.length?'Любую открытую тему можно повторить досрочно.':'Откройте первое упражнение, и здесь появятся задания по пройденным темам.')+'</p>'+(all.length?button(all.at(-1),true):nextBtn(1,'Начать обучение'))))+
 '<details><summary>Как устроено повторение</summary><p>После ошибки или подсказки тема остаётся на сегодня. После верного ответа с первой попытки книга вернёт её через день, потом через 3, 7 и 14 дней. Досрочная тренировка не отодвигает срок. Это расписание для самостоятельной работы, без уведомлений.</p></details>'+
 (state.seenPages[19]?'<button class="soft" onclick="beginII(22)">Две строки по памяти</button>':'')+
 (early.length?'<h2>Выбрать тему</h2>'+list(early):'')+'<h2>Устная самопроверка</h2>'+practice()
}
function newProbe(){
 go('review')
 if(state.seenPages[19])beginII(22)
}
function dictII(){
 const rows=words.concat(lexII).filter(w=>state.seenPages[w[0]]&&(![29,51].includes(w[0])||state.rounds[w[0]]?.rows[itemsII[w[0]].findIndex(t=>t.track===w[1])]?.ok))
 if(!rows.length)return '<p>Первое слово появится на странице 5.</p>'
 return '<p>Слова из открытых страниц. Попробуйте сначала вспомнить смысл, затем разверните перевод. В записи /a.mi/ точка обозначает границу слогов.</p><div class="dictII">'+rows.map(([n,w,i,t,x,gate])=>'<article class="tileII"><small>Урок '+unit(n)+'</small><div class="fr" lang="fr">'+w+'</div><div class="phon">/'+i+'/</div>'+aud(w,'Слушать')+'<details><summary>Значение</summary><p>'+t+'</p>'+(x&&(!gate||state.seenPages[gate])?aud(x,x):'')+'<button onclick="go('+n+')">Страница '+n+' →</button></details></article>').join('')+'</div>'
}
function finishII(){
 return '<p>Выберите героиню и напишите о ней два предложения. Сначала сообщите, что она читает какую-то книгу, затем скажите, что она говорит. Во втором предложении замените имя словом «она».</p>'+
 board('<div class="badge">Самостоятельная работа</div><p>Героиня — Мила или Лила. После двух точек добавьте вопрос к знакомому «Ты говоришь?».</p><label for="ownII">Три фразы по-французски</label><textarea class="scribble" id="ownII" lang="fr" rows="4" maxlength="190" autocomplete="off" spellcheck="false" oninput="state.ownII=this.value;save();$(\'ownResult\').textContent=\'\'">'+esc(state.ownII||'')+'</textarea>'+keypadII(52,'ownII')+'<div class="actions"><button class="btn" onclick="checkOwnII()">Проверить</button><button onclick="clearOwnII()">Заново</button></div><div id="ownResult" aria-live="polite"></div>')+
 '<h2>Что осталось повторить</h2><p>В главе '+roundsII.filter(n=>state.rounds[n]?.rows.every(e=>e.ok)).length+' из '+roundsII.length+' серий с ответами на все задания. В этом числе есть и исправленные ответы. Произношение сверяйте с записью самостоятельно.</p>'+
 sections.map(([n,t])=>'<details><summary>'+t+'</summary>'+summary(unit(n))+'</details>').join('')+
 '<p>На этом вторая глава заканчивается. На следующем занятии попробуйте записать две фразы на слух и объяснить выбор артикля. Дальше по плану вы научитесь говорить о себе и описывать, что ищете.</p>'
}
function clearOwnII(){
 $('ownII').value='';state.ownII='';save();$('ownResult').textContent='';$('ownII').focus()
}
function checkOwnII(){
 const x=$('ownII').value.trim().replace(/\s+/g,' ').replace(/\s*\?/g,' ?')
 const m=x.match(/^(Mila|Lila) lit un livre\. Elle parle\. Tu parles \?$/)
 const why=!/^(Mila|Lila) /.test(x)?'Начните с имени героини. Проверьте заглавную букву.':!/^(Mila|Lila) lit un livre\./.test(x)?'Сначала героиня читает. Книга ещё не известна собеседнику. Проверьте глагол, артикль и слово «книга».':!/^\w+ lit un livre\. Elle parle\./.test(x)?'Первое предложение верно. Дальше нужно местоимение «она» с заглавной буквы и глагол «говорит».':'Обе фразы о героине верны. Проверьте обращение на «ты», окончание глагола и знак вопроса.'
 $('ownResult').innerHTML=m?'<div class="note ok">Верно. Сначала вы назвали героиню, затем заменили имя местоимением и обратились к собеседнику. Прочитайте всё вслух. В конце поднимите голос.</div><div class="actions">'+aud(m[1]+' lit un livre.','Первая фраза')+aud('Elle parle.','Вторая фраза')+aud('Tu parles ?','Вопрос')+'</div>':'<div class="note wrong">'+why+'</div>'
}
