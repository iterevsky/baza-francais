'use strict';
// Отдельный набор для повторения. Индекс страницы остаётся адресом объяснения.
for(const n of [29,36])for(const q of itemsII[n]){q.read=true;q.word=true}
itemsII[51][0].read=true
for(const t of itemsII[39])t.lower=true
itemsII[27][2].lower=itemsII[27][3].lower=true
const skills23=Object.create(null), byPage23=Object.create(null)
function skill23(id,name,bank,ix){
 const page=parseInt(id,10)
 const group=skills23[id]={id:String(id),page,name,bank,ix:ix||drillsII[page]?.map((_,i)=>i)||[0]}
 ;(byPage23[page]??=[]).push(group)
}
function reading23(w,choices,ans,why){
 return {...pickII(w,choices,ans,why,w),read:true,word:true}
}
function dictation23(text,why,audio=text){
 return typeII('Запишите услышанное предложение целиком.',text,why,audio)
}
function sound23(text,options,ans,why,second=''){
 return pickII('Что вы услышали?',options,ans,why,text,text+second)
}
function known23(noun,meaning,a,reason){
 return {...pickII(meaning+'<div class="fr big gapII">… '+noun+'</div>',['le','la','un','une'],a,reason,a+' '+noun),noun}
}
for(const [k,pool] of Object.entries(warmups))skill23(k,'',pool.slice())
warmups[10][0].lower=warmups[13][0].lower=true
skills23[4].bank.unshift(pickII('Какая запись передаёт полное название буквы M?',['/m/','/ɛm/'],'/ɛm/','Название начинается с гласного. В начале mi слышен только согласный.','M'))
skills23[7].bank.unshift(pickII('В каком слоге после /m/ рот открывается для /a/?',['mi','ma'],'ma','У ma второй звук /a/. В mi язык поднят выше.','ma'))
skills23[8].bank.unshift(pickII('Где проходит граница слогов в учебном имени Mima?',['Mim·a','Mi·ma'],'Mi·ma','Один согласный между двумя гласными начинает следующий слог.','Mima'))
skills23[10].bank.unshift(sound23('il',['li','il'],'il','В конце слышно /l/. В начале сразу звучит гласный.'))
skills23[11].bank.unshift(typeII('Запишите имя Мила без точки.','Mila','Сначала губы смыкаются для /m/, затем поднимается язык для /l/.'))
skills23[13].bank.unshift(pickII('В каком примере буква t звучит?',['lit','ta'],'ta','В ta она открывает слог. В форме lit сохраняется только на письме.','ta'))
skills23[15].bank.unshift(typeII('Напишите «Мила читает».','Mila lit.','Сначала имя с заглавной буквы. В глаголе сохраняется немая t.'))
skills23[17].bank.unshift(...['ma','pa'].map(w=>sound23(w,['pa','ma'],w,w==='pa'?'Слышен короткий выход воздуха. При смыкании губ голос ещё не включён.':'До гласного слышно гудение.')))
skills23[20].bank.unshift(typeII('Вместо имени в «Мила говорит» скажите о мужчине «Он говорит». Запишите фразу.','Il parle.','Сначала местоимение со значением «он». Действие остаётся прежним.'))
skill23(23,'Два сообщения по смыслу',[
 typeII('Лила читает. Мила говорит. Запишите по-французски.','Lila lit. Mila parle.','Сначала речь о Лиле. Во второй фразе меняются имя и действие.'),
 typeII('Мила говорит. Лила читает. Запишите обе фразы.','Mila parle. Lila lit.','Не перепутайте порядок имён. В конце обоих глаголов есть немая буква.')])
skill23('27a','Род существительного',[
 pickII('У какого слова по-французски женский род?',['sac','table'],'table','Во французском это la table, хотя по-русски мы говорим «мой стол».','la table'),
 pickII('Какое слово можно поставить после le?',['table','sac'],'sac','Сумка по-французски — le sac. У слова sac мужской род.','le sac')],[0,1])
skill23('27b','Запись с артиклем',[
 typeII('Вы показываете на единственный стол. Запишите «стол» вместе с артиклем.','la table','У table женский род. Оба собеседника видят один и тот же предмет.'),
 typeII('В комнате одна сумка. Вы оба её видите. Запишите «сумка» с артиклем.','le sac','Вспомните род слова sac. Конечная c звучит.')],[2,3])
skill23(28,'Узнать предмет', ['la table','le sac'].map((w,i)=>sound23(w,['Сумка','Стол'],i?'Сумка':'Стол',i?'Слышен конечный /k/.':'В конце слышна группа /bl/.','#2')))
skill23(29,'Прочитать незнакомое сочетание',[
 reading23('lama',['/lam/','/la.ma/','/ma.la/'],'/la.ma/','Лама. Оба a звучат. Между ними один согласный, он начинает второй слог.'),
 pickII('В каком слове согласный на конце слышно, хотя после него написана немая e?',['lac','pile'],'pile','В pile звучит /l/, а e молчит. В lac последняя буква c сама даёт /k/.','pile')])
