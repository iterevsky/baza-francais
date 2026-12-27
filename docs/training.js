'use strict';
// Учебная попытка хранится отдельно от повторения. Время берём с локального устройства.
function dueDay(offset=0){
 const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+offset);return BAZA_CORE.day(d)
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
   if(typeof entry.forecast==='string')obj.forecast=entry.forecast.slice(0,80)
   if(entry.revealed===true)obj.revealed=true
   if([1,2,3].includes(entry.probe)&&[75,77,145,147].includes(+n))obj.probe=entry.probe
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
 return {order:([28,33,37,39,45,49,51].includes(n)||(n>52&&itemsII[n].every(t=>t.audio)&&![92,112].includes(n)))?shuffleII(idx):idx,rows:idx.map(()=>({})),at:0}
}
let replay=null
function queryII(){
 if(screen==='review')return replay
 const n=screen,r=state.rounds[n]??=makeRound(n),i=r.order[r.at]
 return {n,i,e:r.rows[i],item:itemsII[n][i],r}
}
function normII(s){
 return s.normalize('NFC').replace(/['‘ʼ]/g,'’').replace(/\s*!(?=\s|$)/g,' !').trim().replace(/\s+/g,' ').replace(/\s*\?$/,' ?')
}
function adviceII(t,v){
 const x=normII(v),y=t.ans
 if(t.new24)return hint24(t,x)
 if(t.contrast)return t.why+' Сравните первые звуки в обеих записях.'
 if(t.noun){
  const gender=['le','un'].includes(y)?['le','un']:['la','une']
  if(!gender.includes(x))return 'Сначала проверьте род слова '+t.noun+'. '+t.why
  return 'Род подобран верно. Теперь подумайте, может ли собеседник выделить нужный предмет. '+t.why
 }
 if(t.opts)return t.why
 if(/[а-яё]/i.test(x))return 'Сейчас в ответе есть кириллица. Откройте клавиатуру под полем и замените похожие буквы.'
 if(t.lower&&x.toLowerCase()===y.toLowerCase())return 'Вы выбрали нужные слова. По условию запишите сочетание со строчной буквы.'
 if(y.startsWith('Elle ')&&!/^elle\b/i.test(x))return 'О ком мы говорим? Речь идёт о ней. Сначала замените имя местоимением «она», затем проверьте глагол.'
 if(y.startsWith('Tu ')&&!/^tu\b/i.test(x))return 'Здесь вы обращаетесь к собеседнику на «ты». Выберите местоимение для обращения, затем проверьте окончание глагола.'
 if(x.toLowerCase()===y.toLowerCase())return 'Слова верны. Проверьте заглавные буквы. Имя и первое слово предложения пишутся с заглавной буквы.'
 if(x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')===y.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''))return 'Почти. Сравните знак над гласной. '+t.why
 if(x.replace(/[.? !]/g,'')===y.replace(/[.? !]/g,''))return 'Слова подобраны верно. Проверьте пробелы и знак в конце. '+(y.endsWith('?')?'Это вопрос.':y.endsWith('.')?'Здесь нужно закончить точкой.':'В этом ответе знак в конце не нужен.')
 if(/\bparle\b/i.test(x)&&y.startsWith('Tu'))return 'В форме с tu нужна ещё одна буква. Она показывает лицо на письме, но не произносится.'
 if(/\bparles\b/i.test(x)&&y.startsWith('Elle'))return 'Форма с -es нужна при tu. Здесь речь о ней. Уберите лишнюю согласную в окончании.'
 if(/\bli\b/i.test(x)&&/\blit\b/.test(y))return 'В слове «читает» после i пишется ещё одна буква. Она не слышна.'
 if(/\bparl\b/i.test(x))return 'Вы записали основу глагола. Добавьте окончание с учётом того, кто говорит.'
 if(y.endsWith('livre.')&&/^(Mila|Lila|Elle|Il) lit livre\.$/.test(x))return 'После lit сразу появилось название книги. Перед ним должно стоять маленькое служебное слово.'
 const words=x.split(' '),goal=y.split(' '),diff=goal.findIndex((w,i)=>w!==words[i])
 if(y.endsWith('livre.')&&diff===0&&/^(Mila|Lila) /.test(y))return 'Начните с имени. Для Милы в начале губы смыкаются, для Лилы работает кончик языка.'
 if(y.endsWith('livre.')&&diff===3)return /^livr[.]?$/.test(words[3])?'Первые три слова верны. Вспомните, какая буква остаётся на письме в конце слова «книга».':'Первые три слова верны. Проверьте целиком слово «книга» и точку после него.'
 if(diff>=0&&['le','la','un','une'].includes(goal[diff])){
  const g=['le','un'].includes(goal[diff])
  if(['le','la','un','une'].includes(words[diff]))return (g!==['le','un'].includes(words[diff])?'Проверьте род французского существительного. ':'Род верен. Проверьте, нужен ли определённый артикль. ')+t.why
 }
 if(y.includes(' ')&&words.length>goal.length)return 'Сверьте число слов с заданием. В образце их '+goal.length+'.'
 return t.why
}
function keypadII(n,id='responseII'){
 if(n>52)return keys24(id)
 const chars=n<=23?'aeilmprtu':n<30?'abceiklmpst':n<35?'abceéèêfilprst':n<40?'ilmou':'abceéèêfilmnoprstuv'
 return '<details class="keyII"><summary>Клавиатура и знаки</summary><div class="kb">'+[...chars,' ','.','?','←'].map(c=>'<button type="button" onclick="insertII(\''+id+'\',\''+c+'\')">'+(c===' '?'Пробел':c)+'</button>').join('')+'</div></details>'
}
// У сохранённого черновика до первого выбора позиции продолжаем с конца.
const editedInputs=new WeakSet()
document.addEventListener('mousedown',ev=>{
 if(ev.target.closest('.kb button')&&document.activeElement?.matches('input,textarea')&&
    document.activeElement.closest('form')===ev.target.closest('form'))ev.preventDefault()
})
function inputPosition(el){
 const end=el.value.length
 const fresh=!editedInputs.has(el)&&el.selectionEnd===0
 return {id:el.id,start:fresh?end:el.selectionStart,end:fresh?end:el.selectionEnd,
  direction:el.selectionDirection,open:!!el.form?.querySelector('details[open]'),
  typing:document.activeElement===el}
}
function insertII(id,c){
 const el=$(id)
 if(!el||el.readOnly||el.disabled)return
 const {start,end}=inputPosition(el),v=el.value
 let from=start,text=c==='←'?'':c
 if(c==='←'&&start===end){
  if(!start)return
  from-=Array.from(v.slice(0,start)).pop().length
 }
 const prefix=v.slice(0,start)
 if(text&&(!prefix.trim()||/[.?!]\s*$/.test(prefix))&&
  (id!=='responseII'||/^[A-ZÀÉÊ]/.test(queryII().item.ans)))text=text.toUpperCase()
 if(el.maxLength>=0&&v.length-(end-from)+text.length>el.maxLength)return
 el.setRangeText(text,from,end,'end')
 editedInputs.add(el)
 el.dispatchEvent(new Event('input',{bubbles:true}))
 if(el.selectionEnd===el.value.length){
  el.scrollLeft=el.scrollWidth
  if(el.tagName==='TEXTAREA')el.scrollTop=el.scrollHeight
 }
}
function answerFocus(result,position){
 const target=$(result)
 if(!target)return
 if(position){
  const el=$(position.id),keys=el.form?.querySelector('details')
  if(keys)keys.open=position.open
  if(keys&&position.open&&result==='feedbackII'&&matchMedia('(max-width: 600px)').matches){
   keys.before(target);el.scrollIntoView({block:'center'})
  }
  // Не вызываем системную клавиатуру поверх открытых экранных кнопок.
  if(position.open&&!position.typing&&matchMedia('(pointer: coarse)').matches){
   el.inputMode='none'
   const reset=()=>{el.removeAttribute('inputmode');el.removeEventListener('blur',reset);el.removeEventListener('pointerdown',reset)}
   el.addEventListener('blur',reset)
   el.addEventListener('pointerdown',reset)
  }
  el.setAttribute('aria-describedby',result)
  el.focus({preventScroll:true})
  el.setSelectionRange(position.start,position.end,position.direction)
 }else{
  target.tabIndex=-1
  target.focus({preventScroll:true})
 }
 target.scrollIntoView({block:'nearest'})
}
function showAudioII(btn){
 const z=queryII()
 btn.setAttribute('data-study-blind','')
 const track=z.n>52||z.n===33&&z.item.audio==='fé'?z.item.audio:'?'+z.item.audio
 play(track,btn,()=>{
  if(queryII()?.e!==z.e)return
  z.e.heard=true;save();$('readyII').textContent='Можно ответить.';if(!$('reveal23'))$('answerII').hidden=false
 })
}
function editII(value){
 const {e}=queryII();e.text=value;delete e.ok
 $('feedbackII').innerHTML='';save()
}
function keyII(){
 const z=queryII()
 if(z.e.ok)return
 z.e.aid=true;record23(z,false,true);save()
 $('feedbackII').innerHTML='<div class="aside">Образец · <b class="fr">'+z.item.ans+'</b><p>'+z.item.why+'</p><button type="button" onclick="hideII()">Скрыть и попробовать</button></div>'
}
function hideII(){$('feedbackII').innerHTML='';$('responseII')?.focus()}
function verifyII(s){
 const z=queryII(),{n,e,item:t,r}=z
 if(e.ok||(t.audio&&!e.heard))return
 const position=t.opts?null:inputPosition($('responseII'))
 if(!s.trim()){
  $('feedbackII').textContent='Сначала введите ответ.'
  answerFocus('feedbackII',position)
  return
 }
 if([75,77,145,147].includes(n)&&t.opts){if(!e.revealed)return;if(!e.probe)e.probe=3}
 const ok=matches23(t,s,n);e.ok=ok;e.text=s
 if(e.first===undefined)e.first=ok&&!e.aid&&(!e.probe||e.probe===1)
 if(!ok)mistake23(n,s)
 record23(z,ok,e.aid||!e.first)
 if(r){
  if(!ok)state.done[n]=false
  if(r.rows.every(x=>x.ok)){
   const independent=r.rows.every(x=>x.first&&!x.aid)
   if(state.first[n]===undefined)state.first[n]=independent
   state.done[n]=true;state.aid[n]=r.rows.some(x=>x.aid)
  }
 }
 save();render(false)
 if(!ok&&t.opts){
  const buttons=document.querySelectorAll('#answerII .choice')
  buttons[t.opts.indexOf(s)]?.focus({preventScroll:true})
  $('feedbackII')?.scrollIntoView({block:'nearest'})
 }else answerFocus('feedbackII',ok?null:position)
}
function exerciseII(){
 const {n,item:t,r,e}=queryII()
 const done=r&&r.rows.every(x=>x.ok)
 const pre=[75,77,145,147].includes(n)&&!!t.opts
 const wait=(pre||!!t.read)&&!e.revealed&&e.ok===undefined
 const intro=t.read?'<small>Прочитайте вслух. Сначала попробуйте сами, затем откройте варианты.</small>':''
 const compare=t.contrast?'<div class="actions cmp23">'+t.contrast.map(x=>aud(Object.hasOwn(recordings,x)?x:'?'+x,x)).join('')+'</div>':''
 const out='<div class="exerciseII">'+(r?'<div class="progressII"><span class="badge">Проба '+(r.at+1)+' из '+r.order.length+'</span><div>'+r.order.map((ix,k)=>'<i class="'+(r.rows[ix].ok?'pastII':k===r.at?'nowII':'')+'"></i>').join('')+'</div></div>':'')+
 intro+'<div class="askII">'+(t.word?'<div class="fr display" lang="fr">'+t.q+'</div>':t.q)+'</div>'+
 (t.audio?'<div class="actions"><button type="button" class="audio" onclick="showAudioII(this)">▷　Прослушать</button><span id="readyII" role="status">'+(e.heard?'Можно ответить.':'Сначала дослушайте запись.')+'</span></div>':'')+
 (pre&&wait?probeBox(n,t,e):'')+
 (wait?'<button type="button" class="soft" id="reveal23" onclick="reveal23()">'+(pre?'Сравнить с вариантами':'Сверить чтение')+'</button>':'')+
 (pre&&!wait?'<p id="ownProbe">'+probeResult(n,t,e)+'</p>':'')+
 '<div id="answerII" '+((t.audio&&!e.heard)||wait?'hidden':'')+'>'+
 (t.opts?t.opts.map((x,i)=>'<button type="button" class="choice '+(e.ok===true&&e.text===x?'correct':e.ok===false&&e.text===x?'miss':'')+'" '+(e.ok&&e.text!==x?'disabled':'')+' onclick="verifyII(queryII().item.opts['+i+'])"><span>'+(i+1)+'</span>'+x+'</button>').join(''):
 '<form onsubmit="verifyII(this.elements.submission.value);return false"><label for="responseII">Ваш ответ</label><input class="scribble" id="responseII" name="submission" maxlength="125" lang="fr" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" '+(e.ok?'readonly':'')+' value="'+esc(e.text||'')+'" oninput="editII(this.value)">'+(e.ok?'':(n===34?'<div class="kb">'+['é','è','ê'].map(c=>'<button type="button" onclick="insertII(\'responseII\',\''+c+'\')">'+c+'</button>').join('')+'</div>':'')+keypadII(n)+'<div class="actions"><button type="submit" class="btn">Проверить</button><button type="button" onclick="keyII()">Образец</button></div>')+'</form>')+
 '<div id="feedbackII" aria-live="polite" tabindex="-1">'+(e.ok===true?'<div class="note ok"><b>'+(e.aid?'Верно после подсказки':e.probe&&e.probe!==1?'Верный выбор · '+probeLabel(e.probe):e.first?'Верно':'Верно после исправления')+' · '+t.ans+'</b>'+t.why+'</div>'+ (compare||(t.track?aud(t.track,'Сверить звучание'):''))+(r?(done?'<p>Вы разобрали все примеры этой страницы.</p><button class="soft" onclick="retryII()">Ещё раз без ответов</button>':'<p><button class="btn" onclick="nextII()">Следующий пример →</button></p>'):'<div class="actions"><button class="btn" onclick="continueII()">'+(sprint?'Дальше':dueList().length?'Следующая проба':'Все темы')+'</button><button onclick="go(\'review\')">К повторению</button></div>'):e.ok===false?'<div class="note wrong"><b>Попробуйте ещё раз</b>'+adviceII(t,e.text)+'</div>'+compare:'')+'</div></div></div>'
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
function dictII(){
 const rows=words.concat(lexII).filter(w=>state.seenPages[w[0]]&&visibleWord24(w)&&(![29,51].includes(w[0])||state.rounds[w[0]]?.rows[itemsII[w[0]].findIndex(t=>t.track===w[1])]?.ok))
 if(!rows.length)return '<p>Первое слово появится на странице 5.</p>'
 return '<p>Слова из открытых страниц. Попробуйте сначала вспомнить смысл, затем разверните перевод. В записи /a.mi/ точка обозначает границу слогов.</p><div class="dictII">'+rows.map(([n,w,i,t,x,gate])=>'<article class="tileII" data-unit="'+unit(n)+'"><small>Урок '+unit(n)+'</small><div class="fr" lang="fr">'+w+'</div><div class="phon">/'+i+'/</div>'+aud(w,'Слушать')+'<details><summary>Значение</summary><p>'+t+'</p>'+(x&&(!gate||state.seenPages[gate])?aud(x,x):'')+'<button onclick="go('+n+')">Страница '+n+' →</button></details></article>').join('')+'</div>'
}
