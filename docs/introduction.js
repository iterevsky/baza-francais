'use strict';
// Введение располагается перед нумерованными уроками. Открытие его страниц
// не меняет ни закладку в книге, ни журнал выполненных упражнений.
const firstSteps = (() => {
  const heading = ['Знакомство в кафе','Знакомые слова','Буква и звук','Музыка фразы','Как меняется смысл','Ваш первый разговор']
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
  function home(){
    const n=state.step
    const bookmark = n?`<section class="pro-mark" aria-label="Закладка"><div><small>Ваша закладка · Глава ${chap(n).no} · Урок ${unit(n)}</small><b>${title[n]}</b></div><button class="btn" onclick="go(${n})">Продолжить · с. ${n} <span aria-hidden="true">→</span></button></section>`:''
    return `<div class="pro-home">
      <section class="pro-cover">
        <div class="pro-title">
          <div class="pro-kicker">Начальный курс <b>✦</b> Цель программы — B1</div>
          <h1>Французский<br> <em>с нуля</em><span>.</span></h1>
          <p>Сегодня Вы поздороваетесь по-французски и прочтёте первое слово. Дальше научитесь знакомиться, задавать вопросы и понимать ответы. Послушайте приветствие и повторите его вслух.</p>
          <div class="pro-voice">${listen('Bonjour !','<span lang="fr">Bonjour !</span>')}<small>Здравствуйте!</small></div>
          <div class="pro-campaign"><div class="pro-kicker">План кампании</div>${dialogue(scenes[0])}</div>
          <div class="pro-start">${jump(1,'Введение в язык <span aria-hidden="true">→</span>',n?'pro-link':'btn')}<button class="pro-link" onclick="go(${n?"'abc'":"1"})">Алфавит со звуком</button></div>
        </div>
        ${illustration(0)}
        ${bookmark}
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
        <p>Цель всей программы — <b>уровень B1</b>. Вы сможете понимать главное в разговоре на знакомую тему, рассказывать о событиях и объяснять своё мнение. Этот том даёт начальную подготовку. Для B1 потребуется продолжение курса и практика общения.</p></div>
        <div class="pro-session"><div class="pro-kicker">Первое занятие</div><h2>С чего начать</h2>
        <p>Пройдите шесть коротких разделов введения. Скажите своё имя и попробуйте заказать кофе. Затем откройте первый урок и прочтите первое слово. Если хочется остановиться, сделайте перерыв между разделами. Вернуться к любому из них можно через оглавление.</p>
        ${jump(1,'Открыть введение →','pro-link')}
        <button class="pro-link" onclick="go(1)">Глава I · От алфавита к слову →</button>
        <small>Урок 1 · страницы 1–8. Если Вы узнаёте A, M, I и можете прочесть новое имя из этих букв, переходите дальше.</small>
        ${n>1?'<small>Переход на страницу 1 передвинет закладку. Ответы сохранятся.</small>':''}</div>
      </section>
      <section class="pro-service"><h2>Для занятий</h2>
      <div class="pro-links"><button onclick="go('toc')">Оглавление</button><button onclick="go('dict')">Мой словарь</button><button onclick="go('review')">Повторение и практика</button>${n?`<button onclick="go(${starts[unit(n)]})">С начала урока</button>`:''}</div>
      ${bookTools()}
      ${n?progressBook():''}
      <details><summary>Закладка и резервная копия</summary><p>Место и ответы сохраняются в этом браузере. Введение, алфавит и словарь можно открывать без потери места. Закладка показывает, где Вы остановились. В разделе «Прогресс» можно посмотреть результаты упражнений.</p><p>Перед сменой устройства или очисткой данных скачайте файл внизу страницы в разделе «Мой прогресс и резервная копия». Загрузите его в том же разделе на другом устройстве.</p></details>
      <details><summary>Звук и темп речи</summary>${audioInfo}</details>
      </section></div>`
  }
  const quiz = [
    ['Вас спросили, как Вас зовут. Какая реплика подойдёт?',[
      ['Bonjour, Mila !','Так Вы здороваетесь с Милой. Чтобы назвать себя, начните с <i lang="fr">Je m’appelle…</i>'],
      ['Je m’appelle Paul.','Верно. Поль назвал себя. Теперь вместо Paul произнесите своё имя.']],1],
    ['Что делает Мила? Сначала послушайте запись.',[
      ['Рассматривает фотографию','Верно. <i lang="fr">Je regarde la photo.</i> — «Я смотрю на фотографию». Вы узнали ключевое слово в потоке речи.'],
      ['Слушает радио','Послушайте конец фразы. При слове <i lang="fr">photo</i> губы округляются дважды. Сравните его с <i lang="fr">radio</i> выше.']],0,'Je regarde la photo.'],
    ['Сколько звуков слышно в слове lit («читает»)?',[
      ['Три','Вы посчитали буквы. Послушайте ещё раз. В этой форме конечная t молчит.'],
      ['Два','Верно. Слышны /l/ и /i/. На письме сохраняем все три буквы.']],1,'lit'],
    ['Послушайте. Собеседник ждёт ответа?',[
      ['Да, он спрашивает','Верно. В записи прозвучало <i lang="fr">Tu parles ?</i> Слова остались на своих местах. Вопрос можно узнать по мелодии.'],
      ['Нет, просто сообщает','Прислушайтесь, как голос поднимается к концу. Сравните с первой записью выше.']],0,'Tu parles ?'],
    ['Вы с Милой уже выбрали книгу. Как сказать, что она читает именно её?',[
      ['Mila lit un livre.','Эта фраза говорит, что Мила читает какую-то книгу. Вам нужна та самая, которую Вы выбрали вместе.'],
      ['Mila lit le livre.','Именно. Слово <i lang="fr">le</i> помогает собеседнику узнать ту самую книгу.']],1],
    ['Официант принёс кофе. Как поблагодарить его?',[
      ['Merci !','Да, «спасибо»! Произнесите всю сцену ещё раз без текста.'],
      ['Bonjour !','Это приветствие. Вы уже поздоровались. За кофе хочется сказать «спасибо».']],0]
  ]
  function test(i){
    const [q,answers,,audio]=quiz[i]
    return `<section class="pro-test" data-probe="${i}"><div class="pro-kicker">Попробуйте сами</div><p><b>${q}</b></p>
    ${audio?`<button type="button" class="audio" data-study-blind onclick="play('${audio}',this)">▶ Слушать пример</button>`:''}
    <div class="pro-answers">${answers.map(([t],j)=>`<button class="soft" aria-pressed="false" onclick="firstSteps.answer(this,${j})"${[0,4,5].includes(i)?' lang="fr"':''}>${t}</button>`).join('')}</div>
    <div role="status" class="pro-result"></div></section>`
  }
  function answer(el,j){
    const box=el.closest('.pro-test'), [,rows,correct]=quiz[Number(box.dataset.probe)]
    box.querySelectorAll('.pro-answers button').forEach(x=>x.setAttribute('aria-pressed',String(x===el)))
    const result=box.querySelector('.pro-result')
    result.dataset.ok=String(correct===j)
    result.innerHTML=(correct===j?'':'<b>Ещё раз. </b>')+rows[j][1]
  }
  function read(i){
    switch(i){
    case 1:return `<p class="pro-lead">Вы сидите в кафе на берегу Сены. У девушки за соседним столиком такая же книга, как у Вас. Она замечает это, улыбается и заговаривает первой.</p>
    ${board(line('Bonjour, je m’appelle Mila.','Здравствуйте, меня зовут Мила.')+line('Bonjour, Mila !','Здравствуйте, Мила!'))}
    <p>Для начала достаточно слушать. Читать по-французски и знать названия букв пока не требуется. Если речь кажется быстрой, нажмите «1×» во время воспроизведения и запустите запись ещё раз.</p>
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
    <p>Слово ${fr('ami')} состоит из двух слогов. При чтении соедините ${fr('a')} и ${fr('mi')}. Теперь сравните две записи с буквой ${fr('t')}.</p>
    ${board(line('ta','твоя · /ta/','ta')+line('lit','читает · /li/','lit'))}
    <p>В ${fr('ta')} согласный слышен. В ${fr('lit')} конечная ${fr('t')} остаётся только на письме. Не всякая конечная буква молчит. Каждый новый случай будем проверять по записи.</p>
    <details><summary>А где é, è, ê, ç и ë?</summary><p>Это варианты букв с дополнительными знаками. У каждого своё место в написании слова. Сравните ${fr('café')} и ${fr('fête')} («праздник»). Над ${fr('e')} стоят разные знаки, и гласные звучат по-разному.</p><div class="actions">${listen('café','café')}${listen('fête','fête')}</div><p>В ${fr('français')} («французский») хвостик у ${fr('ç')} подсказывает звук «с». В имени ${fr('Noël')} две точки подсказывают, что гласные читаются раздельно. В алфавите отдельных мест для этих написаний нет.</p></details>
    ${test(2)}`
    case 4:return `<p class="pro-lead">Вслушайтесь в короткую реплику. Одинаковые слова могут прозвучать как сообщение или как вопрос. Сначала ответьте себе, что сделал голос к концу фразы.</p>
    ${board(line('Tu parles.','Ты говоришь.')+line('Tu parles ?','Ты говоришь?'))}
    <p>В первой записи голос к концу опускается, во второй поднимается. Повторите вопрос, как будто Вы удивились, что собеседник уже говорит по-французски. На письме вопросительный знак отделён пробелом.</p>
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
    case 5:return `<p class="pro-lead">Мила рассказывает о себе. Представьте, что Вы описываете эту сцену другу. Сначала скажите, что делает Мила. Затем обратитесь к ней на «ты» и, наконец, скажите то же самое о себе.</p>
    ${board(line('Elle parle.','Она говорит.')+line('Tu parles.','Ты говоришь.')+line('Je parle.','Я говорю.'))}
    <p>Послушайте последние слова. ${fr('Parle')} и ${fr('parles')} в этих фразах звучат одинаково. Зато первое слово сразу сообщает, кто говорит. В этих предложениях оно обязательно. По-русски можно ответить «Говорю», по-французски скажем ${fr('Je parle.')}</p>
    <h2>О какой книге речь?</h2>
    <p>Представьте, что издали Вы видите в руках Милы книгу. Название Вам неизвестно. Затем Вы подходите ближе и узнаёте ту самую книгу, которую вчера выбрали вместе.</p>
    ${board(line('Mila lit un livre.','Мила читает книгу.')+line('Mila lit le livre.','Мила читает ту самую книгу.'))}
    <p>Изменилось только короткое слово перед ${fr('livre')} («книга»). Оно называется <b>артиклем</b>. Здесь ${fr('un')} означает одну из книг, а ${fr('le')} указывает на книгу, которую собеседник может узнать. В русском такую разницу часто передаёт сама ситуация.</p>
    ${cue('Запоминайте название предмета вместе с артиклем. У слова <i lang="fr">livre</i> в значении «книга» мужской род, хотя русское «книга» женского рода. Ваша первая пара — <i lang="fr">le livre</i>.')}
    ${test(4)}`
    case 6:return `<p class="pro-lead">Мила остаётся с Вами за столиком. Подходит официант. Поздоровайтесь и попросите кофе. Если хотите заказать и для Милы, замените одно слово.</p>
    ${board(line('Bonjour !','Здравствуйте!')+line('Je voudrais un café.','Мне, пожалуйста, один кофе.')+line('Je voudrais deux cafés.','Мне, пожалуйста, два кофе.')+line('Merci !','Спасибо!'))}
    <p>Начните с ${fr('Je voudrais…')} («Я хотел бы…» или «Я хотела бы…»). Для одного кофе добавьте ${fr('un café')}, для двух — ${fr('deux cafés')}. Во втором случае на письме появилось ${fr('s')}. В этой фразе его не слышно.</p>
    ${test(5)}
    <h2>А теперь без текста</h2>
    <p>Закройте образцы кнопкой ниже. Представьтесь соседке, попросите два кофе и поблагодарите официанта. После каждой реплики проверьте себя на слух.</p>
    <button class="btn" aria-expanded="false" aria-controls="pro-role" onclick="firstSteps.tryIt(this)">Спрятать образцы и начать</button>
    <div id="pro-role" hidden><ol><li>Поздоровайтесь и назовите своё имя. В записи Вы услышите имя Милы.${listen('Bonjour, je m’appelle Mila.','Сравнить приветствие')}</li><li>Попросите два кофе.${listen('Je voudrais deux cafés.','Сравнить заказ')}</li><li>Поблагодарите официанта.${listen('Merci !','Сравнить ответ')}</li></ol></div>
    <h2>От разговора к чтению</h2>
    <p>Если Вы смогли произнести хотя бы одну реплику по памяти, у Вас уже есть фраза, которой можно воспользоваться. Вернитесь к ней завтра. Сейчас откройте алфавит и найдите A, M и I. Из них в первом уроке Вы сложите слово ${fr('ami')} — «друг».</p>`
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
  function page(i){
    const last=i===heading.length, n=state.step
    return `<article class="pro-article"><div class="pro-top"><button class="pro-link" onclick="go('home')">← На обложку</button><span>Введение · ${i} из ${heading.length}</span></div>
      <h1>${heading[i-1]}</h1>
      <details class="pro-nav"><summary>Все разделы введения</summary>${menu(i)}</details>
      ${read(i)}
      ${last&&n>1?`<p><b>У Вас есть закладка на странице ${n}.</b> Вы можете продолжить с неё. Переход к первой главе передвинет закладку на страницу 1. Ответы сохранятся.</p>${nextBtn(n,'Продолжить со стр. '+n)}`:''}
      <nav aria-label="Страницы введения">${i===1?'<button onclick="go(\'home\')">← Обложка</button>':jump(i-1,'← Назад')}
      ${last?nextBtn(1,'Глава I · Алфавит'):jump(i+1,'Дальше <span aria-hidden="true">→</span>','btn')}</nav>
      ${!last?'<small class="pro-next">Далее · '+heading[i]+'</small>':''}
    </article>`
  }
  function menu(i){
    return `<div class="pro-menu">${heading.map((name,k)=>jump(k+1,(k+1)+'. '+name,k+1===i?'pro-current':'')).join('')}</div>`
  }
  function contents(){
    return `<section class="pro-contents"><h2>Введение в язык</h2><div class="pro-links">${jump(1,'Начать знакомство →','pro-link')}<button class="pro-link" onclick="go('abc')">Алфавит со звуком</button></div><details><summary>Шесть разделов введения</summary>${menu(0)}</details></section>`
  }
  return {home,page,answer,contents,tryIt,illustration,openArt}
})()