skill23(32,'Знак и звук',[
 reading23('cape',['/kap/','/sap/','/ka.pe/'],'/kap/','Накидка. Начало ca читается как в café. Конечная e молчит, слышен /p/.'),
 pickII('Какой звук есть в fête, но отсутствует в café?',['/ɛ/','/e/'],'/ɛ/','В fête гласный более открытый. Сравните со словом père.','fête')])
skill23(33,'Услышать гласный',['fè','fa','fé'].map((w,i)=>sound23(w,['fé','fè','fa'],w,['После /f/ звучит более открытый /ɛ/.','Слышен открытый /a/.','После /f/ язык поднят для /e/.'][i])))
skill23(34,'Восстановить написание',[
 typeII('Запишите без артикля «праздник». Вспомните знак над гласным.','fête','Здесь два e. Над первым стоит «крыша», последнее молчит.'),
 typeII('Как пишется слово «отец» без артикля?','père','В этом слове знак над первым e наклонён в другую сторону, чем в café.'),
 typeII('Напишите слово «кофе» без артикля.','café','Последний звук /e/ здесь обозначает é.')])
skill23(36,'U и сочетание ou',[
 reading23('lou',['/ly/','/lu/','/li/'],'/lu/','У сочетания ou один звук. Губы округлены, язык отведён назад.'),
 reading23('lu',['/lu/','/li/','/ly/'],'/ly/','Здесь только u. Округлите губы, оставьте язык впереди.')])
skill23(37,'Губы и язык на слух',['#2','#3'].flatMap(s=>['li','lu','lou'].map((w,i)=>sound23(w,['li','lu','lou'],w,itemsII[37][i].why,s))))
skill23(39,'Диктант по слогам',['mi','mu','mou'].map((w,i)=>typeII('Запишите услышанный слог с начальным m.',w,['После /m/ губы не округляются.','После /m/ звучит /y/. Вспомните lu.','Язык отведён назад. Вспомните сочетание ou.'][i],i?w+'#2':w)))
skill23(43,'Какой предмет имеет в виду говорящий?',[
 known23('rue','Вы вместе смотрите на улицу, где сейчас стоите.','la','У rue женский род. Собеседник понимает, какую улицу вы имеете в виду.'),
 known23('sac','Подойдёт любая сумка. Выбирайте одну из нескольких.','un','Слово sac мужского рода. Конкретную сумку пока не выбрали.'),
 known23('fête','Речь идёт о празднике, который вы уже вместе обсудили.','la','У fête женский род. Праздник знаком обоим.')])
skill23(45,'Услышать артикль',['une rue','la rue','une fête','la fête','le père','un père'].map(w=>article23(w)).concat(['le livre','un livre','le sac','un sac','la table','une table'].map(w=>article23(w,'#2'))))
skill23(46,'Книга в предложении',[
 typeII('Собеседник ещё не знает, о какой книге идёт речь. Напишите «Лила читает книгу».','Lila lit un livre.','После действия укажите, что книга пока не определена.'),
 typeII('Вы оба видите одну книгу. Речь о ней. Напишите «Он читает книгу» с подходящим артиклем.','Il lit le livre.','Начните с Il. Вы оба знаете, какая книга перед вами.')])
skill23('49a','Услышать вопрос',['Tu parles ?','Tu parles.'].map((w,i)=>sound23(w,['Вопрос','Сообщение'],i?'Сообщение':'Вопрос',i?'В конце этой записи голос опускается.':'Слова те же, но в конце голос поднимается.','#2')),[0,1])
skill23('49b','Какое действие вы услышали?',['Elle lit.','Elle parle.'].map((w,i)=>sound23(w,['Говорит','Читает'],i?'Говорит':'Читает',i?'В глаголе слышно /paʁl/.':'В глаголе слышно только /li/.')),[2,3])
skill23('50a','Выбрать лицо',[
 typeII('Lila parle. Замените имя местоимением «она».','Elle parle.','Имя заменили, лицо осталось третьим.'),
 typeII('Tu parles. Теперь сообщите, что она говорит.','Elle parle.','При переходе к «она» меняется местоимение, а у глагола исчезает s.')],[0])
skill23('50b','Письмо при обращении',[
 typeII('Обратитесь к знакомому. Напишите «Ты говоришь» с точкой.','Tu parles.','Для обращения на «ты» в этой форме пишем -es.'),
 typeII('Напишите утверждение вместо вопроса Tu parles ?','Tu parles.','Сохраните оба слова, измените знак.')],[1])
const questionBank23=[typeII('Спросите знакомого «Ты говоришь?» одним изменением интонации. Запишите вопрос.','Tu parles ?','Оставьте окончание -es. Вопрос передаётся интонацией и знаком на письме.')]
skill23('50c','Письменный вопрос',questionBank23,[2])
skill23('51a','Чтение без подсказки',[
 reading23('poule',['/pul/','/pyl/','/pu.le/'],'/pul/','Курица. Сочетание ou даёт /u/, затем слышен /l/. Конечная e молчит.'),
 reading23('belle',['/bel/','/bɛl/','/bɛ.le/'],'/bɛl/','Красивая. Вспомните elle. Две l передают один согласный звук, последняя e молчит.')],[0])
