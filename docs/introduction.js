'use strict';
// Введение располагается перед нумерованными уроками. Открытие его страниц
// не меняет ни закладку в книге, ни журнал выполненных упражнений.
// Данные введения хранятся отдельно от номерных заданий книги.
// Копия содержит только варианты и режим ответа, пояснения берутся из учебника.
function cleanIntro(v){
  if(v===undefined)return {position:1,answers:{},heard:{},read:{},visited:{}}
  const check=value=>{if(!value)throw Error('Повреждены данные введения')}
  const record=value=>value&&typeof value==='object'&&!Array.isArray(value)
  const section=k=>/^[1-8]$/.test(k)
  const sound=k=>/^[234]$/.test(k)
  check(record(v)&&Number.isInteger(v.position)&&section(v.position))
  const fields=['visited','heard','read','answers']
  check(Object.keys(v).every(k=>k==='position'||fields.includes(k)))
  for(const field of fields){
    check(record(v[field]))
    for(const [k,x] of Object.entries(v[field])){
      check(section(k))
      if(field==='answers'){
        check(record(x)&&[0,1].includes(x.first)&&[0,1].includes(x.last))
        check(Object.keys(x).every(k=>['first','last','firstMode','lastMode'].includes(k)))
        for(const mode of [x.firstMode,x.lastMode]){
          if(!sound(k))check(mode==='choice')
          else check((mode==='audio'&&v.heard[k]===true)||(mode==='text'&&v.read[k]===true))
        }
        check(x.firstMode!=='text'||x.lastMode==='text')
      }else check(x===true&&(field==='visited'||sound(k)))
    }
  }
  return v
}
function getIntroPosition(){return state.intro?.position||1}
const firstSteps = (() => {
  const heading = ['Знакомство в кафе','Знакомые слова','Буква и звук','Музыка фразы','Как меняется смысл','От первого разговора к итоговой работе','Как проверить себя','Как продолжить занятия']
  const fr = s => '<i lang="fr">'+s+'</i>'
  const jump = (n, label, cls='') => `<button class="${cls}" onclick="go('pre${n}')">${label}</button>`
  const listen = (key,label) => aud(key,label)
  const line = (key,ru,voice=key) => `<div class="pro-line"><div><span lang="fr">${key}</span><small>${ru}</small></div>${listen(voice,'Слушать').replace('<button ', '<button aria-label="Слушать · '+key+'" ')}</div>`
  const board = content => `<div class="pro-sample">${content}</div>`
  const cue = (s) => `<p class="pro-cue">${s}</p>`
  const scenes = [
    {
      file:'campagne', name:'План кампании', page:0,
      alt:'Базыч в треуголке измеряет циркулем путь к слову Bonjour ! Базье следит за маршрутом на карте.',
      lines:['Начнём с '+fr('Bonjour !'),'А дальше?','Дальше они ответят. Вот тут и начнутся трудности.']
    },
    {
      file:'ami', name:'Первое слово', page:5,
      alt:'Базье сидит на первом из трёх кубиков A, M, I. Базыч прячет за спиной смятый черновик.',
      lines:['Первое слово в нашем учебнике — «друг». Я сам выбирал.','Я видел черновик. Там было «император».']
    },
    {
      file:'lit', name:'Немая буква', page:13,
      alt:'Базыч направил слуховую трубу на слово lit. Базье сидит на доске над буквой t.',
      lines:['Я слышу, как в Лионе упала вилка.','А букву '+fr('t')+' в '+fr('lit')+'?','Нет.','Значит, слух у тебя отличный.']
    }
  ]
  const dialogue = s => '<div class="pro-say">'+s.lines.map((line,i)=>
    '<p><b>'+(i%2?'Базье':'Базыч')+'</b><span>'+line+'</span></p>').join('')+'</div>'
  const picture = s => '<button type="button" class="pro-image" aria-label="Увеличить иллюстрацию «'+s.name+'»" onclick="firstSteps.openArt('+s.page+')">'+
    '<img src="media/'+s.file+'.webp" '+(s.page?'width="1536" height="1024"':'width="1122" height="1402" fetchpriority="high"')+' alt="'+s.alt+'"></button>'
  function illustration(n){
    const s=scenes.find(item=>item.page===n)
    if(!s)return ''
    if(!n)return '<figure class="pro-art">'+picture(s)+'</figure>'
    const word=n===5?'ami':'lit'
    return '<figure class="pro-scene">'+picture(s)+'<figcaption>'+dialogue(s)+
      '<div class="pro-word">'+listen(word,'<i lang="fr">'+word+'</i>')+
      (n===5?'друг':'читает')+'</div></figcaption></figure>'
  }
  // Просмотр рисунков не открывает уроки и не трогает учебную закладку.
  function openArt(n){
    const box=document.createElement('dialog')
    box.className='pro-gallery'
    box.setAttribute('aria-labelledby','pro-art-title')
    box.innerHTML='<div class="pro-toolbar"><button type="button" aria-label="Предыдущая иллюстрация">←</button>'+
      '<div id="pro-art-title" aria-live="polite"></div><button type="button" aria-label="Следующая иллюстрация">→</button>'+
      '<button type="button" aria-label="Закрыть" autofocus>×</button></div><img alt=""><div class="pro-script"></div>'
    let i=scenes.findIndex(s=>s.page===n)
    const [prev,next,close]=box.querySelectorAll('button')
    function display(offset){
      i=(i+offset+scenes.length)%scenes.length
      const s=scenes[i], img=box.querySelector('img')
      img.src='media/'+s.file+'.webp'
      img.alt=s.alt
      box.querySelector('#pro-art-title').textContent=(s.page?'С. '+s.page+' · ':'')+s.name
      box.querySelector('.pro-script').innerHTML=dialogue(s)
      box.scrollTop=0
    }
    prev.onclick=()=>display(-1)
    next.onclick=()=>display(1)
    close.onclick=()=>box.close()
    box.onclick=e=>{if(e.target===box)box.close()}
    box.onkeydown=e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault()
        display(e.key==='ArrowRight'?1:-1)
      }
    }
    box.onclose=()=>box.remove()
    display(0)
    document.body.append(box)
    box.showModal()
  }
  function resume(cls='pro-link'){
    const i=getIntroPosition()
    return state.intro?.visited[i]?`<button class="${cls}" onclick="resumeBookmark(true)">Вернуться к введению · 00.${i}</button>`:''
  }
  function home(){
    const n=state.step
    const introReturn=resume(n?'pro-link':'btn')
    const first=!n&&!introReturn
    const introStart=introReturn&&getIntroPosition()===1?'':jump(1,first?'<span>Начать самостоятельно<small>Введение в язык</small></span><span aria-hidden="true">→</span>':'Введение в язык <span aria-hidden="true">→</span>',first?'btn':'pro-link')
    const tour=first?'<button class="tour-invite" onclick="bookTour.start()"><span aria-hidden="true">?</span>Показать, как пользоваться</button>':''
    const bookmark = n?`<section class="pro-mark" aria-label="Закладка"><div><small>Ваша закладка · Глава ${chap(n).no} · Урок ${unit(n)}</small><b>${title[n]}</b></div><button class="btn" onclick="resumeBookmark()">Продолжить · с. ${n} <span aria-hidden="true">→</span></button></section>`:''
    return `<div class="pro-home">
      <section class="pro-cover">
        ${bookmark}
        <div class="pro-title">
          <div class="pro-kicker">Начальный том <b>✦</b> 30 глав · 121 урок</div>
          <h1>Французский<br> <em>с нуля</em><span>.</span></h1>
          <p>Во введении вместе с Милой Вы разберёте, как звучат слова и как из них складывается фраза. Сегодня Вы сможете представиться и прочесть первое слово.</p>
          <div class="pro-start">${introReturn}${introStart}${tour}</div>
          <div class="pro-shortcut"><button class="pro-link" onclick="go(${n?"'abc'":"1"})">Алфавит со звуком</button><small>${n?'Открыть без переноса закладки':'Глава I · Урок 1'}</small></div>
          <div class="pro-voice">${listen('Bonjour !','<span lang="fr">Bonjour !</span>')}<small>Здравствуйте! Послушайте и повторите.</small></div>
          <div class="pro-campaign"><div class="pro-kicker">План кампании</div>${dialogue(scenes[0])}</div>
        </div>
        ${illustration(0)}
      </section>
      <section class="pro-method">
        <div class="pro-kicker">Как мы учимся</div><h2>От звука к собственной фразе</h2>
        <div class="pro-voice">${listen('Bonjour, je m’appelle Mila.','<span lang="fr">Bonjour, je m’appelle Mila.</span>')}<small>Здравствуйте, меня зовут Мила.</small></div>
        <ol><li><b>Слушайте</b>Прослушайте пример целиком. Затем повторите его вслух, сохраняя ритм. При желании замедлите запись до 0,8×.</li>
        <li><b>Разбирайтесь</b>Сравните две реплики. Найдите, что изменилось в звучании, на письме и в смысле. Сверьтесь с объяснением.</li>
        <li><b>Говорите сами</b>Закройте образец и скажите фразу о другом человеке. На следующий день вспомните её и проверьте себя по записи.</li></ol>
      </section>
      <section class="pro-plan">
        <div><div class="pro-kicker">Цель и путь</div><h2>Что Вы сможете сказать</h2>
        <p>В первой главе Вы прочтёте ${fr('ami')} («друг») и составите предложение ${fr('Mila lit.')} («Мила читает»). Затем научитесь уточнять, о какой книге речь, и спрашивать собеседника, что он ищет.</p>
        <p>В следующих главах Вы научитесь рассказывать о себе, договариваться о встрече, узнавать цену и покупать билет. В этом томе <b>30 глав и 121 урок</b>.</p>
        <p>В конце тома Вы напишете другу, когда приезжаете в Лион и как найти кафе у вокзала. Сможет ли он по Вашему сообщению прийти вовремя и найти Вас?</p>
        <p>Цель всей программы — <b>уровень B1</b>. Вы сможете понимать главное в разговоре на знакомую тему, рассказывать о событиях и объяснять своё мнение. Этот том даёт начальную подготовку. Для B1 потребуется продолжение курса и практика общения.</p></div>
        <div class="pro-session"><div class="pro-kicker">Первое занятие</div><h2>С чего начать</h2>
        <p>Пройдите восемь разделов введения. Для слуховых упражнений включите звук. Микрофон не нужен. Скажите своё имя и попробуйте заказать кофе. Затем откройте первый урок и прочтите первое слово. Если хочется остановиться, сделайте перерыв между разделами. Вернуться к любому из них можно через оглавление.</p>
        ${jump(1,'Открыть введение →','pro-link')}
        <button class="pro-link" onclick="go(1)">Глава I · От алфавита к слову →</button>
        <small>Урок 1 · страницы 1–8. Если Вы узнаёте A, M, I и можете прочесть новое имя из этих букв, переходите дальше.</small>
        ${n>1?'<small>Переход на страницу 1 передвинет закладку. Ответы сохранятся.</small>':''}</div>
      </section>
      <section class="pro-service"><h2>Для занятий</h2>
      <div class="pro-links"><button onclick="go('toc')">Оглавление</button><button onclick="go('dict')">Мой словарь</button><button onclick="go('review')">Повторение и практика</button>${n?`<button onclick="go(${starts[unit(n)]})">С начала урока</button>`:''}</div>
      ${bookTools()}
      ${n?progressBook():''}
      <div class="pro-links"><button onclick="copyFile()">Скачать копию</button><button onclick="document.getElementById('fileN').click()">Восстановить</button><button onclick="openReset()">Сбросить прогресс</button></div>
      <details><summary>Закладка и резервная копия</summary><p>Место и ответы сохраняются в этом браузере. Введение, алфавит и словарь можно открывать без потери места. Закладка показывает, где Вы остановились. В разделе «Прогресс» можно посмотреть результаты упражнений.</p><p>Перед сменой устройства или очисткой данных скачайте файл внизу страницы в разделе «Мой прогресс и резервная копия». Загрузите его в том же разделе на другом устройстве.</p></details>
      <details><summary>Звук и темп речи</summary>${audioInfo}</details>
      </section></div>`
  }
  const quiz = [
    ['Нора хочет назвать своё имя. Какую реплику ей выбрать?',[
      ['Bonjour, Nora !','Так Вы здороваетесь с Норой. Чтобы назвать себя, начните с <i lang="fr">Je m’appelle…</i>','fr'],
      ['Je m’appelle Nora.','Верно. Нора назвала себя. Теперь вместо Nora произнесите своё имя.','fr']],1],
    ['Что делает Мила?',[
      ['Рассматривает фотографию','Верно. <i lang="fr">Je regarde la photo.</i> — «Я смотрю на фотографию». Ключ к смыслу здесь — <i lang="fr">photo</i>.'],
      ['Слушает радио','Прислушайтесь к началу последнего слова. В <i lang="fr">radio</i> Вы услышите «р», в <i lang="fr">photo</i> — «ф». Сравните с записями выше.']],0,'Je regarde la photo.'],
    ['Сколько звуков в слове со значением «читает»?',[
      ['Три','Три — число букв. Проверьте, все ли они звучат. В этой форме конечная t молчит.'],
      ['Два','Верно. Слышны /l/ и /i/. На письме сохраняем все три буквы.']],1,'lit'],
    ['Собеседник ждёт ответа?',[
      ['Да, он спрашивает','Верно. В этом примере <i lang="fr">Tu parles ?</i> Слова остались на своих местах. Вопрос можно узнать по мелодии.'],
      ['Нет, просто сообщает','В этой паре голос идёт вверх в конце вопроса. На письме ту же роль играет вопросительный знак. Сравните с сообщением выше.']],0,'Tu parles ?'],
    ['Вчера Вы с Милой купили одну книгу. Как сообщить другу, который был с Вами и помнит покупку, что Мила читает именно её?',[
      ['Mila lit un livre.','Эта фраза говорит, что Мила читает какую-то книгу. Вам нужна та самая, которую Вы выбрали вместе.','fr'],
      ['Mila lit le livre.','Верно. Слово <i lang="fr">le</i> помогает собеседнику узнать ту самую книгу.','fr']],1],
    ['Вы сообщили, что приедете в Лион в пятницу. Как проверить, достаточно ли этого для встречи?',[
      ['Выяснить, сможет ли друг найти кафе и прийти вовремя','Верно. Читателю нужны и точное время, и ориентиры. Теперь укажите час и опишите место встречи.','ru'],
      ['Убедиться, что название города написано верно','Без точного времени и ориентиров друг не узнает, когда и где Вас ждать. Проверьте сообщение глазами адресата.','ru']],0],
    ['Вы умеете попросить кофе для себя. Как проверить, получится ли изменить заказ?',[
      ['Снова прочитать ту же просьбу вслух','Чтение помогает отработать звучание. Чтобы проверить свой выбор слов, измените число чашек и уберите образец.'],
      ['Без образца попросить кофе для двоих','Верно. Ситуация изменилась. Теперь нужно самому выбрать число и произнести всю просьбу.']],1],
    ['Вы собираетесь сменить телефон. Как перенести черновик и первую попытку?',[
      ['Скачать копию и восстановить её на новом устройстве','Верно. После восстановления сверьте закладку, текст и первую попытку и только потом убирайте старую копию.'],
      ['Открыть ту же ссылку на новом телефоне','Ссылка открывает учебник. Ответы остались в браузере на прежнем телефоне. Найдите там «Скачать копию».']],0]
  ]
  const modeName=(i,mode)=>mode==='text'?'с текстом':mode==='audio'?
    (i===1?'после записи':'после записи · знакомый пример'):'выбор'
  function explanation(i,entry){
    if(!entry)return ''
    const [,rows,correct]=quiz[i]
    const ok=entry.last===correct, first=entry.first
    const quote=k=>rows[k][2]==='fr'?'<span lang="fr">'+rows[k][0]+'</span>':rows[k][0]
    const changed=first!==entry.last||entry.firstMode!==entry.lastMode
    const method=mode=>mode==='choice'?'':' · '+modeName(i,mode)
    return (ok?'':'<b>Ещё раз. </b>')+rows[entry.last][1]+
      '<small>Первая попытка'+method(entry.firstMode)+' · '+(first===correct?'верно':'ошибка')+
      ' («'+quote(first)+'»).'+(changed?' Последний ответ'+method(entry.lastMode)+' — «'+quote(entry.last)+'».':'')+'</small>'
  }
  function test(i){
    const [q,answers,correct,audio]=quiz[i],n=i+1,d=state.intro
    const entry=d?.answers[n],read=d?.read[n],heard=d?.heard[n]
    const ready=!audio||read||heard
    const info=read?'С опорой на текст. Повтор со звуком останется тренировкой.':
      heard?'Запись завершилась. Теперь выберите ответ.':'Дослушайте запись или выберите чтение. Ответ можно изменить.'
    return `<section class="pro-test" data-probe="${i}"><div class="pro-kicker">Попробуйте сами</div><p><b>${q}</b></p>
    ${audio?`<small>${i>1?'Знакомый пример. ':''}Это самопроверка без зачёта за аудирование.</small>
    <div class="pro-links"><button type="button" class="audio" data-study-blind onclick="firstSteps.hear(this)">▶ Слушать пример</button>
    ${read?'':'<button type="button" class="pro-read" onclick="firstSteps.showText(this)">С текстом · вместо слуховой пробы</button>'}</div>
    <div class="pro-state" role="status">${info}</div>${read?'<p class="pro-transcript">'+fr(audio)+'</p>':''}`:''}
    <div class="pro-answers">${answers.map(([t,,lang],j)=>`<button class="soft" aria-pressed="${entry?.last===j}" onclick="firstSteps.answer(this,${j})"${lang?' lang="'+lang+'"':''}${ready?'':' disabled'}>${t}</button>`).join('')}</div>
    <div role="status" tabindex="-1" class="pro-result" data-ok="${entry?.last===correct}">${explanation(i,entry)}</div></section>`
  }
  function unlock(box,i,mode){
    if(!box.isConnected||screen!=='pre'+(i+1))return
    state.intro[mode][i+1]=true
    save()
    // Обновить только пробу. Не менять позицию или раскрытые примеры статьи.
    const fresh=document.createElement('template')
    fresh.innerHTML=test(i)
    box.replaceChildren(...fresh.content.firstElementChild.childNodes)
    const target=box.querySelector('.pro-answers button')
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'nearest'})
  }
  function hear(el){
    const box=el.closest('.pro-test'),i=Number(box.dataset.probe)
    // Сам плеер вызывает обработчик только после окончания всей записи.
    play(quiz[i][3],el,()=>{
      if(!audioTag.ended||!audioTag.played.length||audioTag.played.start(0)>.05||
         audioTag.played.end(0)<audioTag.duration*.9)return
      unlock(box,i,'heard')
    })
  }
  function showText(el){
    halt()
    const box=el.closest('.pro-test')
    unlock(box,Number(box.dataset.probe),'read')
  }
  function answer(el,j){
    const box=el.closest('.pro-test'),i=Number(box.dataset.probe),n=i+1
    const d=state.intro,[,,correct,audio]=quiz[i]
    if(!box.isConnected||screen!=='pre'+n||(audio&&!d.heard[n]&&!d.read[n]))return
    const mode=!audio?'choice':d.read[n]?'text':'audio'
    const prev=d.answers[n]
    d.answers[n]={first:prev?.first??j,firstMode:prev?.firstMode??mode,last:j,lastMode:mode}
    save()
    box.querySelectorAll('.pro-answers button').forEach(x=>x.setAttribute('aria-pressed',String(x===el)))
    const result=box.querySelector('.pro-result')
    result.dataset.ok=String(correct===j)
    const status=root.querySelector('.pro-menu .pro-current small')
    if(status)status.textContent=correct===j?'ответ верен':'повторите'
    result.innerHTML=explanation(i,d.answers[n])
    result.focus({preventScroll:true})
    result.scrollIntoView({block:'nearest'})
  }
  function read(i){
    switch(i){
    case 1:return `<p class="pro-lead">Вы сидите в кафе на берегу Сены. У девушки за соседним столиком такая же книга, как у Вас. Она замечает это, улыбается и заговаривает первой.</p>
    ${board(line('Bonjour, je m’appelle Mila.','Здравствуйте, меня зовут Мила.')+line('Bonjour, Mila !','Здравствуйте, Мила!'))}
    <p>В этой сцене Вы научитесь отличать приветствие от представления. Сначала слушайте и смотрите на перевод. Читать по-французски и знать названия букв пока не требуется. Если речь кажется быстрой, нажмите «1×» во время воспроизведения и запустите запись ещё раз.</p>
    <p>Послушайте обе реплики. Какое слово Вы услышали дважды? ${fr('Bonjour')} — так можно поздороваться днём с человеком, которого Вы видите впервые. Вечером Вы часто услышите ${fr('Bonsoir')} («Добрый вечер»). С другом можно сказать ${fr('Salut !')} («Привет!»).</p>
    <h2>Теперь Ваша очередь</h2>
    <p>Мила спрашивает Ваше имя. Послушайте вопрос и ответ Поля. Найдите имя в конце второй записи. Затем назовите себя.</p>
    ${board(line('Vous vous appelez comment ?','Как Вас зовут?')+line('Je m’appelle Paul.','Меня зовут Поль.'))}
    <p>Повторите начало за Полем. ${listen('je m’appelle','Je m’appelle…')} Вместо ${fr('Paul')} поставьте своё имя. Даже если часть звуков пока непривычна, Вы уже можете представиться.</p>
    ${cue('В этом разговоре <i lang="fr">vous</i> — вежливое «Вы». К близкому другу обычно обращаются на <i lang="fr">tu</i> — «ты». Поначалу запомните вопрос целиком. Его устройство разберём позднее.')}
    ${test(0)}`
    case 2:return `<p class="pro-lead">Французский уже звучал в Вашей речи. Вспомните слова «кафе», «метро», «меню». Встретив их на французской вывеске, Вы сможете догадаться о смысле ещё до перевода.</p>
    <p>Французский вырос из разговорной латыни. Вместе с итальянским, испанским и другими родственными языками он входит в романскую группу. Французскую речь Вы услышите и в Париже, и в Монреале, и в Дакаре. Произношение и привычные выражения могут различаться. В этой книге мы начнём с одного образца произношения.</p>
    <h2>От вывески к звучанию</h2>
    <p>Прочтите глазами три подписи и включите звук. Какую букву или пару букв Вы услышали иначе, чем ожидали?</p>
    ${board(line('café','кофе или кафе')+line('photo','фотография')+line('la radio','радио'))}
    <p>Первое слово начинается со звука «к». В ${fr('photo')} сочетание ${fr('ph')} передаёт один звук «ф». Перед ${fr('radio')} Вы услышали ещё короткое ${fr('la')}. Оно связано с названием предмета. В пятом разделе мы увидим, зачем нужны такие слова.</p>
    ${cue('Сначала ищите в реплике знакомую часть. Этого часто хватает, чтобы уловить тему. В следующей записи говорит Мила. Пока можно слушать только конец фразы.')}
    ${test(1)}`
    case 3:return `<p class="pro-lead">Во французском алфавите 26 букв. Их пишут слева направо. Знакомый облик буквы бывает обманчив. Латинская B похожа на русскую В, а её название начинается со звука «б».</p>
    <div class="pro-letters">${['A','B','M','I','T'].map(c=>listen(c,c+' '+c.toLowerCase())).join('')}</div>
    <p>Нажмите на M. Её название можно приблизительно передать как «эм». Теперь медленно произнесите «мама». В начале Вы сомкнули губы и сразу произнесли звук «м». Так же различаются название и звук французской M.</p>
    <h2>Что означают косые черты</h2>
    <p>Буквы мы пишем, звуки слышим. Для звуков есть особая запись — <b>транскрипция</b>. Её узнают по косым чертам. Сами черты не произносят. Пока достаточно проследить за одним звуком.</p>
    ${board(line('M','название буквы · /ɛm/','M')+line('m','звук · /m/','m')+line('ami','друг · /ami/','ami'))}
    <p>В записи ${fr('ami')} три звука — /a/, /m/ и /i/. Гласных два — /a/ и /i/. Здесь на каждый гласный приходится одна произносимая часть слова, или <b>слог</b>. Значит, слогов два. При чтении соедините ${fr('a')} и ${fr('mi')}. Теперь сравните две записи с буквой ${fr('t')}.</p>
    ${board(line('ta','твоя · /ta/','ta')+line('lit','читает · /li/','lit'))}
    <p>В ${fr('ta')} слышны два звука, /t/ и /a/. В ${fr('lit')} конечная ${fr('t')} остаётся только на письме. Не всякая конечная буква молчит. Каждый новый случай будем проверять по записи.</p>
    <details><summary>А где é, è, ê, ç и ë?</summary><p>Это варианты букв с дополнительными знаками. У каждого своё место в написании слова. Сравните ${fr('café')} и ${fr('fête')} («праздник»). Над ${fr('e')} стоят разные знаки, и гласные звучат по-разному.</p><div class="actions">${listen('café','café')}${listen('fête','fête')}</div><p>В ${fr('français')} («французский») хвостик у ${fr('ç')} подсказывает звук «с». В имени ${fr('Noël')} две точки подсказывают, что гласные читаются раздельно. В алфавите отдельных мест для этих написаний нет.</p></details>
    ${test(2)}`
    case 4:return `<p class="pro-lead">Вслушайтесь в короткую реплику. Одинаковые слова могут прозвучать как сообщение или как вопрос. Сравните, что сделал голос к концу каждой фразы. В первой Мила сообщает, во второй спрашивает.</p>
    ${board(line('Tu parles.','Ты говоришь.')+line('Tu parles ?','Ты говоришь?'))}
    <p>В первой записи голос к концу опускается, во второй поднимается. Движение голоса помогает узнать вопрос. В этой паре запишем те же слова и поставим в конце вопросительный знак вместо точки. Повторите вопрос, как будто Вы удивились, что собеседник уже говорит по-французски. На письме вопросительный знак отделён пробелом.</p>
    <h2>Почему трудно услышать пробелы</h2>
    <p>Произнесите по-русски «Мила читает». В каждом слове есть ударный слог. Во французской речи несколько слов часто произносятся вместе, и голос выделяет последний произнесённый слог всей группы. Такая группа называется ритмической.</p>
    ${board(line('Mila lit.','Мила читает.')+line('Mila lit le livre.','Мила читает эту книгу.'))}
    <p>В первом примере слегка выделите ${fr('lit')}. Во втором доведите голос до ${fr('livre')}. Попробуйте произнести каждую реплику на одном выдохе. Вторая поместилась в одну группу, хотя стала длиннее.</p>
    <h2>Откуда взялся ещё один звук?</h2>
    <p>Послушайте отдельно слово ${fr('vous')} («Вы»), а затем вместе с ним ещё одно слово. Заметьте, появился ли между ними звук «з».</p>
    ${board(line('vous','Вы')+line('vous avez','у Вас есть'))}
    <p>Когда ${fr('vous')} звучит отдельно, последней буквы ${fr('s')} не слышно. А в ${fr('vous avez')} она даёт звук /z/ в начале следующего слога. Такое соединение называют <b>связыванием</b>. Оно возникает только в определённых сочетаниях. Пока запомните эту пару на слух.</p>
    <details><summary>Попробуйте услышать французский носовой гласный</summary><p>В начале ${fr('bonjour')} сочетание ${fr('on')} передаёт один гласный. При его произнесении часть воздуха проходит через нос. Отдельного звука «н» перед следующей частью слова здесь нет.</p>${listen('bonjour','Bonjour')}<p>Пока достаточно услышать разницу. В четвёртой главе Вы потренируетесь произносить такие гласные.</p></details>
    ${test(3)}`
    case 5:return `<p class="pro-lead">Мила рассказывает о себе. Сначала понаблюдайте, как меняется первое слово в трёх репликах. Свою фразу Вы составите после разбора.</p>
    ${board(line('Elle parle.','Она говорит.')+line('Tu parles.','Ты говоришь.')+line('Je parle.','Я говорю.'))}
    <p>Послушайте последние слова. ${fr('Parle')} и ${fr('parles')} в этих фразах звучат одинаково. Зато первое слово сразу сообщает, кто говорит. Первые слова указывают на людей, не называя их по имени. Это <b>местоимения</b>. В этих примерах местоимение нельзя опустить. По-русски можно ответить «Говорю», по-французски скажем ${fr('Je parle.')}</p>
    <p>Скажите другу, что делает Мила, затем обратитесь к ней на «ты» и, наконец, скажите то же самое о себе. Сверьте первое слово каждой реплики с образцами. Подробнее разберём местоимения во II и III главах.</p>
    <h2>О какой книге речь?</h2>
    <p>Представьте, что издали Вы видите в руках Милы книгу. Название Вам неизвестно. Затем Вы подходите ближе и узнаёте ту самую книгу, которую вчера выбрали вместе.</p>
    ${board(line('Mila lit un livre.','Мила читает книгу.')+line('Mila lit le livre.','Мила читает ту самую книгу.'))}
    <p>Изменилось только короткое слово перед ${fr('livre')} («книга»). Оно называется <b>артиклем</b>. Здесь ${fr('un')} означает одну из книг, а ${fr('le')} указывает на книгу, которую собеседник может узнать. В русском такую разницу часто передаёт сама ситуация.</p>
    ${cue('Запоминайте название предмета вместе с артиклем. У слова <i lang="fr">livre</i> в значении «книга» мужской род, хотя русское «книга» женского рода. Ваша первая пара — <i lang="fr">le livre</i>.')}
    ${test(4)}`
    case 6:return `<p class="pro-lead">Мила остаётся с Вами за столиком. Подходит официант. Сравните два заказа. Как меняется просьба, когда Вы заказываете кофе ещё и для Милы?</p>
    ${board(line('Bonjour !','Здравствуйте!')+line('Je voudrais un café.','Мне, пожалуйста, один кофе.')+line('Je voudrais deux cafés.','Мне, пожалуйста, два кофе.')+line('Merci !','Спасибо!'))}
    <p>Начните с ${fr('Je voudrais…')} («Я хотел бы…» или «Я хотела бы…»). Для одного кофе добавьте ${fr('un café')}, для двух — ${fr('deux cafés')}. Во втором случае на письме появилось ${fr('s')}. В этой фразе его не слышно.</p>
    <p>Официант принёс кофе. Как поблагодарить его? Вспомните ответ и сверьтесь с последней записью.</p>
    <h2>Как будет расти Ваше умение</h2>
    <p>Произнести просьбу по образцу — первый шаг. Вот какие задачи Вы сможете решать дальше.</p>
    <ul><li><b>I–V.</b> Прочесть новое имя, услышать разницу звуков, соединить имя и действие в предложении.</li>
    <li><b>VI–XII.</b> Уточнить, где книга и кому она принадлежит, описать её и указать количество.</li>
    <li><b>XIII–XX.</b> Спросить о планах, предложить встречу и договориться о новом времени.</li>
    <li><b>XXI–XXX.</b> Познакомиться, уточнить адрес, понять дату и цену, объяснить дорогу.</li></ul>
    <h2>Итоговая работа тома</h2>
    <p>В «Мастерской речи» после главы XXX Вас ждёт «Встреча в Лионе». Напишите другу, когда и на чём Вы приедете, как он доберётся до вокзала и найдёт кафе. Предложите чай или кофе. Проверьте сообщение глазами друга. Хватит ли сведений, чтобы найти Вас? Понятно ли, что Вы ему предлагаете?</p>
    ${cue('Том даёт начальную подготовку. Цель всей программы — B1. Чтобы подтвердить этот уровень, нужны и дальнейшие занятия, и самостоятельное общение.')}
    ${test(5)}
    <h2>А теперь без текста</h2>
    <p>Закройте образцы кнопкой ниже. Представьтесь соседке, попросите два кофе и поблагодарите официанта. После каждой реплики проверьте себя на слух.</p>
    <button class="btn" aria-expanded="false" aria-controls="pro-role" onclick="firstSteps.tryIt(this)">Спрятать образцы и начать</button>
    <div id="pro-role" hidden><ol><li>Поздоровайтесь и назовите своё имя. В записи Вы услышите имя Милы.${listen('Bonjour, je m’appelle Mila.','Сравнить приветствие')}</li><li>Попросите два кофе.${listen('Je voudrais deux cafés.','Сравнить заказ')}</li><li>Поблагодарите официанта.${listen('Merci !','Сравнить ответ')}<details><summary>Разобрать выбор слов</summary><p>${fr('Bonjour !')} — приветствие. Вы уже поздоровались. За кофе Вы благодарите официанта. Скажите ${fr('Merci !')} — «Спасибо!»</p></details></li></ol></div>
    <h2>От разговора к чтению</h2>
    <p>Если Вы смогли произнести хотя бы одну реплику по памяти, у Вас уже есть фраза, которой можно воспользоваться. Теперь разберём, как проверить себя и вернуться к трудному месту.</p>`
    case 7:return `<p class="pro-lead">Завтра Вы снова заходите в кафе. Вы узнаёте знакомую реплику на странице. А сможете ли произнести её без книги?</p>
    <h2>Одно занятие с проверкой</h2>
    <ol><li><b>Вспомните.</b> Не глядя в образец, попросите один кофе. Если фраза пока не вспоминается, отметьте, где Вы остановились.</li>
    <li><details class="pro-compare"><summary>После попытки · сверить с записью</summary><p>Включите ${listen('Je voudrais un café.','запись просьбы')} и сравните с ${fr('Je voudrais un café.')} Начало выражает просьбу, ${fr('un')} здесь указывает, сколько чашек нужно.</p></details></li>
    <li><b>Разберите ошибку.</b> Вы хотели заказать одну чашку, но сказали ${fr('deux cafés')}. Официант принесёт две. Вернитесь к числу и повторите фразу целиком. Если Вы произнесли лишний звук, медленно повторите слово и сравните с записью.</li>
    <li><b>Примените правило в другой ситуации.</b> Измените условие. Вернитесь к нему завтра без открытого образца. Если затруднение осталось, откройте пример ещё раз.</li></ol>
    ${cue('Отметка о правильном выборе показывает результат этого задания. В своей фразе проверяйте отдельно смысл, произношение и написание. Живой собеседник поможет понять, насколько ясно Вы говорите.')}
    ${test(6)}
    <h2>Новая ситуация</h2>
    <p>К Вам за столик подсел знакомый. Вы уже сделали свой заказ, он просит Вас заказать кофе только для него. Скажите официанту всю просьбу. Сначала решите, сколько новых чашек нужно принести.</p>
    <details><summary>После попытки · сверить ход решения</summary><p>За столиком двое, но Ваш заказ уже приняли. Осталась одна чашка для знакомого. Сравните с ${fr('Je voudrais un café.')} Объясните, почему здесь нужно ${fr('un')}.</p></details>`
    case 8:return `<p class="pro-lead">Представьте, что Вы остановились на странице 15 и вернулись сюда, чтобы вспомнить фразу Милы. Как продолжить с нужной строки и сохранить свой ответ?</p>
    <h2>Две закладки</h2>
    <p>С обложки «Продолжить» вернёт Вас в главу. У введения своя закладка. В «Оглавлении» можно найти раздел, звук или правило. Чтобы повторить пройденное, откройте «Повторение и практика». Начинать всё заново для этого не нужно.</p>
    <p>В «Прогрессе» смотрите историю ответов. Открытая страница показывает место чтения. Черновик можно дописать. Первая попытка показывает, что получилось сразу, а последняя — что удалось исправить. Ответы введения видны здесь, отдельно от журнала глав.</p>
    <h2>Как сохранить работу</h2>
    <p>Книга хранит данные в этом браузере. Если появится предупреждение об ошибке записи, скачайте копию до выхода. Внизу страницы откройте «Мой прогресс и резервная копия» и нажмите «Скачать копию». В файл войдут обе закладки, ответы и первые попытки, черновики, отметки помощи, история упражнений, тема, палитра и темп. В него не входят аудиофайлы и данные старой редакции S01–S03. Книга не записывает Ваш голос.</p>
    <p>Чтобы перенести работу, на другом устройстве выберите «Восстановить» и откройте свой файл. Это заменит текущие записи французского курса. Сначала скачайте их копию. Храните файлы у себя.</p>
    <p>«Сбросить прогресс» позволяет выбрать введение, отдельную главу или весь курс. Сначала сохраните копию, проверьте выбранный объём и подтвердите его или отмените действие. Настройки сохранятся.</p>
    ${test(7)}
    <h2>Теперь откройте первый урок</h2>
    <p>В алфавите найдите A, M и I. Сравните название буквы M и первый звук в слове «мама». Из трёх букв в первом уроке Вы сложите слово ${fr('ami')} — «друг».</p>`
    }
  }
  function tryIt(btn){
    halt()
    const hidden=$('pro-role').hidden
    $('pro-role').hidden=!hidden
    btn.setAttribute('aria-expanded',String(hidden))
    btn.textContent=hidden?'Вернуть образцы':'Спрятать образцы и начать'
    root.querySelector('.pro-article').classList.toggle('pro-practice',hidden)
    btn.scrollIntoView({block:'center'})
  }
  function visit(i){
    const d=state.intro
    if(d.position!==i||!d.visited[i]){
      d.position=i
      d.visited[i]=true
      save()
    }
    return page(i)
  }
  function page(i){
    const last=i===heading.length, n=state.step
    return `<article class="pro-article"><div class="pro-top"><button class="pro-link" onclick="go('home')">← На обложку</button><span>Введение · 00.${i} из ${heading.length}</span></div>
      <h1>${heading[i-1]}</h1>
      <details class="pro-nav"><summary>Все разделы введения</summary>${menu(i)}</details>
      ${read(i)}
      ${last&&n>1?`<p><b>У Вас есть закладка на странице ${n}.</b> Вы можете продолжить с неё. Переход к первой главе передвинет закладку на страницу 1. Ответы сохранятся.</p>${nextBtn(n,'Продолжить со стр. '+n,true)}`:''}
      <nav aria-label="Страницы введения">${i===1?'<button onclick="go(\'home\')">← Обложка</button>':jump(i-1,'← Назад')}
      ${last?nextBtn(1,'Глава I · Алфавит'):jump(i+1,'Дальше <span aria-hidden="true">→</span>','btn')}</nav>
      ${!last?'<small class="pro-next">Далее · '+heading[i]+'</small>':''}
    </article>`
  }
  function menu(i){
    return `<div class="pro-menu">${heading.map((name,k)=>{
      const n=k+1,a=state.intro?.answers[n]
      const status=a?(a.last===quiz[k][2]?'ответ верен':'повторите'):(state.intro?.visited[n]?'открыто':'')
      return jump(n,'00.'+n+' · '+name+(status?'<small>'+status+'</small>':''),n===i?'pro-current':'')
    }).join('')}</div>`
  }
  function contents(){
    return `<section class="pro-contents"><h2>Введение в язык</h2><div class="pro-links">${jump(1,'Начать знакомство →','pro-link')}${resume()}<button class="pro-link" onclick="go('abc')">Алфавит со звуком</button></div><details><summary>Восемь разделов введения</summary>${menu(0)}</details></section>`
  }
  return {home,page,visit,answer,hear,showText,contents,tryIt,illustration,openArt}
})()
