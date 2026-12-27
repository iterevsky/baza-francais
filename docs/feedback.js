'use strict';
// Условия и разборы 2.10.2. Номера основных проб и ключи расписания не меняются.
;(()=>{
 const originalAccept=accept24, originalHint=hint24, originalAdvice=adviceII, originalExercise=exerciseII
 const forms=new WeakMap()
 // Карточка повторения может появиться без вступления к странице.
 // Нужный контекст даём в самом вопросе, не раскрывая запись.
 const repeat=(id,i)=>skills23[id].bank[i-1]
 skills23['82b'].name='Записать реплику или сочетание'
 // Non, merci. появляется только после объяснения на с. 86, в том числе в 87b.
 Object.assign(repeat('82b',2),{
  q:'Прислушайтесь к первому звуку. Запишите три слова со строчной буквы, без точки.',
  ans:'sans le livre',audio:'sans le livre',track:'sans le livre',lower:true,
  why:'В начале слышно /s/. В слове sans первая s звучит, последняя нет. Сравните с dans, где в начале слышно /d/.'
 })
 Object.assign(repeat('67',2),{
  q:'Речь об одной женщине. Запишите сообщение с заглавной буквы и точкой. Отделите слова пробелами.',
  why:'Одна женщина — elle. Перед звуком /ʃ/ по одному /ɛl/ нельзя определить число. Здесь его задаёт ситуация. В cherche после второго ch пишется немая e.'
 })
 repeat('92',1).q='Друг помогает искать книгу. Где он предлагает её поискать?'
 itemsII[195][0].q='Кого обозначает местоимение в реплике по телефону?'
 const counterOffer=itemsII[292][1]
 const offerLabel=text=>text==='Перенёс на восемь'?'Предложил встретиться в восемь':text==='Перенёс на десять'?'Предложил встретиться в десять':text
 counterOffer.opts=counterOffer.opts.map(offerLabel)
 counterOffer.ans=offerLabel(counterOffer.ans)
 counterOffer.why='Собеседник отказался от встречи в девять и предложил десять часов. Согласия пока нет. Подтвердить встречу можно словами «D’accord, à dix heures !»'
 // При восстановлении старой попытки подсветить тот же выбор под новой подписью.
 const previousClean=cleanII
 cleanII=function(v,out){
  previousClean(v,out)
  const row=out.rounds[292]?.rows[1]
  if(row?.text)row.text=offerLabel(row.text)
 }
 const radioNow=repeat('315c',1)
 radioNow.q='Вы звоните другу и спрашиваете, чем он занят в эту минуту. Что он сообщает о радио?'
 radioNow.why='Собеседник говорит о том, что делает сейчас. Время уточнил Ваш вопрос о том, чем друг занят в эту минуту. Та же форма présent может описывать привычку.'
 skills23['315c'].bank.push({...radioNow,
  q:'Друг рассказывает о своём обычном воскресенье. Что Вы узнали о его утре?',
  opts:['По воскресеньям он слушает радио.','Он слушает радио прямо сейчас.','По воскресеньям он смотрит фильм.'],ans:'По воскресеньям он слушает радио.',
  why:'J’écoute la radio. Здесь это привычка. Её выдаёт вопрос об обычном воскресенье. Если спросить о занятии в эту минуту, те же слова будут означать «Я сейчас слушаю радио».'
 })
 repeat('360c',1).q='В вопросе «Est-ce que Paul a la carte ?» замените имя на местоимение «он». Запишите весь вопрос.'
 for(const t of [itemsII[412][2],repeat('322b',2),repeat('412c',1)])t.q+=' Музей уже выбран.'
 Object.assign(repeat('377c',2),{
  q:'Вы вместе выбрали один музей. Скажите другу «Ты можешь посетить этот музей». Начните с Tu, используйте visiter и определённый артикль. В конце поставьте точку.',
  why:'Говоря с другом, используйте tu peux. За ним следует инфинитив visiter. Вы уже выбрали музей, поэтому le musée. Если подойдёт любой, получится un musée.'
 })
 Object.assign(repeat('382b',2),{
  q:'Вы с друзьями уже выбрали музей. Сообщите «Мы можем посетить этот музей». Начните с Nous, используйте visiter и определённый артикль. В конце поставьте точку.',
  why:'В группе Вы говорите от первого лица множественного числа — nous pouvons. Второй глагол остаётся в инфинитиве. Уточнение о сделанном выборе даёт le musée.'
 })
 for(const id of ['457c','462c'])repeat(id,1).q+=' Напишите полное предложение с точкой, число передайте словами.'
 repeat('345c',2).q='Вы сказали «Я люблю слушать радио». Теперь скажите это от всей группы. Замените «я» на «мы», начните с Nous и используйте aimer.'
 for(const id of ['392c','412c'])repeat(id,2).q+=' Поставьте день в начало с запятой или перед указанием часа. Напишите время словами.'
 repeat('412c',2).q+=' Говорите от лица группы с местоимением nous.'
 repeat('167',2).q='У друга нет ни одной книги. Скажите ему об этом. Начните с Tu. Можно передать как «У тебя нет книги» или «У тебя нет книг».'
 repeat('167',2).why='В отрицании перед livre и livres здесь стоит de. Единственное число указывает на отсутствие даже одного экземпляра, множественное — на отсутствие книг вообще.'
 const active=new Map()
 for(const [n,p] of Object.entries(pages24)){
  if(p.items)for(const t of [...p.items,...p.review])active.set(t,+n)
 }
 for(const g of Object.values(skills23))for(const t of g.bank)active.set(t,g.page)
 const lowerFirst=s=>s[0].toLowerCase()+s.slice(1)
 // Альтернативы относятся к конкретным условиям. Диктант и специально
 // поставленное преобразование с тем же ключом не расширяем.
 function alternatives(t,alt,comment,kind){
  forms.set(t,{alt,comment,kind,restricted:false})
 }
 alternatives(repeat('167',2),['Tu n’as pas de livres.'],repeat('167',2).why,'number')
 const onNote='В разговоре on может означать «мы». При on глагол имеет форму третьего лица единственного числа, как при il. При nous нужна форма первого лица множественного числа.'
 for(const t of [itemsII[252][1],repeat('252b',1)]){
  alternatives(t,[t.ans.replace('Nous avons','On a')],onNote+' Сравните nous avons и on a. Количество сохраняется.','on')
 }
 alternatives(repeat('322',2),['On va écouter la radio.'],onNote+' Сравните nous allons и on va. В обоих случаях écouter остаётся инфинитивом.','on')
 alternatives(repeat('307c',2),['Les lundis, nous allons au musée.','Le lundi, on va au musée.','Les lundis, on va au musée.'],'Повторяемость можно выразить как le lundi, так и les lundis. В первом случае название дня остаётся в единственном числе, во втором появляется немая s. '+onNote,'habit')
 alternatives(repeat('392c',2),['Lundi, je peux venir à huit heures.'],'День может стоять после действия или открывать фразу. В начале предложения отделите его запятой. Здесь речь об одном понедельнике, без артикля.','day')
 alternatives(repeat('412c',2),['Dimanche, nous allons regarder un film à huit heures.'],'Можно вынести воскресенье в начало и отделить его запятой. При любом порядке фраза сохраняет план nous allons regarder и неопределённое un film.','day')
 function questions(t,n){
  const a=t.ans
  if(t.audio||t.opts||!a.endsWith('?'))return
  // Без ограничения на порядок слов допустимы и ранее не разбиравшиеся вопросы.
  const free=[107,109,112,130,132,172,190,212,257].includes(n)
  let alt=[],comment='',start=''
  const direct=/^(Tu|Vous) ([^ ]+) (.*)\?$/.exec(a)
  if(direct&&!/( où| quand| comment| quel| combien| à quelle) /.test(a)){
   const [,subject,v,rest]=direct
   if(v==='vous'||v.includes('’')||/^(es|vas|as)$/.test(v)&&!rest.trim())return
   alt=['Est-ce que '+lowerFirst(a),v[0].toUpperCase()+v.slice(1)+'-'+subject.toLowerCase()+' '+rest+'?']
   start='Начните с '+subject+' и сохраните порядок слов сообщения.'
   comment='В образце вопрос передаёт интонация. Оборот est-ce que тоже обычен в разговоре. Перестановка глагола и местоимения с дефисом чаще встречается в более официальной речи.'
  }else if(/^Où (va|est|sont) /.test(a)){
   const [,verb,name]=/^Où (\w+) (.+) \?$/.exec(a)
   const pronoun=/^(Mila|Lila|la )/.test(name)?'elle':name.startsWith('les ')?'ils':'il'
   alt=['Où est-ce que '+name+' '+verb+' ?','Où '+name+' '+verb+(verb==='va'?'-t-':'-')+pronoun+' ?']
   comment='В кратком образце за où идёт глагол, затем '+(/^(Mila|Lila)$/.test(name)?'имя':'группа существительного')+'. В разговоре можно поставить est-ce que перед подлежащим. В более официальном вопросе подлежащее можно повторить местоимением за глаголом.'+(verb==='va'?' В va-t-elle буква t соединяет две гласные.':'')
   if(verb!=='va'&&free){
    if(!/нач(н|ин)/i.test(t.q))t.q+=' Начните со слова «где».'
    alt.push('Où se '+(verb==='est'?'trouve':'trouvent')+' '+name+' ?')
    comment+=' Можно также спросить с глаголом se trouver («находиться»). Сравните se trouve при одном лице или предмете и se trouvent при нескольких.'
   }
  }else if(/^Qui a le (sac|livre) \?$/.test(a)){
   alt=[a.replace('Qui a','Qui est-ce qui a')]
   comment='О человеке, который выполняет действие или у которого что-то есть, можно спросить и с помощью qui est-ce qui. Здесь достаточно короткого qui.'
  }
  if(!alt.length)return
  const restricted=!free||!!start&&/обычным порядком|порядок слов|начните с|начиная с/i.test(t.q)
  if(restricted&&start&&!/обычным порядком|порядок слов|начните с|начиная с/i.test(t.q))t.q+=' '+start
  forms.set(t,{alt,restricted,start,comment})
 }
 // Обязательное местоимение должно быть видно и в одиночной карточке.
 for(const [t,n] of active){
  if(n>472)continue
  if(!t.audio&&!t.opts&&t.ans.startsWith('Nous ')&&!forms.has(t)&&!/\bnous\b/i.test(t.q))t.q+=' Начните с Nous.'
  questions(t,n)
 }
 accept24=function(t,s,a){
  if(t.v211)return accept211(t,s)
  if(originalAccept(t,s,a))return true
  const f=forms.get(t)
  return !!f&&!f.restricted&&f.alt.includes(s)
 }
 // Для альтернативы сравниваем с ближайшей конструкцией. Диктанты остаются точными.
 function variant(t,s){
  const f=forms.get(t)
  if(!f)return t.ans
  const x=s.toLowerCase()
  if(f.kind==='day')return /^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/.test(x)?f.alt[0]:t.ans
  if(f.kind==='on'&&x.startsWith('on '))return f.alt[0]
  if(f.kind==='number'&&x.includes('livres'))return f.alt[0]
  if(f.kind==='habit'){
   const plural=x.startsWith('les '),on=x.includes(' on ')
   return on?f.alt[plural?2:1]:plural?f.alt[0]:t.ans
  }
  if(f.alt[2]&&/^o[uù] se /.test(x))return f.alt[2]
  if(x.startsWith('où est-ce ')||x.startsWith('est-ce ')||x.startsWith('qui est-ce '))return f.alt[0]
  if(f.alt[1]&&(/^où (?:mila|lila|l[ea]s? )/i.test(x)||/^[^ ]+-(tu|vous)\b/.test(x)))return f.alt[1]
  return t.ans
 }
 const plain=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
 const letters=s=>s.replace(/[^\p{L}\p{N}]/gu,'')
 const words=s=>s.replace(/([’])/g,'$1 ').replace(/-(tu|vous)\b/g,' $1').replace(/[.,?!]/g,' ').trim().split(/\s+/)
 const end=s=>s.replace(/[\s,.?!]+$/g,'')
 const articles=['le','la','les','un','une','des','de','du','l’','d’']
 const owners=['mon','ma','mes','ton','ta','tes']
 const article=w=>articles.includes(w)
 const preps=['au','à','aux','en','dans','chez','sur']
 const weekdays=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche']
 const neg=['ne','n’','pas']
 const verbs=[
  ['avoir','ai','as','a','avons','avez','ont'],
  ['être','suis','es','est','sommes','êtes','sont'],
  ['aller','vais','vas','va','allons','allez','vont'],
  ['pouvoir','peux','peux','peut','pouvons','pouvez','peuvent'],
  ['vouloir','veux','veux','veut','voulons','voulez','veulent'],
  ['appeler','appelle','appelles','appelle','appelons','appelez','appellent'],
  ...['parl','regard','travaill','aim','ador','visit','écout','cherch','habit','montr','entr'].map(stem=>['er','e','es','e','ons','ez','ent'].map(e=>stem+e))
 ]
 const infinitives=['regarder','visiter','venir','travailler','écouter','montrer','entrer']
 function determiner(y,i,v){
  const w=y[i],noun=y[i+1]
  if(noun==='gare'&&y[i-1]==='à')return 'У слова gare женский род. Перед ним после à артикль сохраняется отдельным словом.'
  if(weekdays.includes(noun))return 'Речь о привычке. Перед названием дня недели поставьте определённый артикль.'
  if(w==='de'||w==='d’'){
   if(y[i-1]==='combien')return 'После combien перед названием того, что считают, требуется de. Перед гласной оно сокращается до d’.' 
   if(y[i-1]==='pas')return 'Здесь отрицается наличие предмета вообще. После pas форма un, une или des заменяется на de, перед гласной — на d’.'
   if(['ami','amie'].includes(y[i-1])&&noun==='mila')return (y[i-1]==='amie'?'Чья подруга? Подруга Милы. Между amie и именем Mila':'Чей друг? Друг Милы. Между ami и именем Mila')+' поставьте de. Это слово связывает два имени. Сравните l’amie de Mila и le livre de Mila.'
   return 'Проверьте место предлога de и его связь со следующим словом.'
  }
  if(w==='l’')return 'Перед гласной или немым h у определённого артикля исчезает гласная. Оставьте l и апостроф без пробела.'
  if(noun==='film'||noun==='films'){
   if(w==='un')return 'Подойдёт любой один фильм. Собеседник ещё не знает, какой именно. Выберите неопределённый артикль мужского рода в единственном числе.'
   if(w==='des')return 'Фильмы заранее не выбраны. После глагола «смотреть» здесь нужен неопределённый артикль множественного числа. Сравните с просмотром уже выбранных фильмов.'
   if(w==='les'&&y[i-1]==='regarder')return 'Вы уже отобрали эти фильмы вместе. Собеседник знает, о каких фильмах речь. Нужен определённый артикль множественного числа.'
   if(w==='les')return 'Здесь называют всю категорию фильмов как предмет симпатии. Нужен определённый артикль множественного числа.'
   return 'Фильм уже выбран и знаком обоим. Перед film нужен определённый артикль мужского рода.'
  }
  if(w==='les'||w==='des')return (w==='les'?'Группа известна собеседникам или речь идёт обо всей категории. Выберите определённый':'Предметы не определены заранее. Выберите неопределённый')+' артикль множественного числа.'
  if(noun==='heure')return 'Heure женского рода. Поставьте числительное «один» в форме женского рода.'
  if(noun==='radio'&&y.some(w=>w.startsWith('écout')))return 'Во французском сочетании «слушать радио» перед radio нужен определённый артикль женского рода.'
  if(w==='le'&&noun==='hall')return 'У hall придыхательное h. Определённый артикль мужского рода здесь сохраняется полностью.'
  if(w==='le'&&noun==='musée'&&v==='un'&&y[i-1]==='visiter')return 'Un musée подходит, если можно выбрать любой музей. По условию выбор уже сделан. Какой определённый артикль нужен перед musée?'
  if(!['le','la','un','une'].includes(w))return ''
  const f=['la','une'].includes(w),g=f?'женского':'мужского'
  if((f?['un','le']:['une','la']).includes(v))return 'Проверьте род. Французское существительное '+noun+' '+g+' рода. Согласуйте с ним артикль.'
  if(['un','une'].includes(w))return 'Вещь ещё не выбрана или впервые появляется в разговоре. Нужен неопределённый артикль '+g+' рода.'
  if(y.some(w=>/^(aim|ador)/.test(w)))return 'Здесь речь о вкусах в целом. Перед названием категории выберите определённый артикль '+g+' рода.'
  return 'Собеседники знают, о чём именно речь. '+(y[i-1]==='pas'?'Даже при отрицании сохраните':'Выберите')+' определённый артикль '+g+' рода.'
 }
 function formHint(y,i,v){
  const w=y[i],prev=y[i-1]
  if(infinitives.includes(w)){
   if(v==='voir'&&w==='regarder')return 'У глаголов voir и regarder близкие значения. В этом задании тренируем regarder. Сохраните начальную форму.'
   if(infinitives.includes(v))return 'Проверьте, какое именно действие названо в задании. У двух разных глаголов может быть одно и то же окончание.'
   return 'Действие названо вторым глаголом. С лицом согласуется первый. Второй оставьте в инфинитиве '+(w==='venir'?'на -ir.':'на -er.')
  }
  const group=verbs.find(g=>g.includes(w))
  if(!group||!i&&!['tu','vous'].includes(y[1]))return ''
  if(w==='sont'&&y.slice(0,i).join(' ')==='mila et lila')return 'Сколько человек обозначает вся группа Mila et Lila? Двое. Замените оба имени словом elles. Сравните Lila est и Elles sont. Верните оба имени и сохраните множественное число.'
  if(prev==='on')return 'При on нужна форма третьего лица единственного числа, как при il. Проверьте форму '+group[0]+'.'
  if(verbs.some(g=>g!==group&&g.includes(v)))return 'Сверьте смысл первого глагола с ситуацией. Здесь нужна личная форма '+group[0]+'.'
  const subject=y.slice(0,i).reverse().find(x=>['je','j’','tu','il','elle','nous','vous','ils','elles','mila','lila','paul'].includes(x))||y[i+1]
  const person=['je','j’','tu','il','elle','nous','vous','ils','elles','mila','lila','paul'].includes(subject)?subject:''
  const who=person?' при '+(person==='j’'?'je':/^(mila|lila|paul)$/.test(person)?person[0].toUpperCase()+person.slice(1):person):''
  if(group[0]==='avoir'&&w==='as')return 'В форме avoir с tu в конце пишется немая s. Сравните с il a.'
  if(group[0]==='être'&&w==='es')return 'У формы être при tu нет конечной t. Сравните с il est.'
  if(group[0]==='appeler'){
   if(!v.includes('pp'))return 'В глаголе appeler во всех формах сохраняются две буквы p.'
   if(v.includes('ll')!==w.includes('ll'))return 'В формах с nous и vous пишется одна буква l. В остальных лицах настоящего времени — две.'
   return 'У глагола s’appeler проверьте личное окончание. Здесь'+who+' пишется -'+w.replace(/^appell?/,'')+'.'
  }
  if(group[0].endsWith('er')&&group[0]!=='aller'){
   const suffix=w.slice(group[0].length-2)
   if(suffix==='er')return 'Здесь нужна начальная форма глагола. Проверьте конечные буквы инфинитива.'
   return 'Проверьте личную форму '+group[0]+'. В настоящем времени'+who+' здесь окончание -'+suffix+'.'+(suffix==='e'&&v.endsWith('es')?' Конечная s нужна при tu.':'')
  }
  return 'Сверьте форму глагола '+group[0]+who+' с таблицей спряжения.'+(prev==='n’'?' Пишите её сразу за апострофом.':'')
 }
 // Сначала оформление, затем позиция первого несовпадения. Не ищем
 // основу глагола во всей строке, где может быть несколько сказуемых.
 function diagnose(t,s){
  if(t.opts||!s||/[а-яё]/i.test(s))return ''
  let a=variant(t,s)
  const f=forms.get(t)
  if(t.arc30){
   const join=v=>v.replace(/\b(vingt|trente)-et-un\b/gi,'$1 et un')
   s=join(s);a=join(a)
  }
  if(f?.restricted&&f.alt.includes(s))return 'Это допустимый французский вопрос. Сейчас тренируем вопрос с интонацией. '+f.start
  const l=s.toLowerCase(),r=a.toLowerCase()
  if(t.arc30&&/\bans\.$/.test(r)&&/\d/.test(s))return 'В этом задании возраст нужно записать словами. Замените цифры французским числительным. После него оставьте ans и точку.'
  if(t.ans==='Elle cherche une carte.'&&t.audio&&/^elles /.test(l))return 'Здесь говорят об одной женщине. Перед звуком /ʃ/ единственное и множественное число на слух не различить. Запишите местоимение и глагол в единственном числе.'
  if(t.ans.startsWith('Nous ')&&!t.audio&&/^on /.test(l)&&!/^on /.test(r)&&/\bnous\b/i.test(t.q))return 'В разговоре on может означать «мы». В этой пробе требуется форма с nous. Поставьте первый глагол в первое лицо множественного числа.'
  if(f?.kind==='day'){
   const expected=words(r).find(w=>weekdays.includes(w)),given=words(l).find(w=>weekdays.includes(w))
   if(given&&expected&&expected!==given)return 'Проверьте день встречи. По условию встреча '+(expected==='lundi'?'в понедельник (lundi)':'в воскресенье (dimanche)')+'. День можно поставить в начало или перед указанием часа.'
  }
  if(f&&/^Où va (Mila|Lila) \?$/.test(t.ans)){
   const name=t.ans.split(' ')[2]
   if(l==='où '+name.toLowerCase()+' va ?')return 'Для краткого вопроса по модели урока перенесите имя после глагола. Чтобы оставить имя перед глаголом, можно использовать оборот est-ce que после Où.'
   if(l.includes(' va-elle')||l.includes(' va-t’elle')||l.includes(' va t elle'))return 'Между va и elle вставьте t. С обеих сторон этой буквы поставьте дефисы без пробелов.'
  }
  if(l===r&&s!==a){
   if(t.lower)return (a.includes(' ')?'Это отдельное сочетание.':'Это отдельное слово.')+' По условию начните со строчной буквы.'
   return 'Сверьте заглавные и строчные буквы. Предложение, имя человека, название города и страны начинаются с заглавной буквы.'
  }
  if(end(l)===end(r)&&l!==r){
   if(s.endsWith(' .')&&a.endsWith('.'))return 'Поставьте точку сразу после последнего слова, без пробела.'
   if(a.endsWith('?'))return 'В конце вопроса нужен один вопросительный знак.'
   if(a.endsWith('.'))return 'В конце сообщения поставьте одну точку.'
   if(a.endsWith('!'))return 'Поставьте в конце один восклицательный знак.'
   return 'Это отдельное слово или сочетание. По условию конечный знак не нужен.'
  }
  if(plain(s)===plain(a)){
   if(r.includes('où')&&!l.includes('où'))return 'В вопросе о месте или направлении у où нужен знак над u. Без знака получается союз «или».'
   if(l.includes('où')&&!r.includes('où'))return 'Здесь нужен союз «или». Пишите ou без знака над u.'
   if(r.includes('ç')&&!l.includes('ç'))return 'Нужна буква ç. Знак под c сохраняет звук /s/ перед a.'
   if(/ à /.test(r)&&!l.includes(' à '))return 'У предлога à есть знак над гласной. Без него получается форма глагола avoir.'
   if(/ a /.test(r)&&l.includes(' à '))return 'Личная форма глагола avoir пишется a без знака. Предлог à имеет знак над гласной.'
   return 'Сверьте знаки над буквами. Откройте французскую клавиатуру под полем и проверьте написание гласных.'
  }
  if(letters(l)===letters(r)){
   if(l.replace(/[ ’]/g,'')===r.replace(/[ ’]/g,'')&&r.includes('’')&&(l.split('’').length!==r.split('’').length||/\s’|’\s/.test(l)))return 'Проверьте апострофы. На месте выпавшей гласной пишется апостроф без пробелов с обеих сторон.'
   if(r.includes('-')&&l.replace(/[ -]/g,'')===r.replace(/[ -]/g,''))return 'Проверьте дефис. Пробелов рядом с ним нет.'
   if(r.includes(',')&&!l.includes(','))return 'Проверьте запятую между частями высказывания. Оставьте пробел после неё.'
   return 'Буквы в нужном порядке. Проверьте границы слов и знаки препинания.'
  }
  const x=words(l),y=words(r),i=y.findIndex((w,k)=>w!==x[k])
  if(i<0)return x.length>y.length?'После нужных слов есть лишнее продолжение. Сверьтесь с условием задания.':''
  const v=x[i]||'',w=y[i],prev=y[i-1],noun=y[i+1]
  const extra=x.length===y.length+1&&x[i+1]===w
  if(extra&&article(v)&&weekdays.includes(w))return 'Проверьте, идёт ли речь об одном дне или привычке. В этом сообщении об одном дне используйте название дня без артикля.'
  if(extra&&article(v)&&/^(français|vingt|trente)$/.test(w))return 'Перед этим словом в данном обороте артикль не нужен.'
  if(infinitives.includes(w)&&v===noun)return 'Вы указали отношение, возможность или план. Перед дополнением пропущено само действие. Поставьте его в форме инфинитива.'
  if(prev==='chez'&&['mila','lila'].includes(w))return 'Сверьте имя после chez. Оно указывает, о чьём доме говорят.'
  if(w==='chez'||prev==='chez')return prev==='chez'&&['moi','toi'].includes(w)?'У кого дома? После chez говорящий называет себя словом moi, а собеседника на «ты» — словом toi.':'Уточните, к кому идут или у кого дома находятся. Перед именем человека нужен предлог chez.'
  if(w==='ne'&&['m’','s’','t’','nous','vous'].includes(noun))return 'Первая часть отрицания стоит перед возвратным местоимением. Сохраните полное ne.'
  if(w==='ne'||w==='n’')return w==='ne'?'Перед согласным звуком напишите ne отдельным словом перед личной формой глагола.':'Перед гласным звуком сократите ne до n’ и соедините с глаголом без пробела.'
  if(w==='pas')return 'В полном отрицании сразу после личной формы глагола нужно pas. Если есть инфинитив, он стоит после pas.'
  if(extra&&neg.includes(v))return 'В условии требуется утвердительная фраза. Проверьте, не осталось ли в ней отрицания.'
  if(v==='pas'&&y[i+1]==='pas')return 'Внутри отрицания сначала идёт личная форма глагола. Поставьте pas сразу после неё.'
  if(w==='j’'&&v==='je'&&noun==='ai'&&x[i+1]==='suis'&&y.includes('ans'))return 'По-французски возраст выражают глаголом avoir. Подберите его форму для je, затем проверьте апостроф.'
  if(['j’','je'].includes(w)&&['j’','je'].includes(v))return w==='j’'?'Перед гласным звуком je сокращается до j’. Пишите апостроф без пробела.':'Перед согласным звуком сохраните полное je и пробел.'
  if(owners.includes(w)){
   if(owners.includes(v)&&w[0]!==v[0])return 'Кому принадлежит вещь? Если говорящему, выберите форму на m. Для собеседника на «ты» нужна форма на t.'
   if((w==='mon'||w==='ton')&&['amie','école'].includes(noun))return 'Слово '+noun+' женского рода, как и carte. Но оно начинается с гласного звука. Сравните '+(w==='mon'?'ma carte и mon ':'ta carte и ton ')+noun+'. Перед гласным меняется притяжательное слово, род существительного сохраняется.'
   return 'Подберите притяжательное слово. Учитывайте владельца, а затем род и число того, чем он владеет.'
  }
  if(w==='amie'&&v==='ami')return 'Речь о подруге. Формы ami и amie звучат одинаково. Передайте женский род на письме, добавив немую e.'
  if(w==='ami'&&v==='amie')return 'Речь о друге. Для мужского рода напишите ami без конечной e.'
  if(w==='se'&&y[0]==='où')return 'В вопросе с se trouver перед глаголом сохраните se. Можно также спросить с помощью être.'
  if((w==='un'||w==='une')&&t.lower&&noun)return 'Здесь «один» согласуется с существительным. Слово '+noun+(w==='un'?' мужского':' женского')+' рода.'
  if((w==='un'||w==='une')&&(prev==='et'||noun==='ans'))return 'Проверьте конец числительного. Возраст выражаем со словом an мужского рода.'
  if(article(w)&&noun)return determiner(y,i,v)
  if(w==='moi'||w==='toi')return 'Кто говорит? Moi указывает на самого говорящего, toi — на собеседника на «ты».'
  if(weekdays.includes(w)&&weekdays.includes(v))return 'Название дня недели не совпадает с условием. Сверьте, на какой день назначена встреча.'
  if(preps.includes(w)&&preps.includes(v))return w==='au'||w==='aux'?'Сверьте род и число названия. Сочетания à + le и à + les дают au и aux.':w==='en'?'Перед названием этой страны используйте en.':'Сверьте предлог места. У города и у конкретного здания разные сочетания с предлогом.'
  if(w===v+'s'||w+'s'===v){
   if(['il','elle','ils','elles'].includes(w))return 'Сколько человек выполняют действие? Согласуйте с числом людей местоимение и личную форму глагола.'
   if(/^(livre|photo|carte|ami|amie|école|sac|valise|film|musée|heure|hôtel|robe|pull|an)s?$/.test(w))return 'Сверьте число существительного. '+(w.endsWith('s')?'Во множественном числе здесь нужна конечная s.':'В единственном числе здесь нет конечной s.')
  }
  if(['mila','lila','paul'].includes(w)&&['mila','lila','paul'].includes(v))return 'Сверьте имя с условием. Не меняйте того, о ком говорится в реплике.'
  if(looksLikePerson(w,v))return 'Сверьте, кто выполняет действие и о ком говорится в задании. Проверьте местоимение и согласование глагола.'
  if(infinitives.includes(w)||verbs.some(g=>g.includes(w))){
   if(t.arc30&&w.startsWith('habit')&&/^abit/.test(v))return 'Начальная h в habiter не слышна, но сохраняется на письме.'
   if(w==='est'&&v==='et')return 'Здесь нужна форма глагола être. Слово et означает «и» и соединяет слова.'
   return formHint(y,i,v)
  }
  if(y.some(k=>infinitives.includes(k)))return 'Проверьте '+(i+1)+'-е слово и его место во фразе. Сверьте действие, предмет и обстоятельства с условием.'
  return ''
 }
 function looksLikePerson(w,v){
  const names=['je','j’','tu','il','elle','nous','vous','ils','elles','lila','mila','paul']
  return names.includes(w)&&names.includes(v)
 }
 hint24=function(t,s){if(t.v211)return explain211(t,s);return diagnose(t,s)||originalHint(t,s)}
 adviceII=function(t,v){
  if(t.new24||t.opts||t.noun||t.contrast)return originalAdvice(t,v)
  return diagnose(t,normII(v))||originalAdvice(t,v)
 }
 // Меняем только формулировки. Правильный вариант и индексы реплик сохранены.
 dialogue241[269]=['Где сейчас Лила и куда собираются обе подруги?',[
  ['Лила у Милы. Подруги собираются в кино.',true,'В первой фразе названо местонахождение Лилы. Во второй отрицается поход в музей, а в третьей подтверждается поход в кино.'],
  ['Лила у себя дома. Подруги собираются в кино.',false,'Послушайте первую фразу ещё раз. Имя после chez указывает, у кого дома находится Лила.'],
  ['Лила у Милы. Подруги собираются в музей.',false,'Место вы определили верно. Прислушайтесь, какое из двух направлений исключает отрицание.']
 ]]
 pages24[269].parts.splice(1,0,['reveal','Можно ли утверждать, что Мила сейчас дома?','Нет. Слова <i>Lila est chez Mila</i> сообщают только, где Лила. Общий план ещё не доказывает, что подруги уже встретились.',''])
 pages24[345].lead='Как отличить то, что нравится человеку, от того, что он любит делать? В каждой реплике определите, идёт ли речь о предмете или занятии. Решите, можно ли узнать упомянутые предметы по ситуации.'
 pages24[157].lead='Напишите полные отрицательные фразы с точкой, без отдельного «нет». Упомянутые вещи знакомы обоим собеседникам.'
 pages24[162].lead='Начните с местоимения. Для вещи используйте avoir, для места — être. Вещи уже знакомы обоим собеседникам. В конце каждого сообщения поставьте точку.'

 // В дополнительной сцене озвучены только два вопроса. Уточняем модель.
 scenes24[112][1]+=' Начните вопрос с Tu и сохраните прямой порядок слов.'
 const oldJudge=judge28,oldDiary=diaryCheck28,oldFinal=final28
 const warn=s=>'<div class="note wrong">'+s+'</div>'
 const outside=s=>'<div class="note"><b>Вне заданной ситуации</b>'+s+' Этот вариант не проверен.</div>'
 scenes24[412][1]=scenes24[412][1].replace('Для согласия начните с Oui и повторите действие.', 'Для согласия начните с Oui, используйте je veux bien и повторите действие. В этом ответе день можно не повторять.')
 const previousJudge29=judge29
 judge29=function(n,input){
  if(n!==412)return previousJudge29(n,input)
  const s=normII(input).replace(/\s*\?/g,' ?'),parts=s.split(/(?<=\?) /)
  const [a,b]=parts,[,,questions,replies]=scenes24[n],i=questions.indexOf(a)
  if(parts.length!==2||i<0)return previousJudge29(n,s)
  if(b==='Oui, je veux bien venir.')return '<div class="note ok"><b>Реплики согласованы</b>Слово venir повторяет приглашение. День уже назван в вопросе. При согласии его можно опустить или повторить.</div>'+aud('list24:'+a+'|'+replies[i*2],'Послушать вариант с повтором дня')
  if(b==='Oui, je veux bien.')return warn('Это естественное краткое согласие. По условию нужно ещё повторить действие. Какой инфинитив стоит в приглашении?')
  if(/^Oui, je veux bien venir (lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\.$/.test(b)&&b!==replies[i*2])return warn('В вопросе и ответе разные дни. Для согласия повторите день из приглашения или оставьте одно действие без дня.')
  return previousJudge29(n,s)
 }
 judge28=function(n,input){
  if(n!==352)return oldJudge(n,input)
  const s=normII(input).replace(/\s*\?/g,' ?'),parts=s.split(/(?<=\?) /)
  if(parts.length!==2)return oldJudge(n,s)
  const [a,b]=parts,[,,questions,replies]=scenes24[n],i=questions.indexOf(a)
  if(i<0){
   if(/^Vous (aimez|aimes|aime) (le cinéma|la musique) \?$/.test(a))return warn('После vous выберите форму aimer с окончанием -ez.')
   if(/^Vous aimez (la cinéma|le musique) \?$/.test(a))return warn('Проверьте род. Cinéma мужского рода, musique женского.')
   return outside('Задайте вопрос на «вы» о кино или музыке. Начните с Vous и используйте aimer.')
  }
  if(replies.includes(b)||!b.endsWith('.')||!/^(Oui|Non), /.test(b))return oldJudge(n,s)
  const topic=i?'la musique':'le cinéma',other=i?'le cinéma':'la musique'
  if(b.endsWith(' '+other+'.'))return warn('В вопросе и ответе разные темы. Повторите в ответе предмет вопроса.')
  if(b==='Oui, j’aime '+topic+'.'||b==='Oui, j’aime bien '+topic+'.')return warn('Тема и написание верны. Ваш ответ выражает симпатию. По условию нужен восторг «обожаю». Какой глагол передаёт это сильное чувство?')
  const goal=replies[i*2+(b.startsWith('Non')?1:0)]
  if(letters(goal.toLowerCase())===letters(b.toLowerCase()))return warn(diagnose({ans:goal},b)||'Сверьте границы слов в ответе.')
  if(b.startsWith('Non, j’aime '))return warn('В ответе после Non нужно выразить отрицание. Поставьте форму aimer между двумя частями отрицания.')
  return outside('В этом диалоге выберите восторженное согласие с adorer или отказ с полным отрицанием aimer. Повторите предмет разговора.')
 }
 diaryCheck28=function(v){
  const s=normII(v),parts=s.split(/(?<=\.) /)
  if(parts.length!==3||!s.endsWith('.')||/[а-яё]/i.test(s)||diary28.every((row,i)=>row[2].includes(parts[i])))return oldDiary(v)
  return diary28.map(([title,,choices],i)=>{
   const result=parts[i],label='<b>'+title+'</b>'
   if(choices.includes(result))return '<div class="note ok">'+label+'<span lang="fr">'+esc(result)+'</span></div>'
   const precise=choices.find(a=>letters(plain(a))===letters(plain(result)))
   if(precise)return warn(label+(diagnose({ans:precise},result)||'Проверьте пробелы и знаки.'))
   if(!i&&/^Je vais au (cinéma|parc) le (lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\.$/.test(result))return '<div class="note"><b>Вне заданной ситуации</b>Фраза о привычке построена верно. День и место не образуют одну из заданных пар. Для кино выбрана суббота, для парка — понедельник.</div>'
   if(!i&&/^Je vais au (cinéma samedi|parc lundi)\.$/.test(result))return warn(label+'Без артикля это указание на конкретный день. Как сообщить о привычке?')
   const close=choices.find(a=>words(a).length===words(result).length&&words(a).filter((w,j)=>w!==words(result)[j]).length===1)
   if(close){
    const advice=diagnose({ans:close},result)
    if(advice)return warn(label+advice)
   }
   return outside('Строка «'+title+'» не совпадает ни с одной из двух моделей. Сравните с условием или перейдите к свободному рассказу.')
  }).join('')
 }
 final28=function(){
  return oldFinal()+'<details class="create24"><summary>Свободный рассказ · без автоматической оценки</summary><p>Расскажите новому знакомому, что обычно делаете в выходной, чем увлекаетесь и что собираетесь делать завтра. Можно поменять день и занятие. Напишите три связанные фразы на бумаге или произнесите их вслух.</p><p>Собеседник уточняет <span lang="fr">«À quelle heure ?»</span> Ответьте с указанием часа. Повторите план полностью, чтобы было понятно, о каком событии речь.</p><details><summary>Как проверить рассказ</summary><p>Услышит ли собеседник разницу между привычкой и разовым планом? Сможет ли назвать любимое занятие? Связано ли время в ответе с завтрашним планом? Если непонятно, о каком действии речь, назовите его ещё раз.</p></details></details>'
 }

 // Небольшая новая ситуация после верного ответа. Проба не участвует
 // в рейтинге и не создаёт повторного ключа в старом расписании.
 const follow={
  377:['Вы с другом в незнакомом городе. Подойдёт любой музей. Скажите другу «Ты можешь посетить какой-нибудь музей». Начните с Tu и используйте visiter.','Tu peux visiter un musée.','Название музея собеседнику ещё неизвестно. Перед musée стоит неопределённый артикль un. После peux остаётся инфинитив visiter.'],
  382:['У Вас с друзьями есть свободный час. Подойдёт любой музей. Скажите «Мы можем посетить какой-нибудь музей». Начните с Nous и используйте visiter.','Nous pouvons visiter un musée.','Пока Вы не выбрали музей, употребите un musée. При nous нужна форма pouvons, за ней остаётся инфинитив visiter.'],
  157:['Вы сообщаете о себе. Скажите «Я не ищу книгу». Книга знакома вам обоим. Начните с Je и используйте полное отрицание.','Je ne cherche pas le livre.','Глагол в первом лице оканчивается на -e. Обе части отрицания окружают только глагол.'],
  162:['У друга нет той самой карты. Скажите ему «Карта не у тебя». Начните с Tu, используйте avoir и полное отрицание.','Tu n’as pas la carte.','Форма as стоит между n’ и pas. Карту можно определить по ситуации, поэтому la сохраняется.'],
  322:['Вы вместе выбрали один фильм. Спросите нескольких друзей «Вы собираетесь посмотреть этот фильм?» Начните с Vous. Используйте futur proche и определённый артикль.','Vous allez regarder le film ?','У aller личная форма allez. Инфинитив regarder сохраняется. Выбор уже сделан, поэтому le film.'],
  332:['Фильм для вечера уже выбран. Скажите другу «Мы собираемся посмотреть этот фильм у тебя дома». Начните с Nous. Используйте futur proche и определённый артикль.','Nous allons regarder le film chez toi.','После allons сохраняется regarder. У фильма уже есть контекст, поэтому le film. Дом собеседника обозначен словами chez toi.'],
  345:['Вы с другом каждый год вместе выбираете фильмы для показа. Теперь речь обо всей уже выбранной подборке. Скажите «Мы любим смотреть эти фильмы». Начните с Nous, используйте aimer и артикль перед films. Объясните вслух, почему он изменился.','Nous aimons regarder les films.','Оба собеседника могут указать, какие фильмы входят в подборку. Поэтому les films. Если выбор ещё не сделан, в том же предложении получится des films. Меняется артикль, инфинитив regarder сохраняется.']
 }
 function extra(n){
  const id='another'+n
  return '<details class="create24"><summary>Ещё одна ситуация · без отметки</summary><p>'+follow[n][0]+'</p><form data-another="'+n+'"><label for="'+id+'">Новая фраза</label><input class="scribble" lang="fr" autocapitalize="none" autocomplete="off" spellcheck="false" maxlength="125" id="'+id+'" name="phrase">'+keys24(id)+'<div class="actions"><button class="btn" type="submit">Проверить фразу</button></div><div role="status"></div></form></details>'
 }
 document.addEventListener('submit',e=>{
  const el=e.target,n=el.dataset.another
  if(!Object.hasOwn(follow,n))return
  e.preventDefault()
  const [,ans,why]=follow[n],s=normII(el.elements.phrase.value)
  el.querySelector('[role=status]').innerHTML=s===ans?'<div class="note ok"><b>Верно</b>'+why+'</div>':warn(!s?'Сначала напишите фразу.':/[а-яё]/i.test(s)?'Используйте латинские буквы.':diagnose({ans},s)||'Сверьте лицо, действие и предмет с заданной ситуацией.')
 })
 document.addEventListener('input',e=>{
  const el=e.target.form
  if(el&&Object.hasOwn(follow,el.dataset.another))el.querySelector('[role=status]').textContent=''
 })
 exerciseII=function(){
  const html=originalExercise(),{n,item:t,e}=queryII()
  if(e.ok&&n===292&&t.audio===counterOffer.audio)return html+'<div class="actions">'+aud('D’accord, à dix heures !','Слушать подтверждение встречи')+'</div>'
  if(t.v211&&e.ok&&!t.opts&&e.text&&normII(e.text)!==normII(t.ans)){
   return html.replace(' · '+t.ans+'</b>',()=> ' · '+esc(e.text)+'</b>Ваш вариант подходит. Образец урока — '+t.ans+'<br>')
  }
  if(!e.ok||t.audio||t.opts)return html
  const f=forms.get(t),alternative=f&&!f.restricted&&f.alt.includes(normII(e.text||''))
  let out=html
  if(f&&!f.restricted){
   const note='<p>'+f.comment+'</p><p lang="fr">'+f.alt.join('<br>')+'</p>'
   out=out.replace(' · '+t.ans+'</b>'+t.why,()=>' · '+(alternative?'образец урока — ':'')+t.ans+'</b>'+(alternative?'Ваш вариант тоже подходит. ':'')+(alternative?note:t.why+'<details><summary>'+(f.kind?'Другой способ сказать':'Другие способы спросить')+'</summary>'+note+'</details>'))
  }
  if(follow[n]&&(n<=162||([377,382].includes(n)?t.ans.endsWith('visiter le musée.'):t.ans.includes('regarder'))))out+=extra(n)
  return out
 }
})()
