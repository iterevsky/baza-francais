'use strict'
// Предметный указатель. Адреса относятся к учебным объяснениям, а не к ключам задач.
const bookRoute = (() => {
  const subjects = {
    1:'алфавит · буквы', 2:'транскрипция · гласные и согласные · /a/ · la и là',
    3:'имя буквы M и звук /m/ · /i/ · /ɛ/ · /ɛm/', 4:'звук /m/', 5:'слог · слоги · существительное · ami',
    9:'согласный /l/ · la и là', 10:'местоимения · il', 12:'аудирование · имена',
    13:'немая буква t · /t/ · глагол lit', 14:'подлежащее и сказуемое · порядок слов · ударение · ритмическая группа',
    16:'омофоны · li и lit', 17:'согласные /p/ и /m/', 18:'parle · /ʁ/ · немая e', 19:'подлежащее и сказуемое',
    21:'диктант', 24:'sac · /s/ · /k/', 25:'немая e · table', 26:'определённый артикль · le и la · род существительного',
    30:'гласные /a/ /e/ /ɛ/', 31:'надстрочные знаки · é è ê · café · fête · père',
    35:'гласные /i/ /y/ /u/ · u и ou', 38:'чтение · ou', 40:'livre · rue · /v/ · /ʁ/',
    41:'неопределённый артикль · un и une · носовые гласные /œ̃/ /ɛ̃/ · /n/',
    42:'выбор артикля · определённый и неопределённый артикль', 44:'артикль и название предмета',
    47:'местоимения elle и tu · лицо · окончания глагола', 48:'вопросительная интонация',
    53:'согласные /ʃ/ /ʒ/ · ch и j', 55:'личные местоимения · je', 56:'спряжение · инфинитив · -er · parler и lire',
    61:'прямое дополнение · артикли', 65:'сцепление · enchaînement', 68:'ph · /f/', 71:'чтение pharmacie',
    73:'носовые гласные · /ɑ̃/ · тильда', 83:'носовые гласные · /ɑ̃/ и /ɔ̃/',
    93:'элизия · выпадение гласного · апостроф', 98:'h немое и придыхательное', 103:'avoir',
    113:'où · место', 118:'être', 121:'личные местоимения · подлежащее · прямое дополнение', 133:'притяжательные слова',
    138:'множественное число', 143:'связывание · liaison · /z/', 153:'отрицание · ne pas',
    173:'цвет · прилагательные', 183:'согласование прилагательных', 204:'ils sont и ils ont',
    213:'спряжение глаголов на -er', 233:'числительные · счёт', 253:'место и направление · aller',
    263:'слияние предлога и артикля · au и aux', 273:'время · часы', 293:'дни недели',
    313:'ближайшее будущее · futur proche · aller и инфинитив', 333:'предпочтения · aimer',
    353:'вопрос · est-ce que', 373:'pouvoir', 393:'vouloir', 413:'приветствие · знакомство',
    433:'место жительства', 453:'числительные', 463:'возраст', 473:'наличие · il y a',
    493:'указательные слова · ce cet cette ces', 513:'спряжение · вторая группа · -ir',
    533:'faire', 538:'prendre', 543:'venir', 548:'partir', 553:'слияние предлога и артикля',
    573:'числительные · десятки', 583:'календарь · дата', 588:'цена', 598:'билет · расписание',
    603:'кафе · заказ', 608:'маршрут · направление'
  }
  // Оставляем различия в фонетической записи, в частности /a/ и /ɑ̃/.
  const norm = s => s.normalize('NFC').toLowerCase().replace(/ё/g,'е').replace(/[’‘ʼ]/g,"'").replace(/\s+/g,' ').trim()
  let index, query='', count=10, preview=false
  function row(n){
    const u=unit(n), c=chap(n), p=pages24[n], tags=subjects[n]||''
    // Только открытая теория. Не индексируем диалоги, ответы, журнал или ввод читателя.
    const text=(p?.parts||[]).filter(b=>['para','note','ex','table'].includes(b[0])).flat(Infinity).join(' ')
    return {n,u,c,tags,fields:[title[n],tags,n===starts[u]?units[u]:'',n===c.first?c.label+' '+c.sub:'',text].map(s=>norm(s.replace(/<[^>]+>/g,' ')))}
  }
  function find(s){
    index??=Array.from({length:last24},(_,i)=>row(i+1))
    const page=s.match(/^(?:стр(?:аница)?\.?\s*|с\.\s*)?(\d+)$/)
    if(page)return index.filter(r=>r.n===Number(page[1]))
    const lesson=s.match(/^урок\s*(\d+)$/)
    if(lesson)return index.filter(r=>r.u===Number(lesson[1]))
    const parts=s.split(' ')
    const hits=[]
    for(const r of index){
      let score=r.fields.findIndex(field=>field.includes(s))
      if(score<0&&parts.length>1&&parts.every(x=>r.fields.some(f=>f.includes(x))))score=5
      if(score>=0)hits.push({r,score:r.fields[0]===s||r.fields[2]===s||r.fields[1].split(' · ').includes(s)?-1:score})
    }
    return hits.sort((a,b)=>a.score-b.score||a.r.n-b.r.n).map(hit=>hit.r)
  }
  function search(more=false){
    const input=$('topicSearch'), results=$('topicResults'), start=more?count:0
    if(!input)return
    if(input.value!==query)count=10
    query=input.value
    const s=norm(query)
    $('resetTopic').hidden=!query
    $('bookChapters').hidden=!!s
    const hits=s?find(s):[]
    $('topicCount').textContent=!s?'':hits.length?'Найдено страниц · '+hits.length+'. Откройте результат без переноса закладки.':'Ничего не найдено. Введите часть названия, звук в косых чертах или номер страницы.'
    if(more)count+=10
    results.innerHTML=hits.slice(0,count).map(({n,c,u,tags})=>
      '<button class="journal" data-topic="'+n+'" onclick="go('+n+',false,true)">'+
      '<small>Глава '+c.no+' · Урок '+u+' · Стр. '+n+'</small>'+esc(title[n])+
      '<small>'+esc(units[u])+(tags?' · '+esc(tags):'')+'</small></button>').join('')+
      (hits.length>count?'<button class="link" onclick="bookRoute.search(true)">Ещё страницы · осталось '+(hits.length-count)+'</button>':'')
    if(more)results.children[start]?.focus()
  }
  function chapter(c){
    const current=state.step>=c.first&&state.step<=c.end
    const lessons=units.slice(1).map((name,j)=>{
      const a=starts[j+1], b=starts[j+2]-1
      if(a<c.first||a>c.end)return ''
      const here=state.step>=a&&state.step<=b
      return '<details '+(here?'open':'')+'><summary>Урок '+(j+1)+' · '+name+'<small>Стр. '+a+'–'+b+(here?' · Здесь остановились':'')+'</small></summary>'+
        title.slice(a,b+1).map((_,k)=>entry(a+k)).join('')+'</details>'
    }).join('')
    return '<details class="contentsII" name="chapters" '+(current?'open':'')+'>'+
      '<summary><span>'+c.no+'</span> '+c.label+(current?' <small>Закладка · с. '+state.step+'</small>':'')+'</summary>'+
      '<p>'+c.sub+' · Стр. '+c.first+'–'+c.end+'</p>'+nextBtn(c.first,'Открыть главу '+c.no)+lessons+'</details>'
  }
  function contents(){
    return (state.step?'<button class="link" onclick="resumeBookmark()">К закладке · с. '+state.step+' →</button>':'')+
      '<div class="topic-search"><label class="book-field" for="topicSearch">Найти правило, звук или страницу</label>'+
      '<input id="topicSearch" type="search" autocomplete="off" maxlength="100" placeholder="Например, артикль, /m/ или 41" aria-controls="topicResults" oninput="bookRoute.search()">'+
      '<button id="resetTopic" class="link" hidden onclick="bookRoute.clear()">Очистить поиск</button>'+
      '<small id="topicCount" role="status"></small><div id="topicResults"></div></div>'+
      '<details class="route-tools"><summary>Управление прогрессом</summary>'+progressTools()+'</details>'+
      '<div id="bookChapters">'+firstSteps.contents()+
      '<h2>Главы и уроки</h2><small>Раскройте главу, затем урок. Переход на страницу из списка глав передвинет закладку.</small>'+
      '<details class="roman-index"><summary>Перейти по номеру главы</summary>'+list241()+'</details>'+
      chapters.map(chapter).join('')+
      '<div class="actions"><button onclick="go(\'abc\')">Алфавит</button><button onclick="go(\'dict\')">Словарь</button><button onclick="go(\'review\')">Повторение</button></div>'+
      bookTools()+progressBook()+'</div>'
  }
  root.addEventListener('click',e=>{
    const btn=e.target.closest('.goto241 button')
    if(!btn)return
    const ch=root.querySelectorAll('.contentsII')[[...btn.parentNode.children].indexOf(btn)]
    if(ch){ch.open=true;ch.querySelector('summary').focus();ch.scrollIntoView({block:'start'})}
  })
  function clear(){
    const field=$('topicSearch');field.value='';search();field.focus()
  }
  // Состояние поиска принадлежит этой вкладке. Оно не входит в учебный журнал.
  function snapshot(){return {preview,query,count,ret}}
  function change(k,back,requested){
    const saved=back?bookBack?.index:null
    if(saved){query=saved.query;count=saved.count;ret=saved.ret}
    else if(k==='toc'&&!preview&&screen!=='toc'){query='';count=10}
    const mode=saved?.preview??requested??(preview||(bookPage?.n===k&&bookPage.preview))
    preview=typeof k==='number'&&(mode==='practice'||k!==state.step)&&mode
  }
  function banner(n){
    if(!preview)return ''
    if(preview==='practice')return bookReader.practiceBanner(n)
    if(preview==='recall')return '<aside class="topic-view recall-view"><small>Вы вернулись к знакомому материалу. Закладка сохранена.</small>'+
      (state.step?'<button onclick="resumeBookmark()">← Вернуться к занятию · с. '+state.step+'</button>':'')+
      '<button class="soft" onclick="go('+n+',false,false)">Учиться отсюда</button></aside>'
    return '<aside class="topic-view" aria-label="Просмотр результата"><small>Просмотр из поиска · ответы сохраняются, закладка остаётся на месте.</small>'+
      '<button onclick="go(\'toc\')">← К поиску</button>'+
      (state.step?'<button onclick="resumeBookmark()">К закладке · с. '+state.step+'</button>':'')+
      '<button class="soft" onclick="go('+n+',false,false)">Учиться отсюда</button></aside>'
  }
  function restore(){
    if(screen!=='toc'||!query)return
    $('topicSearch').value=query
    search()
  }
  function focusAfter(source){
    let target
    if(source.matches('.choice, #listentry button'))target=root.querySelector('.paper [aria-live] .note, #listentry .note')
    if(!target&&source.getAttribute('onclick')?.includes('state.shown['))target=root.querySelector('.choice')
    if(!target&&source.matches('button[onclick]')){
      target=[...root.querySelectorAll('button[onclick]')].find(b=>!b.disabled&&b.getAttribute('onclick')===source.getAttribute('onclick'))
    }
    if(!target)return
    if(target.matches('.note')){target.tabIndex=-1;target.setAttribute('role','status')}
    target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})
  }
  return {contents,search,clear,snapshot,change,restore,banner,focusAfter,get preview(){return preview}}
})()

