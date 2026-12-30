'use strict'
// Все номера и переходы берём из одной последовательности страниц.
const bookReader = (() => {
  const firstGoals = [
    '', 'Узнаем три буквы, отделим их названия от звуков и прочитаем первое слово.',
    'Прочитаем два имени и различим их на слух по первому звуку.',
    'Скажем и запишем, кто читает. Проверим, всегда ли для записи достаточно одного слуха.',
    'Изменим в предложении имя или действие, а затем запишем две фразы самостоятельно.'
  ]
  function heading(n){
    const u=unit(n), ch=chap(n), start=starts[u], count=starts[u+1]-start
    const at=n-start+1
    const pages=Array.from({length:count},(_,j)=>{
      const i=start+j, here=i===n
      return '<button type="button" '+(here?'aria-current="step" onclick="bookReader.collapse(this)"':'onclick="go('+i+')"')+'><span>'+ (j+1) +'</span><span>'+esc(title[i])+
        (here?'<small>Текущий шаг</small>':tasks.includes(i)?'<small>'+exerciseStatus2111(i)+'</small>':'')+'</span></button>'
    }).join('')
    return '<div class="unitline"><span class="k">Глава '+ch.no+' · Урок '+u+' · стр. '+n+' / '+last24+'</span>'+
      '<span class="step-index">Шаг '+at+' из '+count+'</span></div>'+
      '<div class="step-line" aria-hidden="true">'+Array.from({length:count},(_,i)=>'<i class="'+(i+1===at?'here':i+1<at?'before':'')+'"></i>').join('')+'</div>'+
      '<details class="step-menu"><summary><span>Цель и шаги</span> · '+esc(units[u])+'</summary>'+lessonGuide.goal(u)+
      '<div role="group" aria-label="Шаги урока">'+pages+'</div></details>'+
      '<h1>'+title[n]+'</h1>'+(firstGoals[u]&&start===n?'<p class="lesson-aim">'+firstGoals[u]+'</p>':'')
  }
  function collapse(el){
    const menu=el.closest('details')
    menu.open=false
    menu.querySelector('summary').focus()
  }
  function next(n){
    if(n===last24)return ''
    const u=unit(n+1)
    return '<small class="next-title">'+(starts[u]===n+1?'Следующий урок':'Следующий шаг')+' · '+esc(starts[u]===n+1?units[u]:title[n+1])+'</small>'
  }
  async function resume(){
    await progressBookStore.waiting()
    if(!refreshBookState())return
    if(screen===state.step&&!bookRoute.preview){root.focus();scrollTo(0,0);return}
    if(state.step)return resumeBookmark()
    if(state.intro?.visited[getIntroPosition()])return resumeBookmark(true)
    go('pre1')
  }

  // Это вход к тем же упражнениям. Своего счётчика и второй копии ответа нет.
  const choices=[
    [4,3,'Буква и звук','Выбрать один вариант'],
    [6,5,'Первое слово','Собрать слово по буквам'],
    [12,11,'Различить имена','Дослушать запись и выбрать букву'],
    [15,14,'Кто читает?','Написать предложение'],
    [43,42,'Выбор артикля','Определить, о каком предмете речь'],
    [57,56,'Спряжение','Подобрать форму глагола']
  ]
  function practice(){
    const back=typeof ret==='number'?'К уроку':/^pre[1-8]$/.test(ret)?'К введению':'На обложку'
    return '<button class="link" onclick="backBook()">← '+back+'</button><h1>Свободная практика</h1>'+
      '<p class="practice-lead">Знакомая тема? Попробуйте сразу. Если сомневаетесь, откройте разбор рядом с заданием. Ответы сохранятся, закладка останется на месте.</p>'+lessonGuide.practice()+
      '<div class="practice-list">'+choices.map(([n,source,label,action])=>
        '<div><button class="try-link" data-practice="'+n+'" onclick="go('+n+',false,\'practice\')"><span><b>'+label+'</b><small>'+action+' · с. '+n+'</small>'+
        (state.seenPages[n]?'<small>'+exerciseStatus2111(n)+'</small>':'')+'</span><span aria-hidden="true">→</span></button>'+
        '<button class="lesson-link" onclick="go('+source+',false,\'practice\')" aria-label="Разбор перед заданием · '+label+'">Разбор · с. '+source+'</button></div>').join('')+'</div>'+
      '<h2>Продолжить практику</h2><div class="practice-more">'+
      '<button onclick="go(\'work\')">Свободная речь<small>Составить сообщение и свериться с образцом</small></button>'+
      '<button onclick="go(\'review\')">Повторение<small>Другие примеры по открытым темам</small></button>'+
      '<button onclick="go(\'blitz\')">БЛИЦ<small>Короткая тренировка по пройденным темам</small></button></div>'+
      (state.step?'<button class="link" onclick="resumeBookmark()">К закладке · с. '+state.step+' →</button>':'')
  }
  function practiceBanner(n){
    const pair=choices.find(([task,rule])=>n===task||n===rule)
    const other=pair?(n===pair[0]?pair[1]:pair[0]):0
    return '<aside class="topic-view rehearsal" aria-label="Свободная практика"><button onclick="go(\'practice\')">← Практика</button>'+
      (other?'<button onclick="go('+other+',false,\'practice\')">'+(other>n?'К заданию':'К разбору')+' · с. '+other+'</button>':'')+
      (state.step?'<button onclick="resumeBookmark()">К закладке · с. '+state.step+'</button>':'')+
      (tasks.includes(n)&&state.done[n]===keys[n]&&byPage23[n]?.length?'<button class="soft" onclick="bookReader.again('+n+')">Новая проба</button>':'')+'</aside>'
  }
  function again(n){
    const group=byPage23[n]?.[0]
    if(!group)return
    go('review')
    if(screen==='review')startSkill23(group.id)
  }

  function mark(el,kind,label){
    if(!el||el.hasAttribute('data-kind'))return
    el.dataset.kind=kind
    const tag=document.createElement('div')
    tag.className='reader-label'
    tag.textContent=label
    el.prepend(tag)
  }
  function decorate(view,n){
    const numeric=typeof n==='number'
    const current=n==='toc'?'toc':n==='stats'?'progressLink':
      ['practice','work','review','blitz'].includes(n)||(numeric&&bookRoute.preview==='practice')?'practiceLink':
      numeric||/^pre[1-8]$/.test(n)?'studyLink':''
    document.querySelectorAll('header .book-path button').forEach(button=>{
      if(button.id===current)button.setAttribute('aria-current','page')
      else button.removeAttribute('aria-current')
    })
    if(!numeric&&n!=='review')return
    const q=sel=>view.querySelector(sel)
    const item=q('.exerciseII')
    if(item){
      const t=queryII().item
      mark(item,t.audio?'ear':'check',t.audio?'Аудирование · дослушайте запись':t.read?'Чтение · сверка после попытки':t.opts?'Выберите ответ · проверка сразу':'Письменное задание')
    }
    if(!numeric)return
    const prop=q('.options')
    if(prop){
      const kind=item?.dataset.kind==='ear'?'Аудирование':[2,3,5,9,17,18,30,35,38,48].includes(n)?'Произношение':
        n===1?'Алфавит':listen[n]?'Аудирование':n===23||n===52?'Итог главы':
        tasks.includes(n)?'Упражнение':q('table')?'Разбор':'Теория'
      const label=document.createElement('b')
      label.textContent=kind
      label.className='kind-name'
      prop.classList.toggle('sound-step',kind==='Произношение'||kind==='Аудирование')
      prop.prepend(label)
      prop.querySelector('span').textContent='Темп и повтор'
    }
    if(n<24){
      const box=q('.choice')?.closest('.paper')
      if(box)mark(box,'check','Выберите ответ · проверка сразу')
      if(n===6)mark(q('.paper'),'check','Соберите слово и проверьте')
      if(writes[n])mark(q('#written')?.closest('.board'),'check','Запишите ответ')
      if(listen[n])q('#ear')?.closest('.board')?.classList.add('listening-task')
    }
    view.querySelectorAll('.table24,table.articlesII').forEach(el=>{
      const tag=document.createElement('div')
      tag.className='reader-label table-label'
      tag.textContent=[26,42,56,213].includes(n)?'Грамматическая таблица':'Таблица для сравнения'
      el.before(tag)
      if(el.matches('.table24')&&el.scrollWidth>el.clientWidth){
        el.tabIndex=0;el.setAttribute('role','region');el.setAttribute('aria-label','Таблица · прокрутка по горизонтали')
      }
    })
    view.querySelectorAll('.example24').forEach(el=>{
      if(!el.previousElementSibling?.matches('.example24'))mark(el,'model','Пример')
    })
    const ac=q('.ac-practice')
    if(ac){
      const tag=ac.querySelector('.ac-tag')
      if(tag)tag.textContent='Самостоятельная проба · сверяете сами'
    }
    for(const input of view.querySelectorAll('#written,#responseII,#own')){
      input.placeholder=input.id==='responseII'?'Введите ответ':'Ваш ответ по-французски'
    }
    lessonGuide.sample(view,n)
    lessonGuide.closeLesson(view,n)
    const status=tasks.includes(n)?exerciseStatus2111(n):''
    if(status){
      const el=document.createElement('small');el.className='task-state'
      el.textContent='Состояние задания · '+status
      q('nav')?.before(el)
    }
  }
  return {heading,collapse,next,resume,practice,practiceBanner,again,decorate}
})()
