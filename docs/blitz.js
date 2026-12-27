'use strict';
let sprint=null,blitzResult=null
function blitzPool(){
 const byKey=new Map()
 const recent=state.recent210||[]
 for(const g of availableII().filter(solvedBook)){
  g.bank.forEach((t,i)=>{
   const mode=t.audio?'слух':t.read?'чтение':t.opts?'выбор':'письмо'
   const key=t.audio?'звук '+t.audio.replace(/#\d+$/,''):t.opts?t.q+'|'+t.ans:'строка '+normII(t.ans)
   if(!byKey.has(key))byKey.set(key,[])
   const id=g.id+':'+i,prev=state.schedule23[g.id]
   byKey.get(key).push({g,i,id,key,mode,old:recent.lastIndexOf(id),same:prev?.ix===i,due:prev?.due<=dueDay()})
  })
 }
 const pool=[]
 for(const candidates of byKey.values()){
  const urgent=candidates.filter(x=>x.due)
  const pick=urgent.length?urgent:candidates
  const oldest=Math.min(...pick.map(x=>x.old))
  const choices=pick.filter(x=>x.old===oldest)
  pool.push(choices[(state.mixCycle||0)%choices.length])
 }
 return pool
}
function blitzList(pool){
 const bag=shuffleII(pool),deck=[],skills=new Set()
 // Первая встреча каждого умения предшествует следующему варианту при прочих равных.
 while(bag.length){
  const last=deck.at(-1),two=deck.at(-2)
  let pick=0,best=1e6
  bag.forEach((r,i)=>{
   const rank=(last?.g===r.g?500:0)+(last?.g.page===r.g.page?140:0)+(last?.mode===r.mode?45:0)+(two?.g===r.g?80:0)+(r.old>=0?55+r.old/10:0)+(r.same?6:0)+(skills.has(r.g.id)?12:0)+(r.due?0:4)
   if(rank<best){pick=i;best=rank}
  })
  const r=bag.splice(pick,1)[0];skills.add(r.g.id);deck.push(r)
 }
 return deck
}
function blitzPage(){
 const pool=blitzPool(),a=blitzResult
 return (a?'<div class="paper"><div class="badge">Итог · '+timeBlitz(a.ms)+'</div><h2>'+a.reason+'</h2><p>Самостоятельно с первой попытки · '+a.fresh+'<br>С помощью или исправлением · '+(a.done-a.fresh)+'<br>Без завершения · '+(a.count-a.done)+'</p>'+(a.retry.length?'<details><summary>Повторить в книге</summary>'+a.retry.map(entry).join('')+'</details>':'')+'</div>':'')+
 '<p>Здесь чередуются письмо, слух, чтение и выбор из знакомых тем. Выберите верхнюю границу времени. Можно остановиться раньше или спокойно дописать последний ответ.</p>'+
 (pool.length?'<div class="paper"><div class="badge">Доступно заданий · '+pool.length+'</div><h2>Лимит времени</h2><div class="actions">'+[5,15,30,0].map(m=>'<button class="'+(m===30?'btn':'soft')+'" onclick="startBlitz('+m+')">'+(m?m+' мин':'Без лимита')+'</button>').join('')+'</div><small>Серия закончится по времени или раньше, если Вы исчерпаете запас. Для длинного занятия с первых уроков откройте план ниже. Больше вариантов откроется после занятий в книге. Скрытая вкладка и перерывы свыше 90 секунд не удлиняют занятие.</small></div>':
 '<div class="paper"><h2>Сначала решите задание в книге</h2><p>Первая тренировка откроется после верного ответа на странице 4. Новые темы появляются только после выполнения соответствующих примеров.</p>'+nextBtn(state.step||1,'Открыть книгу')+'</div>')+
 warmPlan22(pool.length)+'<details><summary>Как отбираются задания</summary>В одной серии каждая запись звучит как отдельная задача лишь раз. В заданиях без записи одна и та же строка для ввода даётся один раз. В диктанте и переводе может понадобиться одно и то же слово. Если запись или ответ служат разным темам, преимущество у темы, срок которой наступил. При одинаковых условиях задания чередуются. Если материал позволяет, темы меняются после каждого ответа. Повторное прослушивание доступно по кнопке. Досрочный верный ответ сохраняет срок повторения. Подсказка или ошибка возвращают тему на отработку.</details>'
}
function startBlitz(m){
 const deck=blitzList(blitzPool());if(!deck.length)return
 state.mixCycle=((state.mixCycle||0)+1)%1000000
 go('review')
 const now=performance.now()
 sprint={deck,m,count:0,done:0,fresh:0,retry:new Set(),ms:0,last:now,input:now,paused:false}
 blitzResult=null;nextBlitz()
}
function timeBlitz(ms){
 const s=Math.floor(ms/1000);return Math.floor(s/60)+' мин '+String(s%60).padStart(2,'0')+' с'
}
function markBlitz(z,ok,aided){
 if(!sprint||z!==replay)return
 if(!ok||aided)sprint.retry.add(z.n)
 if(ok&&!z.counted){z.counted=true;sprint.done++;if(!aided)sprint.fresh++}
}
function tickBlitz(){
 const a=sprint;if(!a)return
 const now=performance.now()
 if(!a.paused&&!document.hidden&&now-a.input<90000)a.ms+=Math.min(now-a.last,2000)
 a.last=now
 if($('blitzClock'))$('blitzClock').textContent=now-a.input>=90000?'Ожидаем действия':a.m&&a.ms>=a.m*60000?'Время вышло · завершите пробу':timeBlitz(a.ms)+(a.m?' из '+a.m+' мин':'')
}
function nextBlitz(){
 const a=sprint;if(!a)return
 tickBlitz()
 if(a.count>=a.deck.length||a.m&&a.ms>=a.m*60000){endBlitz(true);return}
 const r=a.deck[a.count++];state.recent210.push(r.id);state.recent210=state.recent210.slice(-140);save()
 startSkill23(r.g.id,r.i)
}
function pauseBlitz(){
 tickBlitz();halt();sprint.paused=!sprint.paused;sprint.input=performance.now();render(true)
}
function endBlitz(show=true){
 const a=sprint;if(!a)return
 tickBlitz()
 blitzResult={ms:a.ms,count:a.count,fresh:a.fresh,done:a.done,retry:[...a.retry],reason:a.done>=a.deck.length?'Все доступные задания выполнены':a.m&&a.ms>=a.m*60000?'Время занятия прошло':'Тренировка остановлена'}
 sprint=null;halt();replay=null
 if(show)go('blitz')
}
function blitzRound(){
 const a=sprint,r=a.deck[a.count-1]
 return '<div class="book-summary"><b>БЛИЦ · '+a.count+' из '+a.deck.length+'</b><span id="blitzClock">'+timeBlitz(a.ms)+'</span><button onclick="pauseBlitz()">'+(a.paused?'Продолжить':'Пауза')+'</button></div>'+
 (a.paused?'<h2>Перерыв</h2>':'<h1>Урок '+unit(r.g.page)+' · '+r.mode+'</h1>'+settings()+exerciseII().replace('<button onclick="go(\'review\')">К повторению</button>',''))+
 '<div class="actions">'+(!replay.e.ok&&!a.paused?'<button onclick="sprint.retry.add(replay.n);nextBlitz()">Пропустить</button>':'')+'<button class="soft" onclick="endBlitz()">Завершить и посмотреть итог</button></div>'
}
for(const ev of ['pointerdown','keydown','input','visibilitychange','wheel'])document.addEventListener(ev,()=>{if(sprint){tickBlitz();sprint.input=performance.now()}},{passive:true})
setInterval(tickBlitz,1000)

function warmPlan22(count){
 if(!count)return ''
 const phase=state.done[22]===true?2:state.done[8]===keys[8]&&state.done[6]===keys[6]?1:0
 const sets=[
 [
 ['От буквы к звуку','Покажите по очереди A, M, I. Для каждой назовите букву, затем отдельно произнесите звук. Когда смыкаются губы?','У M имя /ɛm/, отдельный согласный /m/. В конце не добавляйте гласный.'],
 ['Ряд для чтения','Соедините /m/ сначала с /a/, затем с /i/. Прочитайте ma, mi, ma·mi, mi·ma, ma·ma и mi·mi. Точка внутри группы только разделяет слоги.','После смычки губ в каждом слоге идёт один гласный. Смена порядка в ma·mi даёт mi·ma.'],
 ['Без букв','Закройте ряд выше. Произнесите слог с /i/, за ним слог с /a/. Во втором замените /a/ на /i/. Как изменилось движение губ?','Получилось mi·ma, затем mi·mi. Между гласными губы снова смыкаются для /m/.'],
 ['По памяти','Придумайте два учебных имени из ma и mi. Запишите их с заглавной буквы. Во втором поменяйте порядок разных слогов.','Например, Mami и Mima. В этих учебных именах по два гласных и две смычки губ.'],
 ['Объясните другому','Ученик пытается прочитать mi как «эм-и». Объясните ему расхождение. Составьте новый ряд из трёх слогов и прочитайте.','Убираем начальный гласный из названия M. Остаётся /m/. Для mi·ma·mi нужны три смычки губ.']
 ],[
 ['Слух и движение','Сначала закройте глаза и прослушайте ряд ниже. Сколько раз слышен /m/? Сопоставьте каждый звук с движением губ.','В последовательности ma, mi, ami, mi — четыре /m/. В ami звук стоит между гласными.','list24:ma|mi|ami|mi'],
 ['Чтение новых имён','Прочитайте по слогам учебные имена Mami, Mima, Mimami и Mamima. Совпадает ли средний слог у двух длинных имён? Измените только этот слог в двух длинных именах.','Mi·ma·mi и Ma·mi·ma. Средние слоги разные. После замены получаются Mi·mi·mi и Ma·ma·ma.'],
 ['Преобразование','Скажите ami. Сохраните первый гласный, замените только гласный в последнем слоге. Верните прежний звук. Какое сочетание означает «друг»?','Из /a.mi/ получаем учебную цепочку /a.ma/. Значение «друг» у ami.'],
 ['Диктант','Не читая вслух, запишите три услышанные группы на одной строке. Поставьте границы слогов.','Mi·mi, a·mi, ma. Сверьте начало каждой группы.','list24:Mimi|ami|ma'],
 ['Восстановите правило','По памяти запишите слово «друг» и новое учебное имя из трёх слогов. Объясните, почему названия букв не складываются в слово.','ami. Имя можно построить, например, из ma·ma·mi. Для M в слоге нужен только согласный /m/.']
 ],[
 ['Слух без текста','Прослушайте три фразы. Запишите по-русски, какие два сообщения относятся к одному человеку.','Первое и третье — о Лиле. В середине читает Мила.','list24:Lila parle.|Mila lit.|Lila lit.'],
 ['Чтение','Прочитайте учебные имена Lamila, Milami, Mitali. Затем прочитайте Lila lit. и Mila parle. Чем последняя буква в lit отличается от t в Mitali?','В учебном имени Mi·ta·li за t следует гласный. В lit буква t на конце молчит.'],
 ['Устная замена','Мила говорит. Смените только имя. Затем только действие. Верните первое имя и сохраните последнее действие. Все четыре фразы произнесите без чтения.','Mila parle. Lila parle. Lila lit. Mila lit. Меняйте только одну часть за шаг.'],
 ['Своя миниатюра','Лила читает, а Мила говорит. Напишите это двумя фразами, начав с Милы. Дальше поменяйте занятия и начните с Лилы.','Mila parle. Lila lit. Lila parle. Mila lit. В начале каждой фразы имя с заглавной буквы.'],
 ['Редактор','Исправьте «mila li. Lila parl.» Объясните каждое исправление. Затем продиктуйте две новые фразы себе и запишите после паузы.','Mila lit. Lila parle. В начале имени заглавная буква, конечные t и e сохраняются на письме.']
 ]]
 state.warm22??=[]
 return '<details class="plan22" '+(count<40?'open':'')+'><summary>Первые уроки · занятие на 30 минут</summary><p>Пять разных задач по материалу главы I. Минуты даны для ориентира. В каждом блоке оставьте время на объяснение вслух и сверку с образцом. Здесь работает самопроверка. Серия БЛИЦА запускается отдельно.</p>'+sets[phase].map(([name,q,why,track],i)=>{
  const k=phase*5+i
  return '<details><summary>'+[5,7,8,5,5][i]+' мин · '+name+'</summary><p>'+q+'</p>'+(track?'<button data-study-blind class="audio" onclick="play(\''+track+'\',this,()=>this.dataset.played=1)">▷　Слушать</button>':'')+'<label class="book-field">Ваша запись<textarea rows="2" maxlength="520" oninput="state.warm22['+k+']=this.value;save()">'+esc(state.warm22[k]||'')+'</textarea></label><div class="actions"><button class="soft" onclick="warmAnswer22(this,'+k+')">Сверить после попытки</button></div><div class="note" hidden>'+why+'</div></details>'
 }).join('')+'</details>'
}
function warmAnswer22(btn,k){
 const snd=btn.closest('details').querySelector('[data-study-blind]')
 if(snd&&!snd.dataset.played){msg('Сначала дослушайте запись.');return}
 const el=btn.closest('details').querySelector('textarea')
 if(!el.value.trim()){msg('Сначала запишите свой ответ или пояснение.');el.focus();return}
 btn.parentElement.nextElementSibling.hidden=false
}