// Предложения для трудных переходов внутри уже существующего блока разбора.
// Не включаем попытки в вопрос. Их можно добавить только отдельным действием.
const bookCoach = (() => {
  const questions=[
    [[3,4,5,7],'Сравниваю букву и звук.','Как проверить, не добавляю ли я часть названия буквы, когда читаю слог?'],
    [[13,15,16],'Уже встречались имена и слоги.','Где мне опираться на слышимый звук, а где на значение и форму слова?'],
    [[14,19,20],'От отдельных слов перехожу к предложению.','Как проверить, сохранилась ли мысль после замены одного слова?'],
    [[26,41,42,43,46],'Разбираю род существительного и роль артикля.','Какие сведения о предмете и собеседнике нужны для выбора артикля?'],
    [[35,36],'Сравниваю звуки с помощью схем.','Как отдельно проверить положение языка и работу губ?'],
    [[47,48,50],'Учусь отличать сообщение от обращения к человеку.','Как понять, о ком говорят и к кому обращаются?'],
    [[56,57,60,62,213,216],'Разбираю, кто действует и что он делает.','Как отделить основу от окончания и проверить написание, если звучание совпадает?'],
    [[61,121],'Сравниваю предложения о человеке и о предмете.','Как определить роль группы слов, если её место изменилось?'],
    [[65],'Сравниваю пробелы на письме и слоги в речи.','Как последнему звуку слова найти место в звучащей фразе?'],
    [[143,144],'Сравниваю звучание слова отдельно и рядом с другим словом.','Как различить сцепление и связывание?'],
    [[73,76,83,84],'Сравниваю гласный в разных окружениях.','Как проверить, слышен ли после гласного ещё один согласный?'],
    [[93,98,158],'Разбираю границу двух слов.','Как проверить, нужен ли апостроф?'],
    [[153,163],'Пробую выразить отрицание.','Как проверить, что именно я отрицаю?'],
    [[204,206],'Сравниваю высказывания о нескольких лицах.','Как связать смысл фразы со звучанием на границе слов?'],
    [[263,553],'Разбираю указание направления.','Что меняется при соединении предлога с артиклем?'],
    [[386],'Сравниваю разрешение и просьбу.','Кто выполнит действие в каждом вопросе?'],
    [[313,323,373,393],'Сопоставляю действия и планы.','Как по окружению глагола понять намерение говорящего?'],
    [[513,528,548],'Учусь выбирать форму глагола.','Какие признаки помогут выбрать подходящий образец спряжения?'],
    [[603],'В разных ситуациях встречаю одно и то же название продукта.','Как намерение говорящего влияет на выбор артикля?']
  ]
  const forPage=n=>questions.find(row=>row[0].includes(n))
  const modes=[
    'Базыч, помогите разобраться в правиле на другом, уже знакомом мне примере.',
    'Базье, попросите меня объяснить свой выбор. Найдите первый спорный шаг, задайте один наводящий вопрос и дождитесь моего исправления.'
  ]
  function controls(n){
    if(!forPage(n))return ''
    return '<div class="coach-options" role="group" aria-label="С кем разобрать вопрос">'+
      '<button aria-pressed="true" onclick="bookCoach.select(0)">Базыч · понять правило</button>'+
      '<button aria-pressed="false" onclick="bookCoach.select(1)">Базье · проверить рассуждение</button></div>'
  }
  function apply(n,blind){
    const topic=forPage(n)
    if(!topic)return
    if(blind){root.querySelector('.coach-options').hidden=true;return}
    const el=$('prompt')
    el.dataset.person=modes[0]
    const question=bookCompanions.prompt(n)||topic[1]+' '+topic[2]
    el.value=modes[0]+'\n'+question+'\n'+el.value
  }
  function select(i){
    const el=$('prompt'), current=el.dataset.person
    const rest=current&&el.value.startsWith(current+'\n')?el.value.slice(current.length+1):el.value
    el.value=modes[i]+'\n'+rest
    el.dataset.person=modes[i]
    root.querySelectorAll('.coach-options button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  }
  return {controls,apply,select}
})()
