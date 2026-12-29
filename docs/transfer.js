'use strict'
// Проверяем узкую письменную модель. Произношение и свободный рассказ остаются в мастерской.
state.transfer2102??={}
{
 const p=pages24[56]
 p.parts.push(
  ['note','Как сказать «я читаю»','Вспомните <i>Elle lit le livre.</i> Оставим книгу, поменяем читателя. Сравните два глагола. В правой колонке во всех трёх строках слышно /li/.'],
  ['table',['Кто','parler · говорить','lire · читать'],[['я','je parle','je lis'],['ты','tu parles','tu lis'],['она','elle parle','elle lit']]],
  ['note','Что можно перенести из одного ряда в другой?','Местоимение показывает, кто действует. Окончания берём из своего ряда. У <i>lire</i> нет конца <i>-er</i>, поэтому прибавить к нему окончания <i>parler</i> нельзя. Запомните три формы отдельно. У <i>je lis</i> и <i>tu lis</i> пишется немая s, у <i>elle lit</i> — немая t. Закройте правую колонку и восстановите написание по местоимению. На следующей странице сделайте это без таблицы.']
 )
 pages24[198].parts.find(v=>v[0]==='flip')[1]='Карта остаётся той же. Смените того, у кого она сейчас.'
 sections.find(r=>r[0]===198)[2]='Вы сообщите, у кого сейчас багаж, а затем укажете, чей он. Сравните одну вещь и несколько вещей при тех же владельцах.'
 const f=pages24[381]
 f.lead='Сначала послушайте три записи. Сравните начало каждой формы <i>pouvoir</i> перед <i>regarder</i>. Затем найдите в таблице три группы по началу формы. Сколько разных звучаний получится, если слушать форму целиком?'
 f.parts.splice(f.parts.findIndex(v=>v[0]==='table')+1,0,['note','Три начала и четыре звучания','Начало /pø/ слышно у <i>peux, peut</i>, /pu/ — у <i>pouvons, pouvez</i>, /pœ/ — у <i>peuvent</i>. У двух средних форм одинаков только первый слог. Сравните конечные /vɔ̃/ и /ve/. Весь глагол звучит четырьмя способами — /pø/, /pu.vɔ̃/, /pu.ve/, /pœv/.'])
}
const trPages2102=Object.keys(transferPairs2102).map(Number)
function trReady2102(n){
 const rows=state.rounds[n]?.rows
 return !!(rows?.length&&rows.every(e=>e.ok))
}
function trNext2102(n){
 const [a,b]=state.transfer2102[n]||[]
 return !a?.ok?0:b?.ok?-1:a.day&&a.day<dueDay()?1:-2
}
function trSummary2102(r){
 if(!r)return 'нет попытки'
 if(r.first==null)return 'черновик'
 if(!r.ok)return r.help?'идёт разбор':'нужно исправить'
 return r.help?'по образцу':r.first?'первый ввод совпал':'после исправления'
}
function trRow2102(n){
 const [a,b]=state.transfer2102[n]||[]
 const base=!trReady2102(n)?'серия открыта заново':state.rounds[n]?.rows.every(v=>v.first&&!v.aid)?'серия пройдена с первой попытки':'серия пройдена'
 return base+' · новая фраза — '+trSummary2102(a)+' · в другой день — '+(trNext2102(n)===-2?'позже':trSummary2102(b))
}
function trNorm2102(s,n){
 if(n>472)return norm211(s)
 let t=normII(s).replace(/(\bvingt|\btrente)-et-un\b/gi,'$1 et un')
 return n===202?t.toLowerCase().replace(/\s*[,;]\s*/g,', ').replace(/\.$/,''):t
}
function trHint2102(n,i,s){
 const [,key,why]=transferPairs2102[n][i]
 if(n>472)return explain211({ans:key,why,v211:n},s)
 const x=trNorm2102(s,n),y=trNorm2102(key,n)
 const clean=v=>v.normalize('NFD').replace(/\p{M}/gu,'')
 if(/[а-яё]/i.test(x))return 'В ответе есть кириллица. Воспользуйтесь клавиатурой под полем.'
 if(n===202){
  const groups=x.split(', '),goal=y.split(', ')
  if(groups.length!==4)return 'Оставьте четыре подписи в заданном порядке, разделите их запятыми.'
  for(let k=0;k<goal.length;k++){
   if(goal[k]===groups[k])continue
   const [pron,noun]=groups[k].split(' '),[want,thing]=goal[k].split(' '),tag='Подпись '+(k+1)+'. '
   if(!['notre','nos','votre','vos'].includes(pron))return tag+'Нужна форма «наш» или «Ваш» перед названием предмета.'
   if(pron[0]!==want[0])return tag+'Проверьте владельца. Вещь группы говорящего требует начала n, вещь адресата — начала v.'
   if(pron!==want)return tag+'Владелец указан верно. Проверьте число вещей. '+(want.endsWith('s')?'Их несколько. Выберите короткую форму с s.':'Вещь одна. Выберите полную форму на -tre.')
   if(noun===thing+'s'||noun+'s'===thing)return tag+'Определитель подходит. Проверьте число существительного и конечную s.'
   return tag+'Проверьте само существительное и порядок подписей. До запятой нужны два слова.'
  }
 }
 if(x.toLowerCase()===y.toLowerCase())return 'Проверьте прописные буквы в начале фразы и в именах собственных.'
 if(clean(x)===clean(y))return 'Проверьте знаки над гласными. Вспомните разницу между a и à и между ou и où.'
 if(x.replace(/[\s.!?’,-]/g,'')===y.replace(/[\s.!?’,-]/g,''))return 'Буквы идут в нужном порядке. Проверьте пробелы, апострофы, дефисы и знаки в конце фразы.'
 if(/[0-9]/.test(x))return 'Здесь число нужно записать французскими словами.'
 const words=x.split(' '),at=y.split(' ').findIndex((w,k)=>words[k]!==w)
 return (at<0?'После нужной фразы есть продолжение. ': 'Сверьте с условием фрагмент начиная со слова № '+(at+1)+'. ')+why
}
function trBody2102(n,i){
 const row=state.transfer2102[n]?.[i]||{},[q,ans,why]=transferPairs2102[n][i]
 const id='trWrite'+n
 const top='<div class="ac-tag">'+(i?'На другой день':'Новая фраза')+' · урок '+unit(n)+' · с. '+n+'</div>'
 const extra=n===57?'<details><summary>Объясните, почему здесь нельзя взять окончания parler. Затем проверьте себя.</summary><p>В инфинитиве lire нет окончания -er. Вспомните его ряд целиком — je lis, tu lis, elle lit. Одно произношение /li/ не подсказывает последнюю букву.</p></details>':n===202?'<details><summary>У кого вещь и чья она?</summary><p>Сотрудник говорит гостю от лица коллег <i>Nous avons votre valise.</i> Чемодан у сотрудников, но принадлежит гостю. В <i>Nous avons notre valise.</i> держатели и владельцы совпадают.</p></details>':''
 if(row.ok)return top+'<p>'+esc(q)+'</p><p lang="fr" class="ac-example">'+esc(row.text)+'</p><p><b>Верно · '+trSummary2102(row)+'</b></p><p>'+why+'</p>'+(n>472?aud(ans,'Сверить звучание'):'')+extra+
  (!i?'<p class="ac-tip">В другой день откройте «Повторение». Там будет другая задача на ту же тему.</p>':'<p class="ac-tip">Обе письменные пробы завершены. Результат остаётся в «Прогрессе».</p>')
 return top+'<h2>'+(i?'Проверьте себя до повторения':'Измените ситуацию')+'</h2><p>'+esc(q)+'</p>'+
 '<form onsubmit="trCheck2102(this,'+n+','+i+');return false"><label for="'+id+'">Ваш ответ</label>'+
 '<textarea autocorrect="off" autocapitalize="none" autocomplete="off" spellcheck="false" rows="2" maxlength="195" lang="fr" id="'+id+'" oninput="trWrite2102(this,'+n+','+i+')">'+esc(row.text||'')+'</textarea>'+
 keys24(id)+'<p class="ac-tip">'+(n===202?'Разделите группы запятыми.':'Начните каждое предложение с заглавной буквы. Завершите точкой или вопросительным знаком.')+
 ' Проверяется заданная модель. Другие способы выразить мысль возможны.</p><button class="btn" type="submit">Проверить фразу</button>'+
 '<div class="tr-result" role="status">'+(row.first===false&&row.checked?'<p>'+esc(trHint2102(n,i,row.text))+'</p>':'')+'</div>'+
 (row.first===false&&!row.help?'<button type="button" class="link" onclick="trHelp2102(this,'+n+','+i+')">Показать разбор с отметкой о помощи</button>':'')+
 (row.help?'<details '+(row.model?'open':'')+' ontoggle="trToggle2102(this,'+n+','+i+')"><summary>Разбор с опорой</summary><p lang="fr">'+esc(ans)+'</p><p>'+why+'</p></details>':'')+'</form>'
}
function trBox2102(n,i){
 return '<section class="tr-check" data-tr-page="'+n+'" data-tr-version="'+i+'">'+trBody2102(n,i)+'</section>'
}
// Страница может оставаться в памяти при работе из раздела «Повторение».
function trCached2102(n,i){
 if(bookPage?.n!==n)return null
 return bookPage.nodes.find(x=>x.matches?.('.tr-check[data-tr-version="'+i+'"]'))||null
}
function trWrite2102(el,n,i){
 const rows=state.transfer2102[n]??=[]
 const row=rows[i]??={}
 if(row.ok)return
 row.text=el.value;row.checked=false
 const copy=trCached2102(n,i)
 if(copy?.querySelector('textarea')){copy.querySelector('textarea').value=row.text;copy.querySelector('.tr-result').textContent=''}
 el.form.querySelector('.tr-result').textContent=''
 save()
}
function trToggle2102(el,n,i){
 const r=state.transfer2102[n]?.[i]
 if(r?.help&&el.isConnected){r.model=el.open;save()}
}
function trRefresh2102(el,n,i){
 const box=el.closest('.tr-check')
 box.innerHTML=trBody2102(n,i)
 const copy=trCached2102(n,i)
 if(copy)copy.innerHTML=box.innerHTML
 const target=box.querySelector('.tr-result')||box
 target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})
}
function trHelp2102(btn,n,i){
 const row=state.transfer2102[n]?.[i]
 if(!row||row.first!==false||row.ok)return
 row.help=true;row.model=true;save()
 trRefresh2102(btn,n,i)
}
function trCheck2102(form,n,i){
 if(state.transfer2102[n]?.[i]?.ok)return
 const input=form.querySelector('textarea'),s=input.value
 if(!/\p{L}/u.test(s)){form.querySelector('.tr-result').textContent='Сначала запишите ответ словами.';input.focus();return}
 const rows=state.transfer2102[n]??=[],row=rows[i]??={}
 row.text=s;row.checked=true
 row.ok=trNorm2102(s,n)===trNorm2102(transferPairs2102[n][i][1],n)
 if(row.first===undefined)row.first=row.ok&&!row.help
 row.day=dueDay()
 save();trRefresh2102(form,n,i)
}
function transferPanel2102(n){
 if(!transferPairs2102[n]||!trReady2102(n))return ''
 const [a,b]=state.transfer2102[n]||[]
 if(!a?.ok)return trBox2102(n,0)
 if(trNext2102(n)===1)return trBox2102(n,1)+trHistory2102(n,a,0)
 return (b?.ok?trHistory2102(n,b,1):'')+trHistory2102(n,a,0)
}
function trHistory2102(n,r,i){
 return '<details><summary>'+(i?'Отложенная проба':'Новая фраза')+' · '+trSummary2102(r)+'</summary>'+trBox2102(n,i)+'</details>'
}
function trAvailable2102(){
 return trPages2102.filter(n=>trReady2102(n))
}
function trOpen2102(n){
 if(!trReady2102(n)){go(n);return}
 // Не выводим заполненные ответы из урока при отложенной проверке.
 const i=trNext2102(n)
 if(i<0){
  go(n)
  requestAnimationFrame(()=>root.querySelector('.tr-check')?.closest('details')?.scrollIntoView({block:'center'}))
  return
 }
 go('review')
 const box=$('trSolo')
 if(!box)return
 box.innerHTML=trBox2102(n,i)+'<button class="link" onclick="go(\'review\')">Ко всем заданиям</button>'
 box.scrollIntoView({block:'start'})
}
function transferReminder2102(){
 const all=trAvailable2102()
 const due=all.filter(n=>trNext2102(n)===1),fresh=all.filter(n=>trNext2102(n)===0)
 const order=[...due,...fresh]
 if(!order.length)return ''
 const n=order[0]
 return '<div id="trSolo" class="book-invite"><h2>Сначала новая фраза</h2><p>До знакомых примеров проверьте, получится ли изменить ситуацию. '+(due.length?'На другой день — '+due.length+'. ':'')+'Впервые — '+fresh.length+'.</p>'+
 '<button class="btn" onclick="trOpen2102('+n+')">Урок '+unit(n)+' · с. '+n+'</button>'+
 (order.length>1?'<details><summary>Выбрать другую задачу</summary>'+order.slice(1).map(k=>'<button class="journal" onclick="trOpen2102('+k+')">Урок '+unit(k)+' · с. '+k+'<small>'+(trNext2102(k)?'На другой день':'Новая фраза')+' · '+units[unit(k)]+'</small></button>').join('')+'</details>':'')+'</div>'
}
function transferProgress2102(){
 const all=trPages2102.filter(n=>trReady2102(n)||state.transfer2102[n]?.[0]?.text)
 if(!all.length)return ''
 const done=i=>all.filter(n=>state.transfer2102[n]?.[i]?.ok).length
 return '<details><summary>Новая фраза · '+done(0)+' из '+all.length+' · на другой день '+done(1)+'</summary>'+
 '<p>Основная серия и две проверки в новых условиях считаются отдельно. Совпадение с первого ввода не доказывает, что Вы обошлись без внешней помощи. Отложенная проба открывается со следующего календарного дня.</p>'+
 all.map(n=>'<button class="journal" onclick="trOpen2102('+n+')">Урок '+unit(n)+' · с. '+n+'<small>'+trRow2102(n)+'</small></button>').join('')+'</details>'
}

