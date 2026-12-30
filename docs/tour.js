'use strict'
// Показываем те же представления, что и в книге, без переходов go(), visit()
// и записи в историю. Исходная страница остаётся живой вместе с полями ввода.
const bookTour=(()=>{
  let dialog, stage, card, ring, source, y, step, target, frame
  const steps=[
    ['cover','.pro-start button','С чего начать','Сначала — короткий разговор в кафе. К алфавиту Вы перейдёте после введения. Сейчас можно попробовать маршрут без записи в журнал.','К введению'],
    ['intro','#toc','Как найти нужное место','В оглавлении можно ввести слово, номер страницы или звук, например /m/. Откроем первую главу по порядку.','К оглавлению'],
    ['list','.contentsII > .btn','Первая глава','Кнопка главы ведёт на её первую страницу. Чтобы начать с середины, раскройте название урока под ней.','К алфавиту'],
    ['alphabet','.step-menu summary','Что я сейчас изучаю?','Откройте «Цель и шаги». Здесь видно, что вспомнить перед уроком и где Вы находитесь. Внизу страницы «Дальше» ведёт по порядку.','Раскрыть шаги'],
    ['steps','.lesson-intent p','Из урока в практику','Цель видна с любой страницы урока. Вверху выберите «Практика», чтобы попробовать задание без переноса закладки.','К практике'],
    ['practice','[data-practice="4"]','Сразу попробовать или сначала разобраться?','Если сомневаетесь, загляните в разбор. В самом упражнении выбор варианта сразу считается попыткой.','К заданию'],
    ['exercise','#studyLink','Как продолжить после перерыва','«Учиться» возвращает к закладке. Чтобы вернуться к трудным примерам, откройте «Практика» → «Повторение». Ваши ответы и место в книге сохранены.','Закончить показ']
  ]
  function make(label){
    const d=document.createElement('dialog')
    d.setAttribute('aria-labelledby',label)
    d.addEventListener('cancel',event=>{event.preventDefault();close()})
    document.body.append(d)
    return d
  }
  function help(){
    if(dialog)return
    if(!panel.hidden)togglePal()
    source=$('helpLink')
    dialog=make('readerHelp')
    dialog.className='reader-help'
    dialog.innerHTML='<div class="help-title"><h2 id="readerHelp">Помощь</h2><button aria-label="Закрыть" data-close>×</button></div>'+
      '<button class="btn" data-tour>Показать, как пользоваться</button>'+
      '<p>Показ можно прервать на любом шаге. Для выхода нажмите «Пропустить» или Esc.</p>'+
      '<details><summary>Как вернуться к занятию</summary><p>«Учиться» открывает закладку урока. К введению можно вернуться с обложки. В оглавлении результат поиска сначала открывается для просмотра.</p></details>'+
      '<details><summary>Как проверить ответ</summary><p>Выбор варианта проверяется сразу. Для письменного задания введите ответ и нажмите «Проверить». В самостоятельной пробе сравните свой текст с образцом. Произношение Вы сверяете на слух.</p></details>'+
      '<details><summary>Где найти ошибку и повторить</summary><p>В «Прогрессе» откройте журнал попыток. В «Практике» выберите «Повторение». Задания на сегодня появятся после работы в уроках. Попробуйте снова без открытого образца.</p></details>'+
      '<details><summary>Как сохранить работу</summary><p>В «Прогрессе» скачайте копию перед переносом или сбросом. Если для звука не хватает места, освободите место вне данных сайта и повторите загрузку внизу книги. Не очищайте данные браузера.</p></details>'
    dialog.querySelector('[data-close]').onclick=close
    dialog.querySelector('[data-tour]').onclick=()=>{close();start($('helpLink'))}
    dialog.showModal()
  }
  function start(origin=document.activeElement){
    if(dialog)return
    source=origin
    y=scrollY
    halt()
    stage=document.createElement('main')
    stage.setAttribute('inert','')
    root.replaceWith(stage)
    dialog=make('tourTitle')
    dialog.className='book-tour'
    dialog.setAttribute('aria-describedby','tourText')
    dialog.innerHTML='<section class="tour-card"><div class="tour-top"><b></b><button data-close>Пропустить</button></div>'+
      '<div aria-live="polite" aria-atomic="true"><h2 id="tourTitle"></h2><p id="tourText"></p></div>'+
      '<button class="tour-demo link" type="button" data-demo hidden>Сначала разбор</button>'+
      '<div class="tour-foot"><button type="button" data-prev>← Назад</button><button type="button" class="btn" data-next></button></div></section>'+
      '<button class="tour-ring" type="button" tabindex="-1" aria-label="Подсвеченное действие"></button>'
    card=dialog.querySelector('section')
    ring=dialog.querySelector('.tour-ring')
    dialog.querySelector('[data-close]').onclick=close
    dialog.querySelector('[data-next]').onclick=ring.onclick=()=>move(step+1)
    dialog.querySelector('[data-demo]').onclick=()=>move(5,true)
    dialog.onkeydown=e=>{
      if(e.key==='Tab'){
        const list=[...card.querySelectorAll('button:not([hidden])')]
        const k=list.indexOf(document.activeElement)
        e.preventDefault()
        list[(k+(e.shiftKey?-1:1)+list.length)%list.length].focus()
      }
    }
    dialog.showModal()
    window.addEventListener('resize',resize)
    window.addEventListener('popstate',close,true)
    window.addEventListener('hashchange',close,true)
    window.addEventListener('pagehide',close)
    move(0)
  }
  function move(i,detour=false){
    if(i>=steps.length)return close()
    if(i<0)return
    step=i
    const [name,selector,title,text,action]=detour?
      ['rule','.rehearsal button:nth-child(2)','Как вернуться к вопросу','В разборе можно сравнить имя буквы и звук. Кнопка «К заданию» вернёт к вопросу этой пары.','К заданию']:steps[i]
    card.querySelector('[data-demo]').hidden=i!==5||detour
    card.querySelector('[data-prev]').onclick=()=>move(detour?5:step-1)
    stage.className=name==='cover'?'cover':''
    if(name==='cover')stage.innerHTML=firstSteps.home(true)
    else if(name==='intro')stage.innerHTML=firstSteps.page(1)
    else if(name==='list'){
      stage.innerHTML='<h1>Оглавление</h1>'+bookRoute.contents()
      for(const chapter of stage.querySelectorAll('.contentsII[open]'))chapter.open=false
      stage.querySelector('.contentsII').open=true
      stage.querySelector('.contentsII').querySelector('details').open=true
    }else if(name==='practice')stage.innerHTML=bookReader.practice()
    else {
      const n=detour?3:name==='exercise'?4:1
      stage.innerHTML=((detour||n===4)?bookReader.practiceBanner(n):'')+page(n)
      if(name==='steps')stage.querySelector('.step-menu').open=true
    }
    // Вне карточки доступно только выделенное действие. Оно ведёт к следующему
    // представлению показа, а обычные обработчики книги остаются недоступны.
    target=selector.startsWith('#')?document.querySelector(selector):
      stage.querySelector(selector)
    if(!target){close();return}
    card.querySelector('b').textContent='Знакомство · '+(i+1)+' из '+steps.length
    $('tourTitle').textContent=title
    $('tourText').textContent=text
    card.querySelector('[data-prev]').hidden=i===0
    const next=card.querySelector('[data-next]')
    next.textContent=action
    ring.setAttribute('aria-label',action+' · подсвеченная область')
    place()
    next.focus({preventScroll:true})
    resize()
  }
  function resize(){cancelAnimationFrame(frame);frame=requestAnimationFrame(place)}
  function place(){
    if(!stage||!target)return
    const width=dialog.clientWidth, height=dialog.clientHeight
    const pad=height<440?9:width<500?12:22
    const bounds=target.getBoundingClientRect()
    card.style.maxHeight=Math.max(100,height-bounds.height-3*pad-12)+'px'
    const h=card.offsetHeight, w=card.offsetWidth
    const cy=Math.max(pad+6,(height-h-pad-bounds.height)/2)
    scrollTo(0,Math.max(0,scrollY+bounds.top-cy))
    const r=target.getBoundingClientRect()
    Object.assign(ring.style,{top:r.top-3+'px',left:r.left-3+'px',width:r.width+6+'px',height:r.height+6+'px'})
    // После scrollTo координаты округляются. Отмеряем оставшееся место
    // от фактической границы, чтобы карточка не легла поверх цели.
    const below=height-r.bottom-2*pad-6, above=r.top-2*pad-6
    const down=below>=above
    card.style.maxHeight=Math.max(72,Math.floor(down?below:above))+'px'
    const top=down?r.bottom+pad+6:r.top-card.offsetHeight-pad-6
    const left=Math.max(pad,Math.min(width-w-pad,r.left+r.width/2-w/2))
    Object.assign(card.style,{top:top+'px',left:left+'px'})
    card.scrollTop=0
    const active=card.querySelector(':focus')
    if(active&&active.offsetTop+active.offsetHeight+8>card.clientHeight)
      card.scrollTop=active.offsetTop+active.offsetHeight+8-card.clientHeight
  }
  function close(){
    if(!dialog)return
    cancelAnimationFrame(frame)
    window.removeEventListener('resize',resize)
    window.removeEventListener('popstate',close,true)
    window.removeEventListener('hashchange',close,true)
    window.removeEventListener('pagehide',close)
    dialog.close()
    dialog.remove()
    dialog=null
    if(stage){
      stage.replaceWith(root)
      stage=target=card=ring=null
      scrollTo(0,y)
    }
    if(source?.isConnected)source.focus({preventScroll:true})
    source=null
  }
  return {help,start}
})()
