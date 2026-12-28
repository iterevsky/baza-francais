'use strict';
// Учебные опыты на полях. Состояние основной проверки и её расписание не меняют.
const Study23 = (() => {
  const played = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3v18l15-9z"/></svg>'
  const hear = (text, handler, blind=false) => '<button type="button" class="audio" '+(blind?'data-study-blind ':'')+'onclick="'+handler+'">'+played+' '+text+'</button>'
  const item = (text, fn, attrs='') => '<button type="button" '+attrs+' onclick="'+fn+'">'+text+'</button>'
  function complete(id,el){
    if(!state.work23?.[id]){
      state.work23??={}
      state.work23[id]=true
      save()
    }
    el.querySelector('.s23-past').textContent='✓ Уже получалось'
  }
  function panel(id,label,body){
    return '<section class="s23-lab" data-lab="'+id+'"><div class="s23-caption"><span class="badge">'+label+'</span><small class="s23-past">'+(state.work23?.[id]?'✓ Уже получалось':'')+'</small></div>'+body+'<div class="s23-reply" role="status"></div><small class="s23-extra">Дополнительная практика · по желанию</small></section>'
  }
  function response(el,ok,text){
    const r=el.querySelector('.s23-reply')
    r.className='s23-reply '+(ok?'s23-ok':'s23-fix')
    r.innerHTML=text
    if(ok){complete(el.dataset.lab,el);el.querySelector('.s23-past').textContent='✓ Получилось'}
    else el.querySelector('.s23-past').textContent=''
  }
  function flag(el,button){
    for(const b of el.querySelectorAll('[aria-pressed]')) b.setAttribute('aria-pressed',String(b===button))
  }
  // Слогоделение и связь между написанием и числом гласных.
  function splitName(){
    const cuts=[1,2,3].map(i=>item('Mimi'.slice(0,i)+'<span>·</span>'+'Mimi'.slice(i),'Study23.cut(this,'+i+')','lang="fr" aria-pressed="false" aria-label="После '+i+'-й буквы"')).join('')
    return panel('mimi','Граница слогов','<p>Где поставить точку между слогами? Выберите одно деление и прочитайте имя без паузы.</p><div class="s23-options s23-cuts">'+cuts+'</div>')
  }
  function cut(button,i){
    const el=button.closest('.s23-lab')
    flag(el,button)
    response(el,i===2,[
      '',
      'Перед точкой осталось одно <i>M</i>. Без гласного звука слог здесь не получится.',
      '<b>Mi·mi</b>. В каждом слоге есть /i/. Согласный /m/ между двумя гласными начинает второй слог. В самом имени точку не пишут.',
      'В каждом слоге есть гласный. Теперь посмотрите на <i>m</i> между двумя <i>i</i>. Эта буква начинает второй слог, как в <i>a·mi</i>.'
    ][i])
  }
  function vowels(){
    const word = (s)=>'<div class="s23-line"><div class="s23-spell" role="group" aria-label="'+s+'">'+[...s].map((c,j)=>item(c,'Study23.tap(this)','aria-pressed="false" aria-label="'+s+', буква '+c+' на месте '+(j+1)+'"')).join('')+'</div>'+aud(s,'Слушать').replace('<button ','<button aria-label="Слушать '+s+'" ')+'</div>'
    return panel('vowels','Письмо и слоги','<p>В каждом слове по две гласные буквы. Отметьте только те, которые здесь дают гласный звук. Ещё одно нажатие снимет отметку.</p>'+word('café')+word('table')+item('Проверить выбор','Study23.count(this)','class="soft"'))
  }
  function tap(button){
    button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'))
    button.closest('.s23-lab').querySelector('.s23-reply').textContent=''
  }
  function count(button){
    const el=button.closest('.s23-lab'), selected=Array.from(el.querySelectorAll('.s23-spell'),row=>Array.from(row.querySelectorAll('[aria-pressed=true]'),b=>b.textContent).join(''))
    const [a,b]=selected
    if(!a&&!b) return response(el,false,'Нажмите на буквы в обоих словах, затем проверьте свой выбор.')
    if(/[^aée]/.test(a+b)) return response(el,false,'Среди выбранных есть согласные. Найдите звуки, которые можно тянуть, не создавая преграды во рту.')
    if(b.includes('e')) return response(el,false,'В конце <i>table</i> остановитесь на /l/. Нужен ли ещё один гласный? Послушайте второе слово.')
    if(a!=='aé')return response(el,false,'Разделите <i>café</i> на /ka/ и /fe/. Найдите на письме гласный каждого слога.')
    if(!b) return response(el,false,'В <i>table</i> найдите гласный сразу после /t/.')
    response(el,true,'<b>ca·fé</b> /ka.fe/ — два слога. <b>table</b> /tabl/ — один. Число слогов определяют произнесённые гласные.')
  }

  // Каждый этап слышен отдельно. Последовательность использует общий проигрыватель.
  const sequences={
    rhythm:[
      ['Mila','Mi·<em>la</em>','Когда имя звучит отдельно, его последний слог немного выделяется.'],
      ['Mila lit.','Mi·la <em>lit</em>.','Добавили действие. Теперь конец всей группы приходится на <i>lit</i>. Имя произнесите слитно со следующим словом.']
    ],
    parle:[
      ['A','/a/','Начните с открытого гласного. Он останется единственным во всём слове.'],
      ['aʁ','/a<em>ʁ</em>/','Чуть приблизьте спинку языка к мягкому нёбу. Кончик остаётся внизу.'],
      ['aʁl','/aʁ<em>l</em>/','Сразу поднимите кончик языка за верхние зубы для /l/. Гласного между согласными нет.'],
      ['parle','/<em>p</em>aʁl/','Теперь верните начальный /p/. Проверьте, что слово прозвучало в один слог.']
    ],
    livre:[
      ['I','/i/','Удержите язык высоко и спереди. Губы не округляйте.'],
      ['iv','/i<em>v</em>/','Коснитесь верхними зубами нижней губы. Сохраните голос для /v/.'],
      ['ivʁ','/iv<em>ʁ</em>/','Отпустите губу и сразу переходите к /ʁ/. Новый гласный здесь не нужен.'],
      ['livre','/<em>l</em>ivʁ/','Верните /l/ в начало. В слове один гласный звук, несмотря на две гласные буквы.']
    ]
  }
  function chain(id){
    const rhythm=id==='rhythm'
    return '<section class="s23-lab s23-chain" data-line="'+id+'"><div class="badge">'+(rhythm?'Как смещается ударение':'От гласного к слову')+'</div><p>'+(rhythm?'Сравните две записи. Подчёркнут слог, который выделяется в каждой группе.':'Нажмите на любой шаг и повторите за диктором. Подчёркнут звук, который добавился.')+'</p><div class="s23-steps '+(rhythm?'s23-rhythm':'')+'">'+sequences[id].map((row,i)=>item(played+'<span lang="'+(rhythm?'fr':'fr-fonipa')+'">'+row[1]+'</span>','Study23.step(this,'+i+',false)','aria-pressed="'+(i===0)+'"')).join('')+'</div><div class="s23-action" aria-live="polite">'+sequences[id][0][2]+'</div>'+hear(rhythm?'Имя → сообщение':'Послушать всю цепочку','Study23.step(this,0,true)')+'</section>'
  }
  function step(button,i,all){
    const el=button.closest('.s23-chain'), seq=sequences[el.dataset.line], buttons=el.querySelectorAll('.s23-steps button')
    const run = (j)=>{
      if(!el.isConnected) return
      flag(el,buttons[j])
      el.querySelector('.s23-action').innerHTML=seq[j][2]
      play(seq[j][0],button,()=>{if(all&&j+1<seq.length)run(j+1)})
    }
    run(i)
  }
  function compareLines(button){
    const now=branch(pathGraph,path)
    const phrase = j => (j&1?'Lila':'Mila')+(j&2?' parle.':' lit.')
    const changed=path[path.length-1]
    const before=changed===1||changed===2?now^changed:now^1
    play(phrase(before),button,()=>{if(button.isConnected)play(phrase(now),button)})
  }
  // Здесь важен только услышанный признак. Текст появляется после выбора.
  const contrasts={
    lips:{
      label:'Первый звук',prompt:'Как начинается слог?',choices:['С голосом','Без голоса'],
      clips:['ma','pa'], answers:['В <i>ma</i> голос слышен уже при сомкнутых губах.','В <i>pa</i> голос появляется на гласном, когда губы уже разомкнуты.'],
      tips:['Прислушайтесь к короткому гудению до гласного.','Прислушайтесь к началу. До гласного слышен короткий выход воздуха.']
    },
    nasal:{
      label:'Артикль на слух',prompt:'Есть ли отдельный звук /n/ в конце?',choices:['Нет','Да'],
      clips:['?un','?une'],answers:['В <i>un</i> слышен один носовой гласный. Язык не замыкает проход для /n/.','В <i>une</i> после /y/ слышен /n/. Кончик языка касается бугорков за верхними зубами.'],
      tips:['Проверьте, не приняли ли вы носовое звучание гласного за отдельный согласный.','Повторите медленно. Меняется ли положение кончика языка в самом конце?']
    },
    pitch:{
      label:'Интонация без текста',prompt:'Куда движется голос в конце записи?',choices:['↘ Вниз','↗ Вверх'],
      clips:['Tu parles.','Tu parles ?'],answers:['<i>Tu parles.</i> В этом сообщении голос к концу опускается.','<i>Tu parles ?</i> В этом вопросе голос к концу поднимается.'],
      tips:['Проследите пальцем за голосом от первого слова ко второму.','Прослушайте конец ещё раз. Попробуйте напеть его без слов.']
    }
  }
  function blind(id){
    const c=contrasts[id]
    return panel(id,c.label,'<p>'+c.prompt+'</p><div class="s23-listen">'+hear('Прослушать','Study23.listen(this)',true)+item('Заново','Study23.reset(this)','hidden class="s23-reset"')+'</div><small class="s23-ready" aria-live="polite">Ответы откроются после записи.</small><div class="s23-options" hidden>'+c.choices.map((choice,j)=>item(choice,'Study23.check(this,'+j+')','aria-pressed="false"')).join('')+'</div>')
  }
  function listen(button){
    const el=button.closest('.s23-lab'),c=contrasts[el.dataset.lab]
    if(el.dataset.pick===undefined)el.dataset.pick=String(Math.floor(Math.random()*2))
    play(c.clips[+el.dataset.pick],button,()=>{
      if(!button.isConnected)return
      el.querySelector('.s23-options').hidden=false
      el.querySelector('.s23-ready').hidden=true
      button.innerHTML=played+' Ещё раз'
    })
  }
  function check(button,i){
    const el=button.closest('.s23-lab'),c=contrasts[el.dataset.lab],j=+el.dataset.pick
    flag(el,button)
    if(i===j){
      response(el,true,'<b>Верно.</b> '+c.answers[j])
      el.querySelector('.s23-reset').hidden=false
      for(const b of el.querySelectorAll('.s23-options button'))b.disabled=true
    }else response(el,false,c.tips[j]+' Прослушайте ещё раз.')
  }
  function reset(button){
    halt()
    const el=button.closest('.s23-lab')
    delete el.dataset.pick
    el.querySelector('.s23-past').textContent=''
    flag(el,null)
    el.querySelector('.s23-options').hidden=true
    el.querySelector('.s23-ready').hidden=false
    el.querySelector('.s23-reply').textContent=''
    for(const b of el.querySelectorAll('.s23-options button'))b.disabled=false
    button.hidden=true
    const audio=el.querySelector('.audio')
    audio.focus({preventScroll:true})
    listen(audio)
  }

  // Второй проход по схеме. Сначала прогноз, потом можно увидеть движение.
  function gesture(){
    return panel('gesture','Предскажите движение','<p>Вы произносите <i>lou</i>. Как перейти к <i>lu</i>, сохранив округление губ?</p><div class="s23-options">'+['Язык вперёд','Язык назад'].map((s,i)=>item(s,'Study23.move(this,'+i+')','aria-pressed="false"')).join('')+'</div>')
  }
  function move(button,i){
    const el=button.closest('.s23-lab')
    flag(el,button)
    if(i) response(el,false,'В <i>lou</i> язык уже отведён назад. Сравните на схеме положение языка в <i>li</i> и <i>lu</i>.')
    else response(el,true,'<b>Верно.</b> Верните язык в положение для /i/, оставив губы округлёнными. '+hear('Сравнить lou и lu','Study23.compare(this)'))
  }
  function compare(btn){
    const box=document.querySelector('.atlas-pane[data-atlas=round]')
    if(!box)return
    const buttons=box.querySelectorAll('.atlas-controls button')
    box.scrollIntoView({block:'center'})
    const show = i=>{
      if(!box.isConnected)return
      const before=box.querySelector('[aria-pressed=true]')
      flag(box,buttons[i])
      box.querySelector('.atlas-scene').innerHTML=atlasView(atlasSets.round[i],before.dataset.vowel)
      play(atlasSets.round[i][0],buttons[i],()=>{if(i===2)show(1)})
    }
    show(2)
  }

  function changeRole(){
    return panel('subject','Кто говорит?','<p>Перед Вами <i>Mila parle.</i> Вы по-прежнему рассказываете о Миле. Замените имя местоимением.</p><div class="s23-options">'+['Elle','Tu'].map((t,i)=>item(t,'Study23.role(this,'+i+')','aria-pressed="false" lang="fr"')).join('')+'</div>')
  }
  function role(button,i){
    const el=button.closest('.s23-lab')
    flag(el,button)
    if(i)response(el,false,'<i>Tu</i> подходит, когда вы говорите с Милой на «ты». Здесь вы рассказываете о ней другому человеку.')
    else response(el,true,'<b>Elle parle.</b> Мы всё ещё говорим о ней. Изменилось только подлежащее — слово, которое называет действующее лицо. '+aud('Elle parle.','Слушать'))
  }
  // Пояснение меняется в том же блоке, что и предложение.
  function addition(){
    const labels=['Действие','Одна из книг','Та самая']
    return '<p>Вспомните начало главы. <i lang="fr">Mila lit.</i> — «Мила читает». Что именно она читает?</p><p>По-русски мы меняем окончание — «книга» становится «книгу». Во французской фразе слово <i lang="fr">livre</i> сохраняет форму. Вместе с артиклем оно встанет после глагола <i lang="fr">lit</i>. Перед именем <i lang="fr">Mila</i> артикля здесь нет.</p><p>Ваш собеседник ещё не знает, какую книгу читает Мила. Добавьте к <i lang="fr">Mila lit</i> два слова. Скажите всю фразу вслух и нажмите «Одна из книг».</p>'+
      board('<div class="s23-add"><div class="morphTabs">'+labels.map((label,j)=>item(label,'Study23.add(this,'+j+')','class="soft" aria-pressed="'+(j===0)+'"')).join('')+'</div><div class="s23-result" aria-live="polite">'+additionLine(0)+'</div></div>')+
      '<details><summary>Попробуйте с другим именем</summary><p>Теперь читает Лила. Сначала сообщите о какой-то книге, затем о той, которую Вы обсуждали. Скажите обе фразы вслух и сверьте с записью.</p><div class="actions">'+aud('Lila lit un livre.','Одна из книг')+aud('Lila lit le livre.','Та самая')+'</div><p>Передайте смысл по-русски. Слово «какую-то» можно опустить, если неопределённость и так ясна.</p></details>'
  }
  function additionLine(i){
    const article=i===1?'un':'le'
    const read=i?'Mila lit '+article+' livre.':'Mila lit.'
    const line=['Mila lit.','Mila lit <span class="changed">un livre</span>.','Mila lit <span class="changed">le</span> livre.'][i]
    const ru=['Мила читает.','Мила читает какую-то книгу.','Мила читает ту самую книгу.'][i]
    const explanation=[
      'Сейчас есть только имя и действие. Что читает Мила? Этого мы ещё не сказали.',
      'Слова <i>un livre</i> отвечают на вопрос «что?». Это <b>дополнение</b> к глаголу. Собеседник пока не знает, какую книгу читает Мила.',
      'Теперь собеседник может узнать книгу. Поэтому перед <i>livre</i> стоит <b>le</b>. Род существительного и место дополнения те же.'
    ][i]
    const instruction=[
      'Произнесите всё вместе. Слегка выделите слог <i>lit</i> в конце этой короткой фразы.',
      'В <i>lit un</i> буква <i>t</i> остаётся немой. Произнесите два разных гласных подряд. В нашем образце ударение теперь на <i>livre</i>. Как изменится фраза, если Вы вместе выбрали книгу? Проверьте себя кнопкой «Та самая».',
      'Прочитайте фразу слитно. В конце <i>livre</i> нет отдельного слога. Сравните две фразы и найдите одно слово, которое изменилось.'
    ][i]
    return '<div class="display fr" lang="fr">'+line+'</div><p class="center">'+ru+'</p><div class="center">'+aud(read,'Слушать фразу')+'</div><p class="aside">'+explanation+'</p><p>'+instruction+'</p>'+(i===2?hear('Сравнить обе фразы','Study23.both(this)'):'')
  }
  function add(button,i){
    halt()
    const el=button.closest('.s23-add')
    flag(el,button)
    el.querySelector('.s23-result').innerHTML=additionLine(i)
  }
  function both(button){
    play('Mila lit un livre.',button,()=>{if(button.isConnected)play('Mila lit le livre.',button)})
  }

  function basic(n,html){
    if([15,20,21,22,23].includes(n)){
      const keyboard='<summary>Латинские буквы для ввода</summary>'
      html=html.replace(keyboard,keyboard+'<p>Кнопки ниже сами ставят заглавную букву в начале предложения. Между словами нажмите «Пробел». Точку поставьте сразу после последней буквы.</p>')
    }
    switch(n){
      case 1:return html
        .replace('<small>Нажмите на букву, чтобы услышать её название.', '<p>Для первого слова понадобятся всего три буквы. Найдите в таблице <b lang="fr">A, M, I</b>. Нажмите на каждую по очереди, послушайте её название и повторите вслух.</p><small>')
        .replace('Пока достаточно посмотреть на буквы по порядку, от A до Z.','Например, /a/ читается как один звук. Сами черты не произносят.')
      case 3:return html
        .replace('Для первого слова возьмём A, M и I.', 'Из букв A, M и I получится первое слово <i lang="fr">ami</i> — «друг». Сравните название буквы M с тем, что слышно в середине слова.</p><div class="actions">'+aud('M','Имя буквы M')+aud('ami','Слово ami')+'</div><p>')
        .replace('Сравните с русским «мир». Букву называют «эм», но в начале слова мы не добавляем «э».','В русском слове «мама» мы тоже не произносим начальное «э».')
        .replace('в слоге mi','в сочетании mi')
        .replace('<div class="earbox">','<p>В русском «мир» первый согласный мягкий. Перед французским /i/ постарайтесь не смягчать /m/ так сильно. Сравните две записи. Начните так же, с сомкнутыми губами, затем меняйте гласный.</p><div class="actions">'+hear('Перед /a/',"play('ma',this)",true)+aud('mi','Перед /i/')+'</div><div class="earbox">')
      case 4:return html.replace('Название M звучит как /ɛm/. Сомкните губы и протяните только /m/. Губы сомкнуты с самого начала, голос звучит. Открывать рот для начального гласного не нужно.', 'Медленно произнесите <i lang="fr">ami</i> («друг»). Прислушайтесь к середине слова.')
      case 5:return html
        .replace('Значит, слогов два. Ami — существительное мужского рода. Сравните с русским «мой друг». Во французском род каждого существительного будем запоминать вместе со значением. Существительные называют, например, людей и предметы. ', 'Значит, слогов два.</p><p>А куда отнести /m/? Если между двумя гласными звуками стоит <b>один согласный звук</b>, он начинает следующий слог. Поэтому в <i>ami</i> граница проходит <b>перед</b> /m/. Первый слог — /a/, второй — /mi/.')
        .replace('Точка показывает границу на письме для этого упражнения.', 'Точка здесь отмечает границу слогов. В самом слове её не пишут.')+
        '<h2>Что называет слово?</h2><p>Слово <i>ami</i> называет человека. Слова, которые называют, например, людей или предметы, — <b>существительные</b>. У французских существительных есть род, мужской или женский. <i>Ami</i> — мужского рода. Перевод <i>ami</i> — «друг». По-русски мы говорим «мой друг». Слово «мой» здесь помогает проверить род русского слова. В самом <i>ami</i> значения «мой» нет. В этом примере род в двух языках совпадает. Так бывает не всегда, поэтому запоминайте род вместе со словом.</p>'
      case 8:
        html=html.replace('В следующем уроке изменим всего один согласный. Получится другое имя.','В самостоятельной пробе ниже можете разделить слоги дефисом. В следующем уроке добавим новый согласный и прочитаем ещё два имени.')
        if(state.done[8]!==1)return html
        return html.replace('/mi.mi/. Два гласных, два слога. Произнесите их слитно.', 'Два гласных, два слога. Произнесите их слитно.')
          .replace(aud('Mimi','Сравнить с образцом'),button=>button+splitName())
      case 9:return html.replace('Теперь разберём, как произнести оба слова.', 'Послушайте сначала название L. Какой звук нужно оставить, чтобы начать слог? Вспомните, как вы отделяли /m/ от названия M. Теперь послушайте <i>la</i>.')
      case 10:return html.replace('У двух букв может быть один и тот же состав, но разный порядок.', 'Возьмём две знакомые буквы, L и I. Прочитаем их сначала в одном порядке, затем в обратном.')
      case 11:return html.replace('Прочитайте второе имя самостоятельно. Какое движение в начале нужно изменить?', 'Произнесите оба имени. Во втором изменился только первый звук. Какое движение в начале нужно изменить?')
      case 12:return html.replace('Послушайте имя. Выберите его первую букву. Вторая часть у обоих имён одинаковая.', 'Вы услышите одно из двух знакомых имён. Они различаются только первым звуком. Дослушайте запись до конца, затем выберите первую букву.')
      case 13:return html.replace('Сколько звуков вы слышите в lit?', 'Сколько звуков обозначают три буквы в слове lit?')
      case 14:return html
        .replace('Составим из них первое сообщение.', 'Сначала назовите того, кто действует, затем скажите, что он делает. Это прямой порядок слов в нашем первом сообщении.')
        .replace('Несколько слов, произнесённых вместе под одним ударением, образуют ритмическую группу.', 'Когда мы немного выделяем один слог среди других, на него падает <b>ударение</b>. Несколько слов, произнесённых вместе под одним ударением, образуют <b>ритмическую группу</b>.')
        .replace('Слегка удлините его, сохраняя ясные гласные в Mila.</p>', 'Слегка удлините его, сохраняя ясные гласные в <i>Mila</i>.</p>'+chain('rhythm'))
        .replace('Две l по разные стороны пробела могут звучать как один непрерывный /l/. Не вставляйте между ними гласный или паузу.', 'Две буквы l оказались рядом на стыке слов. Удержите кончик языка у бугорков за верхними зубами чуть дольше. Переходите к /i/ без паузы и без дополнительного гласного.')
      case 15:return html.replace('Напишите по-французски. Если у вас русская клавиатура, под полем есть нужные буквы.', 'Переведите предложение на французский. Сначала напишите имя, затем действие. Начните с заглавной буквы и закончите точкой. Если нужна клавиатура, раскройте «Латинские буквы для ввода» под полем.')
      case 16:return html.replace('Вслушайтесь в два примера. В первом тренировочный слог, во втором — глагол. В обоих случаях слышно /li/.', 'У двух подписей одна и та же запись /li/. Слева тренировочный слог, справа глагол. Подумайте, что поможет выбрать написание.')
      case 17:return html+blind('lips')
      case 18:return html.replace(/<details><summary>Если трудно соединить [\s\S]*$/,chain('parle'))
      case 19:return html.replace('Исходная фраза — «Мила читает». Поменяйте действие, затем имя. Обратите внимание на часть предложения, которая осталась прежней.', 'Прочитайте фразу. Перед нажатием «Сменить действие» назовите новый глагол. Затем поменяйте имя. Какую часть фразы вы оставите без изменения?')
        .replace('<h2>Почему глагол остаётся тем же?</h2>','<div class="s23-pair">'+hear('Сравнить две фразы','Study23.compareLines(this)')+'<small>После замены вы услышите прежнюю и новую фразы. До первой замены различаются только имена.</small></div><h2>Почему при смене имени глагол остаётся тем же?</h2>')
        .replace('Мы говорим об одном человеке со стороны. В грамматике это третье лицо единственного числа. И Мила, и Лила подходят под это описание. Имя можно заменить, сохранив форму глагола.', 'О себе мы говорим «я читаю», другу — «ты читаешь», а о Миле — «она читает». О Лиле тоже скажем «она читает». Когда мы говорим об одном человеке со стороны, это <b>третье лицо единственного числа</b>. Поэтому в <i lang="fr">Mila lit.</i> и <i lang="fr">Lila lit.</i> форма глагола одна и та же.')
      case 21:return html.replace('Запишите услышанное предложение. Если нужно, прослушайте ещё раз.', 'Сначала послушайте, о ком говорят. При повторном прослушивании сосредоточьтесь на действии. Запишите предложение целиком, включая точку.')
      case 22:return html.replace('Попробуйте обойтись без словаря.', 'Прежде чем писать, уточните для себя, кто читает, а кто говорит. Попробуйте обойтись без словаря.')
      case 23:return html.replace('После проверки измените только имя.', 'Когда первое предложение принято, в том же поле замените только имя. Сохраните действие и снова нажмите «Проверить фразу».')
    }
    return html
  }
  function advanced(n,html){
    switch(n){
      case 24:return html.replace('Послушайте слово и найдите знакомый /a/ в середине.', 'Послушайте слово и найдите знакомый /a/ в середине. В начале Вы слышите /s/. Выберите последнюю букву <b>c</b>, чтобы узнать, как произнести /k/.')
        .replace('Выберите букву для разбора.', 'Сравните движения для s и c.')
      case 25:return html.replace('Она отмечена пунктиром.', 'Она отмечена пунктиром. Найдите новую букву <b>b</b>. Для её звука /b/ сомкните губы, как для /p/, и добавьте голос.')
        .replace('Выберите букву для разбора.', 'Нажмите на b, затем на l.')
      case 30:return html.replace('Нажмите на слог, чтобы услышать его. На схемах показан только гласный.', 'Сравните fa и fè. Как движется язык? Предположите, что произойдёт при переходе от fè к fé. Нажмите на fé, чтобы проверить. На схемах показан только гласный.')
      case 31:return html.replace('<details><summary>Ещё один пример · fée</summary>',vowels()+'<details><summary>Ещё один пример · fée</summary>')
      case 35:return html+gesture()
      case 36:return html.replace('Прочитайте слог самостоятельно, затем выберите его звучание.', 'Прочитайте слог самостоятельно. Нажмите «Сверить чтение», выберите транскрипцию, затем сравните своё чтение с записью.')
      case 38:return '<p>Сначала прочитайте слово целиком без цветовых подсказок. Затем откройте разбор и повторите за диктором. В первом слове последняя <i>l</i> звучит. Последнее слово содержит одну незнакомую особенность чтения. Попробуйте предположить, как оно звучит, и сверьте догадку.</p>'+
        [['fil','fil','/fil/ · нить. После /i/ поднимите кончик языка для /l/.'],
         ['fou','f<span class="clue">ou</span>','/fu/ · безумный. Две буквы <i>ou</i> передают один /u/. Гласный один, поэтому и слог один.'],
         ['loup','l<span class="clue">ou</span><span class="silent">p</span>','/lu/ · волк. В этом слове последняя <i>p</i> молчит. Это свойство конкретного слова.']
        ].map(([w,m,explain])=>'<div class="readII"><span class="fr big" lang="fr">'+w+'</span><details><summary>Сверить чтение</summary><div class="fr big" lang="fr">'+m+'</div><p>'+explain+'</p>'+aud(w,'Слушать')+'</details></div>').join('')+
        '<details><summary>Как узнать по звуку, нужно ли писать p?</summary><p>Сравните учебный слог <i>lou</i> и слово <i>loup</i>. Они звучат одинаково. Если по смыслу речь идёт о волке, восстановите написание слова целиком. Конечную <i>p</i> нужно запомнить.</p><div class="actions">'+aud('lou','lou')+aud('loup','loup')+'</div></details>'
      case 40:return html.replace('<h2>А если /ʁ/ стоит первым?</h2>',chain('livre')+'<h2>А если /ʁ/ стоит первым?</h2>')
      case 41:return html+blind('nasal')
      case 44:return addition()
      case 47:return html+changeRole()
      case 48:return html+blind('pitch')
    }
    return html
  }
  return { basic,advanced,cut,tap,count,step,compareLines,listen,check,reset,move,compare,role,add,both }
})()

function studyPage(n,html){
  return n<24 ? Study23.basic(n,html) : Study23.advanced(n,html)
}