skill23('51b','Диктант с именем',[
 dictation23('Mila lit le livre.','В начале губы смыкаются для /m/. Перед livre слышно /lə/.'),
 dictation23('Lila lit un livre.','Имя начинается с /l/. Перед livre один носовой гласный.')],[1,2])
skill23('51c','Выбор артикля на письме',[
 typeII('Назовите с артиклем улицу, которую вы только что вместе выбрали.','la rue','У rue женский род. Собеседник точно знает, о какой улице речь.'),
 typeII('Для встречи подойдёт любая улица. Запишите «какая-нибудь улица» с артиклем.','une rue','У rue женский род. Выбор открыт.')],[3])
skill23('51d','Вместо имени',[
 typeII('Lila lit un livre. Замените имя словом «она».','Elle lit un livre.','Поменяйте только первое слово. О книге новой информации нет.'),
 typeII('Mila lit le livre. Замените имя местоимением.','Elle lit le livre.','Речь о ней. Сохраните указание на знакомую книгу.')],[4])
skill23('51e','Управлять интонацией и знаком',[typeII('Собеседник переспрашивает «Tu parles ?». Запишите те же слова как спокойное сообщение.','Tu parles.','Теперь голос в конце опускается. Слова те же, на письме нужна точка.')],[5])
skill23('52a','Связать два сообщения',[
 typeII('Сначала «Мила говорит». Затем «Она читает какую-то книгу». Не повторяйте имя.','Mila parle. Elle lit un livre.','Два предложения. Начните второе с Elle, о книге говорите впервые.'),
 typeII('Книга вам обоим знакома. Напишите «Лила читает книгу. Она говорит». Не повторяйте имя.','Lila lit le livre. Elle parle.','Уже в первой фразе книга знакома обоим. Во второй фразе речь всё ещё о Лиле.')])
skill23('52b','Услышать местоимение и артикль',
 ['Il lit le livre.','Elle lit un livre.','Il lit un livre.','Elle lit le livre.'].map(w=>dictation23(w,(w.startsWith('Il')?'В начале /il/. ':'В начале /ɛl/. ')+(w.includes(' un ')?'Дальше слышен носовой гласный перед livre.':'Перед livre слышен /lə/.'))))
