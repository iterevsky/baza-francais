/* Аудирование. В начале в DOM попадают только цель, звук и поле ответа.
 * До завершения воспроизведения редактировать ответ нельзя. Свободную
 * гипотезу ученик сравнивает сам. Она не изменяет результаты основной серии.
 */
;(() => {
 'use strict'
 const prompts={
  91:['Что понадобилось Миле?','Где это нашлось?'],
  108:['У кого искомая вещь?','Где этот человек?'],
  111:['Какое место предположили вначале?','Куда нужно Лиле?'],
  131:['Кто назван в ответе?','Где искать этого человека?'],
  151:['Какие вещи нужны Миле?','Где они оказались?'],
  171:['У кого карта?','Куда идти за ней?'],
  191:['Что ищет Мила?','С какой сумкой связано решение и где она?'],
  209:['Что у подруг?','Где остальные вещи и как их узнать?'],
  211:['Где находятся подруги?','Что у них с собой?'],
  229:['Что нужно найти?','Что у подруг уже есть? Известен ли итог?'],
  231:['Чего хотят подруги?','Что им удалось узнать в конце разговора?'],
  249:['О чём спросили сначала и сколько таких вещей у Лилы?','О чём спросили потом и каким был ответ?'],
  251:['Сколько снимков всего?','Сколько в каждой сумке?'],
  269:['Где Лила в начале?','Куда пойдут подруги и куда они не пойдут?'],
  271:['Где Мила?','Куда собирается Лила?'],
  289:['Время и место в начале','Куда и когда пойдут подруги дальше?'],
  291:['Какой час предложили?','Какой час подтвердили?'],
  309:['Куда отправится Мила до встречи?','Что и когда подруги сделают вместе?'],
  311:['Что предложили сначала?','На какой день и час договорились?'],
  329:['Планы на первый день','Планы на второй день и место встречи'],
  331:['О чём спросила Мила вначале?','Что в действительности задумала Лила и на какой час?'],
  349:['Как подруги относятся к кино?','Что нравится обеим?'],
  351:['Что любит Лила?','Что и где она собирается делать?'],
  369:['Где находятся подруги?','Что ищет каждая?'],
  371:['Что выяснила Мила вначале?','Кто кому помог и в чём?'],
  389:['Когда получится пойти вместе?','Почему не подходит другой день?'],
  391:['Что предложила Мила?','Что в итоге согласовали?'],
  409:['Что мешает первоначальному плану?','Что решили подруги в итоге?'],
  411:['Что предложили сначала?','Какую запись оставить в календаре?'],
  429:['Когда может прийти подруга?','Когда может прийти друг? Назовите обоих.'],
  431:['Кто ответил Полю и куда идёт этот человек?','О ком спросили в конце и что выяснили?'],
  449:['Кто герой и где он сегодня?','Где он живёт?'],
  451:['Где живёт Лила?','Где живёт Мила?'],
  469:['Город и возраст Милы','Город и возраст Поля'],
  471:['Имя и город собеседницы','Какой возраст она подтвердила?'],
  172:['Что у Милы?','Что она отрицает?'],
  213:['Как звучит последний слог? Запишите звуками или опишите его.']
 }
 const bank=new Map()
 function define(id,lines,asks,names=[]){
  bank.set(String(id),{lines,asks,names})
 }
 for(const n of [...Object.keys(dialogue241),...Object.keys(pages24).filter(x=>pages24[x].listen)]){
  const [kind,rows]=pages24[n].parts.find(b=>b[0]==='dialogue'||b[0]==='story')
  const talk=kind==='dialogue'
  define(n,rows.map(r=>r[talk?1:0]),pages24[n].listen||prompts[n]||['Что произошло?','Какую деталь вы услышали?'],talk?rows.map(r=>r[0]):[])
 }
 define(172,mail251,prompts[172])
 define(213,['Nous parlons.'],prompts[213])
 // У записок № 3 и 4 исходная озвучка места и часа есть только
 // от третьего лица. Обозначаем смену говорящего, сохраняя прежние
 // письменные ответы и проверку. Если появится недостающая дорожка,
 // сработает обычный двухчастный пересказ.
 const source271=phrase271,mixed=new Set()
 for(const i of notes271.keys()){
  const [,b,,d]=source271(i)
  if(recordings[b]==null&&recordings[d]!=null)mixed.add(i)
 }
 phrase271=function(i){
  const lines=source271(i)
  if(mixed.has(+i))lines[1]=lines[3]
  return lines
 }
 const oldJudge=judge271
 judge271=function(i,v){
  const [a,,c,d]=phrase271(i)
  if(mixed.has(+i)&&normII(v)===c+' '+d)return '<div class="note ok"><b>Количество, предмет, место и время переданы верно</b><p class="fr" lang="fr">'+a+' → '+c+'</p><p class="fr" lang="fr">'+d+'</p>Первая фраза меняет лицо. Во второй подруга уже говорит о Миле.</div>'+aud('list24:'+a+'|'+c+'|'+d,'Сравнить по фразам')
  return oldJudge(i,v)
 }
 for(const i of notes271.keys())define('note'+i,phrase271(i).slice(0,2),['Что у Милы и сколько?','Куда и во сколько она идёт?'])
 for(const [i,p] of projects291.entries()){
  define('msg'+i,p.sound,['Кто, что и когда хочет сделать?','Сравните два часа. Встреча уже подтверждена?'])
  define('say'+i,p.reply,['Что хочет собеседник?','Что он предлагает вам?'])
  define('plan'+i,[answer29,times29[i][1]],['Чего хочет Мила?','Какой день ей не подходит?'])
 }
 function sanitize(value){
  const out={}
  for(const [id,{asks}] of bank){
   const s=value?.[id]
   if(!s || typeof s!=='object')continue
   const a=asks.map((_,i)=>typeof s.a?.[i]==='string'?s.a[i].slice(0,230):'')
   const heard=s.heard===true
   const mode=s.mode==='ear'&&heard&&a.every(valid)?'ear':s.mode==='text'&&(!(+id>472)||heard)?'text':''
   out[id]={a,heard,mode}
  }
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
   const id='card'+i+j
   if(value?.[id]===true)out[id]=true
  }
  return out
 }
 function valid(s){return /[\p{L}\p{N}]/u.test(s)}
 state.listen210=sanitize(state.listen210)
 const previousClean=clean
 clean=function(v){
  const out=previousClean(v)
  out.listen210=sanitize(v.listen210)
  return out
 }
 function record(id){
  return state.listen210[id]??={a:bank.get(String(id)).asks.map(()=>''),mode:'',heard:false}
 }
 function modeText(r){
  return r.mode==='text'?'С текстом · без слухового зачёта':'Первый ответ на слух · самопроверка'
 }
 function gate(id){
  const {asks,names}=bank.get(String(id)),r=record(id)
  const label=r.mode?modeText(r):'На слух · первая попытка'
  let body='<div class="k" tabindex="-1">'+label+'</div>'
  if(r.mode){
   if(r.mode==='ear')body+='<div class="first210">'+asks.map((q,i)=>'<p><b>'+q+'</b>'+esc(r.a[i])+'</p>').join('')+'</div><small>Сравните свой ответ с разбором. Программа не оценивает свободную формулировку.</small>'
   else body+='<small>Текст доступен сразу. Можно слушать и повторять сколько угодно. Для этой записи сохранена отметка об опоре.</small>'
  }else{
   body+='<p>'+(asks.length===1?'Определите последний слог.':'Запомните главное и одну деталь. Запишите ответ своими словами по-русски или по-французски.')+'</p>'
   if(names.length)body+='<small>Обе роли озвучены одним синтетическим голосом. Во время записи следите за сменой ролей.</small>'
   body+='<div class="actions"><button type="button" class="audio" data-study-blind data-listen-action="play">▷　Слушать целиком</button><button type="button" class="soft" data-listen-action="read" '+(+id>472&&!r.heard?'disabled':'')+'>С текстом</button></div>'+
    (+id>472?'<small>После первого прослушивания можно открыть текст. Если записать свой ответ до сверки, он сохранится для сравнения.</small>':'<small>«С текстом» сразу откроет образец без слухового зачёта.</small>')+
    '<div role="status">'+(r.heard?'Запись прослушана. Теперь ответьте.':'Дослушайте до конца, чтобы записать ответ.')+'</div>'+
    '<fieldset '+(r.heard?'':'disabled')+'>'+asks.map((q,i)=>'<label for="hypo210-'+id+'-'+i+'">'+q+'</label><textarea class="scribble" id="hypo210-'+id+'-'+i+'" data-hypo="'+i+'" rows="2" maxlength="230">'+esc(r.a[i])+'</textarea>').join('')+
    '<div class="actions"><button type="button" class="btn" data-listen-action="answer">Сохранить ответ и сверить</button></div></fieldset>'
  }
  return '<section class="ear210" data-listen-id="'+id+'">'+body+'</section>'
 }
 function template(html){
  const t=document.createElement('template')
  t.innerHTML=html
  return t.content
 }
 function serialize(fragment){
  const t=document.createElement('div')
  t.append(fragment)
  return t.innerHTML
 }
 const classicBook=book24
 book24=function(n){
  const html=classicBook(n)
  if(!dialogue241[n]&&n!==213&&!pages24[n]?.listen)return html
  const fragment=template(html),r=record(n)
  const anchor=fragment.querySelector(n===213?'.try24':'.talk24,.story26')
  if(!anchor)return html
  if(n===213){
   anchor.querySelector('p').textContent='Теперь Мила говорит за себя и за Лилу. Каким слогом кончается глагол?'
   anchor.querySelector('summary').textContent='Последний слог · разбор'
  }
  anchor.before(template(gate(n)))
  if(!r.mode){
   while(anchor.nextSibling)anchor.nextSibling.remove()
   anchor.remove()
   fragment.querySelector('.turn26')?.remove()
  }else if(n===213){
   anchor.querySelector('details').open=true
  }else{
   fragment.querySelector('.first271')?.remove()
   fragment.querySelector('.options271')?.removeAttribute('hidden')
   if(r.mode==='text'){
    const talk=fragment.querySelector('.talk24')
    if(talk)transcript24(talk.querySelector('.actions .soft'))
    else fragment.querySelector('.story26 details').open=true
   }
  }
  return serialize(fragment)
 }
 // В практикуме подсказку содержат и следующие вопросы о письме.
 const checkChoice=listen241
 listen241=function(b,n,i){
  const r=record(n)
  if(!r.mode)return
  checkChoice(b,n,i)
  const mark=b.closest('.listen241').querySelector('.why241 b')
  if(mark)mark.textContent=dialogue241[n][1][i][1]?(r.mode==='text'?'Вариант верен · с текстом':'Вариант выбран верно'):(r.mode==='text'?'Сверьте с текстом':'Послушайте ещё раз')
 }
 const classicMail=final251
 final251=function(){
  const f=template(classicMail()),head=f.querySelector('h3'),r=record(172)
  head.after(template(gate(172)))
  if(!r.mode)while(head.nextElementSibling.nextSibling)head.nextElementSibling.nextSibling.remove()
  else{
   if(r.mode==='text')f.querySelector('.final251 > details').open=true
   f.querySelector('.final251 > small').textContent='Первая проба и письменный ответ сохраняются отдельно. Устную часть вы оцениваете сами.'
  }
  return serialize(f)
 }
 const classicLetter=letter271
 letter271=function(i=state.last271||0){
  const f=template(classicLetter(i)),h=f.querySelector('.actions'),id='note'+i,r=record(id)
  if(mixed.has(+i)){
   f.querySelector('p').innerHTML='Мила сообщает, что у неё есть. Затем подруга говорит о планах Милы. Обе реплики озвучены одним голосом. Передайте их Лиле по-французски. Обе фразы начните с <i>Elle</i> и завершите точкой. Числа пишите словами. В первой фразе смените лицо, во второй сохраните его.'
   h.querySelector('button').textContent='▷　Обе реплики'
  }
  if(!r.mode&&state.notes271?.[i]?.checked)r.mode='text'
  h.before(template(gate(id)))
  if(!r.mode){
   while(h.nextSibling)h.nextSibling.remove()
   h.remove()
  }else if(r.mode==='text')f.querySelector('details').open=true
  return serialize(f)
 }
 const classicPlan=exchange29
 exchange29=function(){
  const x=situation29()
  if(!x.asked)return classicPlan()
  const id='plan'+x.index,r=record(id)
  if(!r.mode&&x.choice>=0)r.mode='text'
  if(!r.mode)return '<div class="k">1 · Ваш вопрос</div><p lang="fr" class="fr">'+visit29+'</p><div class="k">2 · Выслушайте Милу</div>'+gate(id)
  // Исходный практикум открывает варианты при heard. Режим пробы хранится
  // отдельно, чтобы не засчитать работу с расшифровкой как понимание на слух.
  x.heard=true
  const f=template(classicPlan())
  f.querySelector('.actions').before(template(gate(id)))
  if(r.mode==='text')f.querySelector('details').open=true
  return serialize(f)
 }
 // У самостоятельной работы письмо повторяет часть сообщения. При переходе
 // из чтения сразу к письму предупредить и сохранить это как опору.
 const classicIndependent=open291
 open291=function(){
  if(!$('try291'))return
  classicIndependent()
  const {i,j}=state.ind291,z=cell291(),work=$('work291'),p=projects291[i]
  if(j===2&&!record('msg'+i).mode){
   work.innerHTML='<p>В условии письма повторяются детали сообщения. Хотите сначала проверить себя на слух?</p><div class="actions"><button class="btn" onclick="change291(\'j\',1)">Перейти к записи</button><button class="soft" data-first-write>Сначала письмо · с опорой</button></div>'
   return
  }
  if(j!==1&&j!==3)return
  const id=(j===1?'msg':'say')+i,r=record(id)
  if(!r.mode&&(z.show||z.mark))r.mode='text'
  if(!r.mode){
   work.innerHTML='<div class="k">'+tabs291[j]+'</div><p>'+(j===1?'Послушайте три фразы. Обратите внимание на желание, день, часы и подтверждение встречи.':p.speak)+'</p>'+gate(id)
   return
  }
  const answer=(j===1?p.sound:p.reply).join(' ')
  work.querySelector('[data-study-blind]').before(template(gate(id)+(r.mode==='text'?'<p lang="fr" class="fr">'+esc(answer)+'</p>':'')))
  if(r.mode==='text'){
   $('ready291').textContent='Текст открыт. Сравните звучание с написанием.'
   const first=work.querySelector('#key291 .tabs24 button')
   first.disabled=true
   first.textContent='Была опора'
   if(z.mark===1){z.mark=2;save()}
  }
 }
 const oldShow=show291
 show291=function(){
  if($('show291'))oldShow()
 }
 // Анкета уже требует собственный ответ до образца. Путь чтения помечаем
 // отдельно для каждого поля, в том числе после перехода к следующему.
 const classicProfile=form30
 form30=function(){
  const r=record30(),i=state.meeting30.a,j=r.cells.findIndex(c=>!c.ok)
  const assisted=k=>state.listen210['card'+i+k]===true
  const f=template(classicProfile())
  f.querySelectorAll('.fact30 dd').forEach((el,k)=>{
   if(assisted(k))el.append(template('<small class="origin210">С текстом</small>'))
  })
  if(j>=0&&r.cells[j].asked){
   const el=f.querySelector('#status30')
   if(assisted(j))el.after(template('<small class="origin210">С текстом · без слухового зачёта</small><p class="fr" lang="fr">'+esc(profiles30[i][1][j])+'</p>'))
   else el.after(template('<button class="soft" data-read-card>С текстом · без слухового зачёта</button>'))
  }
  return serialize(f)
 }
 const classicSubmit=submit30
 submit30=function(){
  const r=record30(),j=r.cells.findIndex(c=>!c.ok),asked=r.cells[j]?.asked
  classicSubmit()
  if(asked&&!r.cells[j].ok){
   // Сверку можно запросить сразу. Она открывает тот же режим с текстом.
   const answer=$('warn30')?.querySelector('details')
   if(answer)answer.remove()
  }
 }
 function repaint(id,box){
  if(id==='172'){
   const target=box.closest('.final251')
   target.outerHTML=final251()
   document.querySelector('.final251').open=true
  }else if(id.startsWith('note')){
   $('note271').innerHTML=letter271(+id.slice(4))
  }else if(id.startsWith('plan')){
   paint29('.ear210 .k')
  }else if(id.startsWith('msg')||id.startsWith('say')){
   const z=cell291(),r=record(id)
   z.heard=r.heard
   if(!z.text&&r.mode==='ear'&&id.startsWith('msg'))z.text=r.a.join('\n')
   open291()
  }else{
   box.closest('.part24').replaceWith(template(book24(+id)))
  }
  const next=document.querySelector('[data-listen-id="'+id+'"] .k')
  if(next){next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'})}
  save()
 }
 function trial(btn){
  const area=btn.closest('.ear210'),id=area.dataset.listenId,r=record(id),spec=bank.get(id)
  if(r.mode||!area.isConnected)return
  const status=area.querySelector('[role=status]')
  if(btn.dataset.listenAction==='play'){
   play('list24:'+spec.lines.join('|'),btn,()=>{
    if(!area.isConnected||r.mode)return
    r.heard=true
    const view=area.querySelector('[data-listen-action="read"]')
    if(view)view.disabled=false
    const form=area.querySelector('fieldset')
    if(form.disabled){
     // В некоторых версиях Chromium поле внутри прежде отключённого
     // fieldset получает фокус, но редактор остаётся недоступен.
     const ready=form.cloneNode(true)
     ready.disabled=false
     form.replaceWith(ready)
    }
    status.textContent='Запись прослушана. Запишите, что удалось понять. Если нужно, послушайте ещё раз.'
    save()
   })
   if(playing===btn)status.textContent='Слушайте…'
   return
  }
  if(btn.dataset.listenAction==='answer'){
   if(!r.heard)return
   const fields=[...area.querySelectorAll('[data-hypo]')]
   const missing=fields.find(t=>!valid(t.value))
   if(missing){
    status.textContent='Запишите свою догадку в каждом поле. Если не удалось разобрать, откройте режим «С текстом».'
    missing.focus()
    return
   }
   r.a=fields.map(t=>t.value.trim().slice(0,230))
   r.mode='ear'
  }else if(btn.dataset.listenAction==='read'){if(+id>472&&!r.heard)return;r.mode='text'}
  else return
  halt()
  repaint(id,area)
 }
 // Смена ролей показана без текста. Разметка не выдаёт, например, имени,
 // которое герой ещё только должен произнести.
 const activeRole=()=>{
  const box=playing?.closest('.ear210')
  if(!box)return
  const {names}=bank.get(box.dataset.listenId)
  if(!names.length)return
  const match=$('now').textContent.match(/(\d+)\s*\/\s*\d+$/)
  if(!match)return
  const k=+match[1]-1,roles=[...new Set(names)]
  const actor=['431','471'].includes(box.dataset.listenId)?'роль '+(roles.indexOf(names[k])+1):names[k]
  box.querySelector('[role=status]').textContent='Реплика '+(k+1)+' из '+names.length+' · '+actor
 }
 new MutationObserver(activeRole).observe($('now'),{childList:true})
 const stop=halt
 halt=function(){
  const box=playing?.closest('.ear210')
  stop()
  if(box){
   const r=record(box.dataset.listenId)
   box.querySelector('[role=status]').textContent=r.heard?'Запись уже прослушана. Можно ответить.':'Запись остановлена. Включите её с начала и дослушайте до конца.'
  }
 }
 root.addEventListener('input',ev=>{
  const input=ev.target.closest('.ear210 [data-hypo]')
  if(!input)return
  const r=record(input.closest('.ear210').dataset.listenId)
  if(r.heard&&!r.mode){r.a[+input.dataset.hypo]=input.value.slice(0,230);save()}
 })
 root.addEventListener('click',ev=>{
  const b=ev.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-listen-action'))trial(b)
  if(b.hasAttribute('data-first-write')){
   record('msg'+state.ind291.i).mode='text'
   open291()
  }
  if(b.hasAttribute('data-read-card')){
   halt()
   const r=record30(),j=r.cells.findIndex(c=>!c.ok)
   if(j<0||!r.cells[j].asked)return
   state.listen210['card'+state.meeting30.a+j]=true
   r.cells[j].heard=true
   show30('input30')
  }
 })
 // После самостоятельной пробы возвращаемся к связной фразе из рассказа.
 // Обычное чтение и членение на смысловые группы допускают варианты.
 const rhythms={
  309:['À deux heures, elles vont au parc.','À deux <b>heures</b> | elles vont au <b>parc</b>.','Время можно выделить в отдельную группу. Затем произнесите направление без паузы перед au. Перенесите встречу на полдень.'],
  349:['Demain, elles vont écouter la radio chez Mila.','De<b>main</b> | elles vont écouter la ra<b>dio</b> | chez Mi<b>la</b>.','Вначале обозначьте время, затем действие и место. Произнесите ещё раз и объедините действие и место в одну группу. Замените Милу на Лилу.'],
  429:['Il peut venir samedi, mais il ne peut pas venir dimanche.','Il peut venir same<b>di</b> | mais il ne peut pas venir di<b>manche</b>.','Сравните две части. Вторая начинается с mais. Произнесите дни в обратном порядке и сохраните отрицание во второй части.']
 }
 const protectedBook=book24
 book24=function(n){
  const html=protectedBook(n)
  if(!rhythms[n]||!record(n).mode)return html
  const [line,model,note]=rhythms[n]
  return html+'<details class="end241"><summary>Ритм фразы · без микрофона</summary><p>Закройте текст. Послушайте фразу ещё раз. Сколько смысловых групп вы слышите? При повторе слегка удлините последний звучащий слог каждой группы. Сопровождайте эти слоги лёгким движением руки.</p>'+
   aud(line,'Повторить фразу').replace('class="audio"','class="audio" data-study-blind')+
   '<details><summary>Сравнить с одним из возможных делений</summary><p class="fr" lang="fr">'+model+'</p><p>Черта отмечает границу, пауза необязательна. Выделена часть слова, на которую приходится ритмический акцент. '+note+'</p></details></details>'
 }
})()