// Старая история страницы остаётся в plan. В редакции 2.3 сроки относятся к конкретным умениям.
function load23(v,out){
 if(v.meeting30)out.meeting30=restore30(v.meeting30)
 if(v.ind291)out.ind291=restore291(v.ind291)
 const c29=v.case29
 if(c29&&typeof c29.q==='string'&&typeof c29.p==='string'&&[0,1].includes(c29.index)){
  const asked=c29.asked===true&&normII(c29.q)===visit29,heard=asked&&c29.heard===true
  const choice=heard&&[0,1].includes(c29.choice)?c29.choice:-1
  out.case29={q:c29.q.slice(0,110),p:c29.p.slice(0,110),index:c29.index,choice,asked,heard,done:choice===c29.index&&c29.done===true&&normII(c29.p)===times29[c29.index][2]}
 }
 if(typeof v.call28?.text==='string')out.call28={text:v.call28.text.slice(0,250),checked:v.call28.checked===true}
 out.notes271={};out.last271=[0,1,2,3].includes(v.last271)?v.last271:0
 for(const i of [0,1,2,3]){
  const r=v.notes271?.[i]
  if(typeof r?.text==='string')out.notes271[i]={text:r.text.slice(0,150),checked:r.checked===true}
 }
 out.transfer261={}
 for(const n of [192,212,232]){
  const r=v.transfer261?.[n]
  if(typeof r?.text==='string'&&Number.isInteger(r.i)&&r.i>=0&&r.i<transfer261[n][2].length)out.transfer261[n]={text:r.text.slice(0,170),i:r.i,checked:r.checked===true}
 }
 out.own24={};if(typeof v.story26?.text==='string')out.story26={text:v.story26.text.slice(0,260),checked:v.story26.checked===true};if(typeof v.mail251?.text==='string')out.mail251={text:v.mail251.text.slice(0,150),checked:v.mail251.checked===true}
 for(const n of [72,92,112,132,152,172,192,212,232,252,272,292,312,332,352,372,392,412,432,452,472]){
  const r=v.own24?.[n]
  if(r&&typeof r.text==='string')out.own24[n]={text:r.text.slice(0,150),checked:r.checked===true}
 }
 out.work23={};out.pairRetry=v.pairRetry===true
 for(const k of ['mimi','vowels','gesture','pitch','nasal','lips','subject'])if(v.work23?.[k]===true)out.work23[k]=true
 out.schedule23={}
 for(const [id,g] of Object.entries(skills23)){
  const q=v.schedule23?.[id]
  if(q&&Number.isInteger(q.level)&&q.level>=0&&q.level<=4&&/^\d{4}-\d\d-\d\d$/.test(q.due)){
   out.schedule23[id]={due:q.due,level:q.level,ix:Number.isInteger(q.ix)&&q.ix>=0&&q.ix<g.bank.length?q.ix:-1}
  }
 }
 out.errors23={}
 for(let i=1;i<=121;i++){const e=v.errors23?.[i];if(e&&Number.isInteger(e.n)&&e.n>0&&e.n<=last24&&typeof e.value==='string')out.errors23[i]={n:e.n,value:e.value.slice(0,190),task:typeof e.task==="string"?e.task.slice(0,550):"",aid:!!e.aid}}
 if(!out.origin&&Array.isArray(v.pair23)&&v.pair23.length===2&&v.pair23.every(s=>typeof s==='string'&&/^(Mila|Lila) (parle|lit)\.$/.test(s) )&&v.pair23[0][0]!==v.pair23[1][0]&&v.pair23[0].slice(1)===v.pair23[1].slice(1)&&out.text.free?.trim().replace(/\s+/g,' ').replace(/ \./g,'.')===v.pair23[1])out.pair23=v.pair23
 out.story23=typeof v.story23==='string'?v.story23.slice(0,190):''
 out.script23={}
 for(const id of ['ownII','story23','switch23']){
  const d=v.script23?.[id]
  if(d&&typeof d==='object')out.script23[id]={checked:d.checked===true,failed:d.failed===true,done:d.done===true}
 }
 out.switch23=typeof v.switch23==='string'?v.switch23.slice(0,190):''
 for(const id of ['ownII','story23','switch23']){
  const rec=out.script23[id]
  if(!rec)continue
  rec.done=!!(rec.checked&&analyse23(id,out[id]).ok)
  if(id==='switch23'&&!out.script23.story23?.done){rec.checked=false;rec.done=false}
 }
 out.edition23=v.edition23===true
 const old=v.earlier45
 if(old&&Array.isArray(old))out.earlier45=old.slice(0,4).map(s=>typeof s==='string'?s.slice(0,35):'')
 if(!out.edition23&&v.rounds?.[45]?.order?.length===4){
  out.earlier45=Array.from({length:4},(_,i)=>{
    const e=v.rounds[45].rows?.[i]
    return e?.ok?(e.first?'Сразу верно':'С исправлением'):e?.ok===false?'Ошибка':'Без ответа'
  })
  for(const k of ['first','done','aid'])delete out[k][45]
 }
}
function prepareII(){
 state.plan??={};state.rounds??={};state.schedule23??={};state.work23??={};state.errors23??={};state.script23??={}
 if(state.edition23)return
 for(const g of Object.values(skills23)){
  const n=g.page,p=state.plan[n]
  if(n===45||n>=52||n===23)continue
  if(n<23){
   if(p||state.done[n]!=null){
    const ok=state.done[n]===keys[n]&&state.first[n]===keys[n]&&!state.aid[n]
    state.schedule23[g.id]={level:p?.level??(ok?1:0),due:p?.due||dueDay(ok?1:0),ix:-1}
   }
   continue
  }
  const rows=g.ix.map(i=>state.rounds[n]?.rows[i])
  const missed=rows.some(e=>e?.ok===false||e?.aid||e?.first===false)
  const done=rows.every(e=>e?.ok)
  if(!missed&&!done&&!p)continue
  if(p&&byPage23[n].length===1)state.schedule23[g.id]={level:p.level,due:p.due,ix:-1}
  else if(done||missed)state.schedule23[g.id]={level:0,due:dueDay(),ix:-1}
 }
 state.edition23=true
}
function schedule23(g,ok,i=-1){
 const old=state.schedule23[g.id],today=dueDay()
 // Старая страница остаётся открытой с ответами. Поднять интервал может только отдельная проба.
 if(ok&&old&&(i<0||old.due>today)){if(i>=0)old.ix=i;return}
 const level=ok?Math.min((old?.level||0)+1,4):0
 state.schedule23[g.id]={level,due:dueDay([0,1,3,7,14][level]),ix:i<0?(old?.ix??-1):i}
}
function rememberII(n,ok,aided=false){
 const g=byPage23[n]?.[0];if(g){journalBook(g,ok,aided,false);schedule23(g,ok&&!aided)}
}
function record23(z,ok,aided){
 if(!z.r){
  const g=skills23[z.skill]
  if(sprint)markBlitz(z,ok,aided)
  journalBook(g,ok,aided,true,z)
  schedule23(g,ok&&!aided,z.i)
  // Не выдаём только что показанный образец повторно за независимую пробу.
  if(ok&&aided&&g.bank.length===1)state.schedule23[g.id].due=dueDay(1)
  return
 }
 const g=byPage23[z.n].find(g=>g.ix.includes(z.i)),rows=g.ix.map(i=>z.r.rows[i])
 journalBook(g,ok,aided,false,z)
 if(!ok||aided)schedule23(g,false)
 else if(rows.every(e=>e.ok&&e.first&&!e.aid))schedule23(g,true)
}
function availableII(){
 return Object.values(skills23).filter(g=>state.seenPages[g.page]&&(g.page!==52||state.script23.ownII?.done||state.script23.story23?.done||state.schedule23[g.id])).sort((a,b)=>a.page-b.page)
}
function dueList(){return availableII().filter(g=>touchedBook(g)&&state.schedule23[g.id]?.due<=dueDay()).sort((a,b)=>state.schedule23[a.id].due.localeCompare(state.schedule23[b.id].due))}
function unfinished23(){
 return [...tasks,23,52].sort((a,b)=>a-b).filter(n=>{
  if(!state.seenPages[n])return false
  if(n===23)return !state.pair23
  if(n===52)return Object.keys(episodes23).some(k=>!state.script23[k]?.done)
  return itemsII[n]?!state.rounds[n]?.rows.every(e=>e.ok):state.done[n]!==keys[n]
 })
}
function resume23(){
 const n=unfinished23().find(i=>i!==state.step)
 return n?'<div class="line"><button class="link" onclick="go('+n+')">Вернуться к заданию · стр. '+n+'</button></div>':''
}
function matches23(t,s,n){
 const v=normII(s),a=normII(t.ans)
 if(n>52&&!t.opts)return accept24(t,v,a)
 if(!t.opts&&!t.lower&&/^[a-z]/.test(a))return v===a||v===a[0].toUpperCase()+a.slice(1)
 return v===a
}
function reveal23(){
 const z=queryII()
 if(z.item.audio&&!z.e.heard){msg('Сначала дослушайте запись.');return}
 if([75,77,145,147].includes(z.n)&&z.item.opts){
  if(!z.e.forecast?.trim()){msg('Сначала ответьте на короткий вопрос или выберите «Пока не знаю».');return}
  z.e.probe=gradeProbe(z.n,z.item,z.e.forecast)
  const box=$('probe22')
  if(box)box.outerHTML='<p id="ownProbe">'+probeResult(z.n,z.item,z.e)+'</p>'
 }
 z.e.revealed=true;save();$('reveal23').hidden=true;$('answerII').hidden=false
 $('answerII').querySelector('button')?.focus({preventScroll:true})
}
function aidWhenLeaving23(){
 if(typeof screen!=='number')return
 if(itemsII[screen]){
  const z=queryII();if(z.e.ok)return
  z.e.aid=true;record23(z,false,true)
 }else if(tasks.includes(screen)&&state.done[screen]!==keys[screen]){state.aid[screen]=true;rememberII(screen,false)}
 save()
}
function startSkill23(id,i){
 halt()
 const g=skills23[id],pool=g.bank,prev=state.schedule23[id]?.ix??-1
 let j=i??(prev+1)%pool.length
 if(i==null&&prev<0&&[12,17,21,28,33,37,39,45,49,51,52].includes(g.page)&&!(g.id==='51a'))j=Math.floor(Math.random()*pool.length)
 const item=pool[j].opts?{...pool[j]}:pool[j]
 if(item.opts)item.opts=shuffleII(item.opts)
 replay={skill:g.id,n:g.page,i:j,e:{},item}
 render(true)
}
function beginII(n,i){const g=byPage23[n]?.[0];if(g)startSkill23(g.id,i)}
function continueII(){
 if(sprint){nextBlitz();return}
 const a=availableII(),next=dueList().find(g=>g.id!==replay.skill)
 if(next)startSkill23(next.id)
 else if(state.schedule23[replay.skill]?.due<=dueDay()&&a.length)startSkill23(replay.skill)
 else go('review')
}
function reviewII(){
 if(replay)return settings()+'<div class="k">Урок '+unit(replay.n)+' · По памяти</div><h2>'+skillLabel23(skills23[replay.skill])+'</h2>'+exerciseII()+'<div class="actions"><button onclick="go(\'review\')">Все темы</button><button onclick="go('+replay.n+')">К разбору в уроке</button></div>'
 const all=availableII(),due=dueList()
 const row=(g,main=false)=>{
  const p=state.schedule23[g.id]
  const when=p?(p.due<=dueDay()?'Сегодня':'Повторить '+p.due.split('-').reverse().join('.')):(!g.ix.length?'Дополнительное умение':solvedBook(g)?'Выполнено в уроке':touchedBook(g)?'Была попытка':'Только открыто')
  return '<button class="'+(main?'btn':'journal')+'" onclick="startSkill23(\''+g.id+'\')">'+(main?'Начать повторение':skillLabel23(g)+'<small>Стр. '+g.page+' · '+when+'</small>')+'</button>'
 }
 const open=unfinished23()
 return (typeof transferReminder2102==='function'?transferReminder2102():'')+(state.seenPages?.[412]||state.ind291?trial291():'')+'<p>Сначала попробуйте ответить по памяти. Задания из уроков и результаты повторения сохраняются отдельно.</p>'+
 (due.length?board('<div class="badge">Сегодня · '+due.length+'</div><h2>'+skillLabel23(due[0])+'</h2>'+row(due[0],true)+(due.length>1?'<details><summary>Все задания на сегодня</summary>'+due.map(g=>row(g)).join('')+'</details>':'')):
 board('<h2>'+(all.length?'На сегодня заданий нет':'Первые шаги')+'</h2>'+(all.length?'<p>Для дополнительной практики выберите тему ниже.</p>':nextBtn(state.step||1,state.step?'К уроку':'Начать обучение'))))+
 (open.length?'<details><summary>Остались в уроках · '+open.length+'</summary>'+open.map(entry).join('')+'</details>':'')+
 '<details><summary>Как работает повторение</summary><p>После ошибки или подсказки вернитесь к этому умению сегодня. Если другой пробы пока нет, после исправления задание вернётся завтра. Продлить интервал можно только в разделе повторения, где нет заполненного ответа. После верного ответа с первой попытки интервалы растут от одного дня до трёх, семи и четырнадцати. Досрочная тренировка не отодвигает срок. Чтение, слух и письмо в смешанной проверке возвращаются отдельно.</p></details>'+
 (all.length?'<h2>По урокам</h2>'+units.slice(1).map((s,i)=>{const list=all.filter(g=>unit(g.page)===i+1);return list.length?'<details><summary>'+s+'</summary>'+list.map(g=>row(g)).join('')+'</details>':''}).join(''):'')+
 (state.seenPages[7]?'<h2>Устная самопроверка</h2>'+practice():'')
}
function skillLabel23(g){return g.name||title[g.page]}
function newProbe(){go('review');if(state.seenPages[22])beginII(22);else if(state.seenPages[23])beginII(23)}
function pair23(){
 if(state.origin)return '<div class="note">Первая фраза — <i lang="fr">'+esc(state.origin[0])+'</i>. Теперь измените только имя.</div>'
 return state.pair23?'<div class="note ok"><b>Смена имени выполнена</b><p lang="fr">'+state.pair23.join(' ')+'</p>'+state.pair23.map(w=>aud(w,w)).join(' ')+'</div>':'<small>Смена имени пока не завершена. Проверьте обе фразы в задании выше.</small>'
}
const episodes23={
 ownII:['Сообщение и вопрос','Собеседник не знает, о какой книге идёт речь. Напишите «Мила читает книгу. Она говорит. Ты говоришь?». Можно заменить Милу Лилой. В вопросе сохраните обычный порядок слов.','Три фразы по-французски'],
 story23:['Другая ситуация','Вы с собеседником вместе выбрали книгу. Речь именно о ней. Переведите только две фразы «Лила говорит. Она читает книгу».','Две связанные фразы'],
 switch23:['Измените одно условие','Теперь представьте другого собеседника. Он знает, о ком речь, но понятия не имеет, какую книгу она читает. Как изменится вторая фраза? Сохраните местоимение и действие.','Только второе предложение']
}
function analyse23(id,value){
 const s=normII(value||'').replace(/\s+\./g,'.'),name=/^lila\b/i.test(s)?'Lila':'Mila'
 const expected=id==='ownII'?[name+' lit un livre.','Elle parle.','Tu parles ?']:id==='story23'?['Lila parle.','Elle lit le livre.']:['Elle lit un livre.']
 const lines=s.match(/[^.?!]+[.?!]?/g)?.map(v=>v.trim()).filter(Boolean)||[]
 if(!s)return {hint:'Сначала запишите свой вариант.'}
 if(/[а-яё]/i.test(s))return {hint:'В ответе осталась кириллица. Французские буквы есть под полем.'}
 if(lines.length!==expected.length||lines.join(' ')!==s)return {hint:'Проверьте границы фраз. '+(id==='ownII'?'Два сообщения с точкой и один вопрос.':id==='story23'?'Два предложения с точкой в конце каждого.':'Запишите одно предложение с точкой.')+' Между предложениями нужен пробел.'}
 for(const [i,y] of expected.entries()){
  let x=lines[i];if(x===y)continue
  const a=x.replace(/\s*[.?!]$/,'').split(' '),b=y.replace(/\s*[.?!]$/,'').split(' ')
  let hint
  if(x.toLowerCase()===y.toLowerCase())hint='Слова верны. Начните предложение с заглавной буквы, а остальные слова напишите со строчной.'
  else if(a.join(' ')===b.join(' '))hint=y.endsWith('?')?'Слова и окончание верны. Вы переспрашиваете. Измените только знак в конце и поднимите голос.':'Слова верны. Здесь вы сообщаете факт. В конце поставьте точку.'
  else if(a[0]!==b[0])hint=b[0]==='Tu'?'Теперь вы обращаетесь к знакомому на «ты». Вспомните второе лицо на стр. 47.':b[0]==='Elle'?'Речь о той же героине. Замените имя французским словом «она».':id==='ownII'?'Начните с одного из двух имён. Проверьте написание и заглавную букву.':'Перечитайте, кто говорит в этой ситуации. Начните с её имени.'
  else if(a[1]!==b[1]){
   if(b[1]==='lit')hint=a[1]==='li'?'Слышно /li/, но в форме «читает» на конце остаётся немая t.':'Действие здесь — «читает». Вспомните его на стр. 13.'
   else if(b[1]==='parles')hint=a[1]==='parle'?'Вы верно выбрали tu. В форме «говоришь» после e нужна немая s. Сравните формы на стр. 47.':'После обращения на «ты» поставьте форму «говоришь» с окончанием -es.'
   else hint=a[1]==='parles'?'Речь о ней. В этой форме после e нет s.':'Нужен глагол «говорит» в третьем лице. В его конце пишется немая e.'
  }else if(b.length===4&&a[2]!==b[2]){
   if(a[2]==='la'||a[2]==='une')hint='У слова livre в значении «книга» мужской род. Вспомните две формы для мужского рода и выберите по смыслу.'
   else if(a[2]==='un'||a[2]==='le')hint=b[2]==='le'?'Род вы выбрали верно. Книгу уже выбрали вместе, собеседник знает, какую именно. Как на это указать?':'Род верен. Может ли собеседник понять, какую именно книгу она читает? Сейчас ему не хватает сведений.'
   else hint='Между действием и словом «книга» нужен артикль. Сначала определите род, затем решите, знает ли собеседник книгу.'
  }else if(b.length===4&&a[3]!==b[3])hint='Первые три слова верны. Проверьте написание слова «книга». В конце пишется немая e.'
  else hint='Проверьте, сколько слов в этой фразе. В нашей модели их '+b.length+'.'
  return {hint,part:i+1}
 }
 return {ok:true,lines:expected}
}
function scriptResult23(id){
 const rec=state.script23[id]
 if(!rec?.checked)return ''
 const a=analyse23(id,state[id])
 if(!a.ok)return '<div class="note wrong"><b>'+(a.part?'Фраза '+a.part:'Проверьте запись')+'</b>'+a.hint+'</div>'
 const why=id==='ownII'?'Сначала названа героиня. Затем речь всё ещё о ней, а в вопросе мы обращаемся к собеседнику.':id==='story23'?'Имя сменилось на elle. Знакомую обоим книгу выделяет le.':'Изменилось только то, что знает собеседник. Род слова livre и глагол остались прежними.'
 return '<div class="note ok"><b>'+(rec.failed?'Верно после исправления':'Верно')+'</b>'+why+'</div><div class="actions">'+a.lines.map((w,i)=>aud(w,a.lines.length===1?'Слушать':i===2?'Вопрос':'Фраза '+(i+1))).join('')+'</div>'+
 (id==='switch23'?'<div class="delta23" lang="fr">Elle lit <strong>le</strong> livre.<br>Elle lit <strong>un</strong> livre.</div>':'')
}
function scriptInput23(id){
 const [name,q,label]=episodes23[id]
 return '<section class="writing23"><h2>'+name+'</h2><p>'+q+'</p><label for="'+id+'">'+label+'</label><textarea lang="fr" class="scribble" rows="'+(id==='switch23'?2:3)+'" maxlength="190" autocomplete="off" spellcheck="false" autocapitalize="sentences" id="'+id+'" oninput="editScript23(this)">'+esc(state[id]||'')+'</textarea>'+keypadII(52,id)+
 '<div class="actions"><button class="btn" onclick="checkOwnII(\''+id+'\')">Проверить</button><button onclick="clearOwnII(\''+id+'\')">Заново</button></div><div aria-live="polite" id="'+slot23(id)+'">'+scriptResult23(id)+'</div></section>'
}
function slot23(id){return id==='ownII'?'ownResult':id+'Result'}
function editScript23(el){
 const id=el.id,rec=state.script23[id]??={}
 state[id]=el.value;rec.checked=false;rec.done=false
 if(id==='story23'){
  $('second23').hidden=true
  const next=state.script23.switch23
  if(next){next.done=false;next.checked=false}
  $(slot23('switch23')).textContent=''
 }
 $(slot23(id)).textContent=''
 $('summary23').innerHTML=summary23()
 save()
}
function clearOwnII(id='ownII'){
 $(id).value='';editScript23($(id));$(id).focus()
}
function checkOwnII(id='ownII'){
 const v=$(id).value,rec=state.script23[id]??={}
 state[id]=v
 const a=analyse23(id,v)
 rec.checked=true;rec.done=!!a.ok
 if(a.ok){
  rec.done=true
  journalBook(skills23['52a'],true,!!rec.failed,false)
  if(id==='ownII')schedule23(skills23['52a'],!rec.failed)
  if(id==='story23')$('second23').hidden=false
  if(id==='switch23'&&!state.schedule23['52b'])state.schedule23['52b']={level:0,due:dueDay(1),ix:-1}
 }else if(v.trim()){
  rec.failed=true;mistake23(52,v,id);journalBook(skills23['52a'],false,false,false);schedule23(skills23['52a'],false)
  if($('addBook'))$('addBook').innerHTML='<button onclick="attach23(52,this)">Добавить ошибку со стр. 52</button>'
 }
 save();$(slot23(id)).innerHTML=scriptResult23(id);$('summary23').innerHTML=summary23()
 $(slot23(id)).scrollIntoView({block:'nearest'})
}
function summary23(){
 const count=roundsII.filter(n=>state.rounds[n]?.rows.every(e=>e.ok)).length
 return '<div><b>Серии упражнений · '+count+' из '+roundsII.length+'</b><small>Включая ответы после исправлений.</small></div>'+
 Object.keys(episodes23).map(id=>'<div><b>'+episodes23[id][0]+'</b><small>'+(state.script23[id]?.done?'Выполнено':state.script23[id]?.checked&&state[id]?.trim()?'Проверьте ответ':state[id]?.trim()?'Черновик':'Ещё не выполнено')+'</small></div>').join('')
}
function finishII(){
 return '<p>В первой записи соедините два сообщения и вопрос. Во второй напишите две связанные фразы. Когда обе фразы во второй записи будут верны, откроется третье задание. В нём измените только последнее предложение. После верного ответа можно послушать запись. Мастерская речи и самостоятельная проба — по желанию.</p>'+
 board(scriptInput23('ownII'))+board(scriptInput23('story23')+'<div id="second23" '+(!state.script23.story23?.done?'hidden':'')+'>'+scriptInput23('switch23')+'</div>')+
 '<details><summary>Проверка понимания · по желанию</summary><div>'+meaning23()+'</div></details>'+
 '<h2>Что осталось повторить</h2><div id="summary23">'+summary23()+'</div>'+
 sections.filter(([n])=>n<=52).map(([n,t])=>'<details><summary>'+t+'</summary>'+summary(unit(n))+'</details>').join('')+
 '<p>Вы дошли до конца второй главы. Перед следующей главой можно сделать перерыв. Сначала попробуйте объяснить, как сказать «она говорит» и «ты говоришь». Впереди — «я говорю».</p>'
}

function oldRound23(){
 const x=state.earlier45
 if(!x)return ''
 return '<details><summary>Ваши ответы в предыдущей редакции</summary><p>В старой серии было четыре сочетания. Здесь проверяется сам артикль. Четыре прежних результата сохранены отдельно.</p>'+['un livre','le livre','une table','un sac'].map((v,i)=>'<p><i lang="fr">'+v+'</i> · '+esc(x[i]||'Без ответа')+'</p>').join('')+'</details>'
}

// Здесь проверяем смысл знакомых слов в новом сочетании, без оценки произношения.
function meaning23(k=0){
 const reader=k%2?'Lila':'Mila', speaker=k%2?'Mila':'Lila'
 const known=!!(k&2), verb=reader+' lit ', reading=verb+(known?'le':'un')+' livre.', speaking=speaker+' parle.'
 const text=(k===1||k===2)?reading+' '+speaking:speaking+' '+reading
 const reply=(n,caption)=>'<button type="button" class="soft" onclick="chooseMeaning23(this,'+n+')">'+caption+'</button>'
 return '<div class="sense23" data-set="'+k+'"><p>Прочитайте или прослушайте две фразы. Переводить каждое слово не обязательно.</p>'+
 '<div class="delta23" lang="fr">'+text+'</div><div class="actions">'+aud(text,'Слушать обе фразы')+'</div>'+
 '<div class="ask23"><b>Кто читает?</b><div class="actions">'+reply(0,'Мила')+reply(1,'Лила')+'</div><div role="status"></div></div>'+
 '<div class="ask23" hidden><b>Как говорящий представляет книгу?</b><div class="actions">'+reply(2,'Какая-то книга')+reply(3,'Та самая книга')+'</div><div role="status"></div></div>'+
 '<div class="contrast23" hidden><p>Сравните. Что изменится, если заменить только артикль?</p>'+
 '<div class="delta23" lang="fr">'+verb+'<strong>'+(known?'le':'un')+'</strong> livre.<br>'+verb+'<strong>'+(known?'un':'le')+'</strong> livre.</div>'+
 '<div class="actions">'+aud(reading+' '+verb+(known?'un':'le')+' livre.','Сравнить на слух')+'</div>'+
 '<p>В обоих случаях читает '+(k%2?'Лила':'Мила')+'. Меняется то, как мы указываем на книгу. По-русски обе фразы можно перевести одинаково.</p>'+
 '<button type="button" class="soft" onclick="nextMeaning23(this)">Другой текст</button></div></div>'
}
function chooseMeaning23(button,n){
 const area=button.closest('.sense23'),box=button.closest('.ask23'),k=Number(area.dataset.set)
 const first=n<2,known=!!(k&2),right=first?n===k%2:n===(known?3:2)
 let why
 if(first)why=right?'Верно. Перед <i>lit</i> («читает») стоит имя '+(k%2?'Lila':'Mila')+'.':'Это имя стоит перед <i>parle</i> («говорит»). Найдите <i>lit</i> и посмотрите, кто выполняет это действие.'
 else if(right)why=known?'Верно. С <i>le</i> говорящий рассчитывает, что собеседнику понятно, о какой книге речь.':'Верно. Здесь <i>un</i> вводит книгу в рассказ. Уточнять, какую именно, пока не нужно.'
 else why=known?'Обратите внимание на <i>le</i> перед <i>livre</i>. Собеседник может понять, о какой книге речь.':'Перед <i>livre</i> стоит <i>un</i>. Говорящий не уточняет, что это за книга.'
 const note=box.querySelector('[role="status"]')
 note.className='note '+(right?'ok':'wrong')
 note.innerHTML=why
 if(right){
  for(const b of box.querySelectorAll('button'))b.disabled=true
  const next=box.nextElementSibling
  next.hidden=false
  next.querySelector('button').focus({preventScroll:true})
  next.querySelector('button').scrollIntoView({block:'nearest'})
 }else note.scrollIntoView({block:'nearest'})
}
function nextMeaning23(button){
 halt()
 const box=button.closest('.sense23'),container=box.parentElement
 container.innerHTML=meaning23((Number(box.dataset.set)+1)%4)
 container.querySelector('.audio').focus({preventScroll:true})
 container.scrollIntoView({block:'start'})
}
